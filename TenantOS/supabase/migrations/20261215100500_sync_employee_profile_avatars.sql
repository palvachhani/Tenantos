update public.employees e
set avatar_path = u.raw_user_meta_data ->> 'avatar_path'
from auth.users u
where e.avatar_path is null
  and (e.auth_user_id = u.id or e.user_id = u.id)
  and (u.raw_user_meta_data ->> 'avatar_path') like u.id::text || '/%'
  and exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'employee-avatars'
      and o.name = u.raw_user_meta_data ->> 'avatar_path'
  );

drop policy if exists "Organization members can view employee profile photos"
  on storage.objects;
create policy "Organization members can view employee profile photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    where (
      (
        e.id::text = (storage.foldername(name))[2]
        and e.organization_id::text = (storage.foldername(name))[1]
      )
      or e.avatar_path = name
    )
      and (
        e.auth_user_id = auth.uid()
        or e.user_id = auth.uid()
        or exists (
          select 1
          from public.organization_members om
          where om.organization_id = e.organization_id
            and om.user_id = auth.uid()
            and lower(coalesce(om.status, 'active')) = 'active'
        )
      )
  )
);

drop policy if exists "Organization admins can upload employee profile photos"
  on storage.objects;
create policy "Organization admins can upload employee profile photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and (
        e.auth_user_id = auth.uid()
        or e.user_id = auth.uid()
        or exists (
          select 1
          from public.organization_members om
          where om.organization_id = e.organization_id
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
  )
);

drop policy if exists "Organization admins can update employee profile photos"
  on storage.objects;
create policy "Organization admins can update employee profile photos"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and (
        e.auth_user_id = auth.uid()
        or e.user_id = auth.uid()
        or exists (
          select 1
          from public.organization_members om
          where om.organization_id = e.organization_id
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
  )
)
with check (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and (
        e.auth_user_id = auth.uid()
        or e.user_id = auth.uid()
        or exists (
          select 1
          from public.organization_members om
          where om.organization_id = e.organization_id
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
  )
);

drop policy if exists "Organization admins can delete employee profile photos"
  on storage.objects;
create policy "Organization admins can delete employee profile photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and (
        e.auth_user_id = auth.uid()
        or e.user_id = auth.uid()
        or exists (
          select 1
          from public.organization_members om
          where om.organization_id = e.organization_id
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
  )
);
