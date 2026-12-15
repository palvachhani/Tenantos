insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'employee-avatars',
  'employee-avatars',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Employees can view their own profile photos"
  on storage.objects;
create policy "Employees can view their own profile photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Employees can upload their own profile photos"
  on storage.objects;
create policy "Employees can upload their own profile photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Employees can update their own profile photos"
  on storage.objects;
create policy "Employees can update their own profile photos"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Employees can delete their own profile photos"
  on storage.objects;
create policy "Employees can delete their own profile photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'employee-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
