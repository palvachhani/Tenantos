alter table public.employees
  add column if not exists photo_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'employee-photos',
  'employee-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Organization members can view employee photos"
  on storage.objects;
create policy "Organization members can view employee photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'employee-photos'
  and exists (
    select 1
    from public.organization_members om
    where om.organization_id::text = (storage.foldername(name))[1]
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
  )
);

drop policy if exists "Organization admins can upload employee photos"
  on storage.objects;
create policy "Organization admins can upload employee photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'employee-photos'
  and exists (
    select 1
    from public.organization_members om
    where om.organization_id::text = (storage.foldername(name))[1]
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

drop policy if exists "Organization admins can update employee photos"
  on storage.objects;
create policy "Organization admins can update employee photos"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'employee-photos'
  and exists (
    select 1
    from public.organization_members om
    where om.organization_id::text = (storage.foldername(name))[1]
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
  bucket_id = 'employee-photos'
  and exists (
    select 1
    from public.organization_members om
    where om.organization_id::text = (storage.foldername(name))[1]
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

drop policy if exists "Organization admins can delete employee photos"
  on storage.objects;
create policy "Organization admins can delete employee photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'employee-photos'
  and exists (
    select 1
    from public.organization_members om
    where om.organization_id::text = (storage.foldername(name))[1]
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
