-- Automatically mark invited employees as Active when they confirm their email
create or replace function public.handle_employee_email_confirmed()
returns trigger
language plpgsql
security definer
as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    update public.employees
    set status = 'Active'
    where (user_id = new.id or email = new.email)
      and status = 'Invited';

    update public.organization_members
    set status = 'Active'
    where user_id = new.id
      and status = 'Invited';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  execute function public.handle_employee_email_confirmed();
