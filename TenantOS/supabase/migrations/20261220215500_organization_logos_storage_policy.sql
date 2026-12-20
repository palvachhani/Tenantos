-- Allow authenticated users (org members and super admins) to view organization logos in employee-avatars/org-logos/<org_id>/...
drop policy if exists "Org members and super admins can view organization logos"
  on storage.objects;
create policy "Org members and super admins can view organization logos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1] = 'org-logos'
);

-- Allow org admins to upload organization logos
drop policy if exists "Org admins can upload organization logos"
  on storage.objects;
create policy "Org admins can upload organization logos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1] = 'org-logos'
  and exists (
    select 1
    from public.organization_members om
    where om.organization_id::text = (storage.foldername(name))[2]
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(coalesce(om.role, '')) in ('admin', 'owner', 'organization admin', 'org admin')
  )
);

-- Allow org admins to delete old organization logos
drop policy if exists "Org admins can delete organization logos"
  on storage.objects;
create policy "Org admins can delete organization logos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1] = 'org-logos'
  and exists (
    select 1
    from public.organization_members om
    where om.organization_id::text = (storage.foldername(name))[2]
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(coalesce(om.role, '')) in ('admin', 'owner', 'organization admin', 'org admin')
  )
);
