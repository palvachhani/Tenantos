alter table public.leave_requests
  add column if not exists employee_name text;

update public.leave_requests lr
set employee_name = coalesce(
  (
    select coalesce(
      nullif(trim(concat_ws(' ', e.first_name, e.last_name)), ''),
      e.email
    )
    from public.employees e
    left join auth.users u on u.id = lr.employee_id
    where e.organization_id = lr.organization_id
      and (
        e.auth_user_id = lr.employee_id
        or e.user_id = lr.employee_id
        or e.id = lr.employee_id
        or (
          u.email is not null
          and lower(trim(e.email)) = lower(trim(u.email))
        )
      )
    order by
      case
        when e.auth_user_id = lr.employee_id then 0
        when e.user_id = lr.employee_id then 1
        when e.id = lr.employee_id then 2
        else 3
      end
    limit 1
  ),
  (
    select coalesce(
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
    )
    from auth.users u
    where u.id = lr.employee_id
  )
)
where nullif(trim(lr.employee_name), '') is null
  or lower(trim(lr.employee_name)) = lower(lr.employee_id::text);

create or replace function public.set_leave_request_employee_name()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if nullif(trim(new.employee_name), '') is null
    or lower(trim(new.employee_name)) = lower(new.employee_id::text)
  then
    select coalesce(
      nullif(trim(concat_ws(' ', e.first_name, e.last_name)), ''),
      e.email
    )
    into new.employee_name
    from public.employees e
    left join auth.users u on u.id = new.employee_id
    where e.organization_id = new.organization_id
      and (
        e.auth_user_id = new.employee_id
        or e.user_id = new.employee_id
        or e.id = new.employee_id
        or (
          u.email is not null
          and lower(trim(e.email)) = lower(trim(u.email))
        )
      )
    order by
      case
        when e.auth_user_id = new.employee_id then 0
        when e.user_id = new.employee_id then 1
        when e.id = new.employee_id then 2
        else 3
      end
    limit 1;
  end if;

  if nullif(trim(new.employee_name), '') is null
    or lower(trim(new.employee_name)) = lower(new.employee_id::text)
  then
    select coalesce(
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
    )
    into new.employee_name
    from auth.users u
    where u.id = new.employee_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_set_leave_request_employee_name
  on public.leave_requests;
create trigger trg_set_leave_request_employee_name
before insert or update
on public.leave_requests
for each row
execute function public.set_leave_request_employee_name();

notify pgrst, 'reload schema';
