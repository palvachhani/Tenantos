drop policy if exists "Organization admins can view organization leave requests"
  on public.leave_requests;
create policy "Organization admins can view organization leave requests"
on public.leave_requests
for select
to authenticated
using (
  exists (
    select 1
    from public.organization_members om
    where om.organization_id = leave_requests.organization_id
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(replace(coalesce(om.role, ''), '_', ' ')) in (
        'admin',
        'owner',
        'organization admin',
        'super admin'
      )
  )
);

drop policy if exists "Organization admins can update organization leave requests"
  on public.leave_requests;
create policy "Organization admins can update organization leave requests"
on public.leave_requests
for update
to authenticated
using (
  exists (
    select 1
    from public.organization_members om
    where om.organization_id = leave_requests.organization_id
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(replace(coalesce(om.role, ''), '_', ' ')) in (
        'admin',
        'owner',
        'organization admin',
        'super admin'
      )
  )
)
with check (
  exists (
    select 1
    from public.organization_members om
    where om.organization_id = leave_requests.organization_id
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(replace(coalesce(om.role, ''), '_', ' ')) in (
        'admin',
        'owner',
        'organization admin',
        'super admin'
      )
  )
);
