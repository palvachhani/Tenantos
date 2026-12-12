-- 1. Backfill missing auth_user_id / user_id on existing employees by matching email
update public.employees e
set
  auth_user_id = coalesce(e.auth_user_id, u.id),
  user_id = coalesce(e.user_id, u.id)
from auth.users u
where lower(trim(e.email)) = lower(trim(u.email))
  and (e.auth_user_id is null or e.user_id is null);

-- 2. Auto-link auth_user_id / user_id whenever an employee row is created or email changes
create or replace function public.link_employee_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  matched_user_id uuid;
begin
  if new.email is not null and (new.auth_user_id is null or new.user_id is null) then
    select u.id
      into matched_user_id
    from auth.users u
    where lower(trim(u.email)) = lower(trim(new.email))
    limit 1;

    if matched_user_id is not null then
      new.auth_user_id := coalesce(new.auth_user_id, matched_user_id);
      new.user_id := coalesce(new.user_id, matched_user_id);
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_link_employee_auth_user on public.employees;
create trigger trg_link_employee_auth_user
before insert or update of email on public.employees
for each row
execute function public.link_employee_auth_user();

-- 3. Secure RPC so organization members/admins can resolve auth user IDs to names
create or replace function public.get_organization_user_names()
returns table (
  user_id uuid,
  full_name text,
  email text
)
language sql
security definer
set search_path = public, auth
as $$
  select distinct
    u.id as user_id,
    coalesce(
      nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
      nullif(
        trim(
          concat_ws(
            ' ',
            u.raw_user_meta_data ->> 'first_name',
            u.raw_user_meta_data ->> 'last_name'
          )
        ),
        ''
      ),
      u.email
    ) as full_name,
    u.email
  from auth.users u
  inner join public.organization_members target_om
    on target_om.user_id = u.id
  inner join public.organization_members caller_om
    on caller_om.organization_id = target_om.organization_id
  where auth.uid() is not null
    and caller_om.user_id = auth.uid()
    and lower(coalesce(caller_om.status, 'active')) = 'active';
$$;

revoke all on function public.get_organization_user_names() from public;
grant execute on function public.get_organization_user_names() to authenticated;
