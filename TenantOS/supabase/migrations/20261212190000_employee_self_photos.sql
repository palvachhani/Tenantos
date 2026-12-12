drop policy if exists "Employees can upload their own photos"
  on storage.objects;
create policy "Employees can upload their own photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'employee-photos'
  and (storage.foldername(name))[2] = auth.uid()::text
  and exists (
    select 1
    from public.employees e
    join public.organization_members om
      on om.organization_id = e.organization_id
    where e.organization_id::text = (storage.foldername(name))[1]
      and coalesce(e.auth_user_id, e.user_id) = auth.uid()
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
  )
);

drop policy if exists "Employees can delete their own photos"
  on storage.objects;
create policy "Employees can delete their own photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'employee-photos'
  and (storage.foldername(name))[2] = auth.uid()::text
  and exists (
    select 1
    from public.employees e
    join public.organization_members om
      on om.organization_id = e.organization_id
    where e.organization_id::text = (storage.foldername(name))[1]
      and coalesce(e.auth_user_id, e.user_id) = auth.uid()
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
  )
);
