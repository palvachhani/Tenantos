alter table public.leave_requests
  add column if not exists employee_record_id uuid;

update public.leave_requests lr
set employee_record_id = (
  select e.id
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
      when u.email is not null
        and lower(trim(e.email)) = lower(trim(u.email)) then 0
      when e.auth_user_id = lr.employee_id then 1
      when e.user_id = lr.employee_id then 2
      when e.id = lr.employee_id then 3
      else 4
    end
  limit 1
);

update public.leave_requests lr
set employee_name = coalesce(
  nullif(trim(concat_ws(' ', e.first_name, e.last_name)), ''),
  e.email
)
from public.employees e
where e.id = lr.employee_record_id;

create or replace function public.set_leave_request_employee_name()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.employee_record_id is not null then
    select coalesce(
      nullif(trim(concat_ws(' ', e.first_name, e.last_name)), ''),
      e.email
    )
    into new.employee_name
    from public.employees e
    left join auth.users u on u.id = new.employee_id
    where e.id = new.employee_record_id
      and e.organization_id = new.organization_id
      and (
        e.auth_user_id = new.employee_id
        or e.user_id = new.employee_id
        or (
          u.email is not null
          and lower(trim(e.email)) = lower(trim(u.email))
        )
      );

    if new.employee_name is null then
      raise exception 'Employee record does not match authenticated requester';
    end if;
  elsif nullif(trim(new.employee_name), '') is null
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
        when u.email is not null
          and lower(trim(e.email)) = lower(trim(u.email)) then 1
        when e.user_id = new.employee_id then 2
        when e.id = new.employee_id then 3
        else 4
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

notify pgrst, 'reload schema';
