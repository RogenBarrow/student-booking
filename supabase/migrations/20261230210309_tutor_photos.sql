-- Tutors can upload a photo, which students see when they choose a tutor.

-- A public bucket: anyone who has a photo's address can open it, like a profile
-- picture on any website. The policies below decide who can add and remove files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tutor-photos', 'tutor-photos', true, 409600, array['image/jpeg']);

-- Every tutor has their own folder, named after their user id.
create policy tutor_photos_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'tutor-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'tutor'
    )
  );

-- Storage needs select as well as delete to remove a file. Limiting it to your own
-- folder means nobody can list the photos of others.
create policy tutor_photos_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'tutor-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy tutor_photos_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'tutor-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Where the photo is in the bucket. It must be in your own folder, so a profile
-- can't point at someone else's photo.
alter table public.profiles
  add column photo_path text
    constraint profiles_photo_path_own check (
      photo_path ~ ('^' || id::text || '/[0-9a-f-]{36}\.jpg$')
    );

grant update (photo_path) on public.profiles to authenticated;

-- Postgres can't add a column to a function's result, so replace the function.
drop function public.get_tutors();

create function public.get_tutors()
returns table (id uuid, display_name text, bio text, subjects text[], photo_path text)
language sql
stable
security definer
set search_path to ''
as $function$
  select
    p.id,
    -- Without a name, display_name falls back to the email address. Keep that private.
    case when position('@' in p.display_name) = 0 then p.display_name end,
    p.bio,
    p.subjects,
    p.photo_path
  from public.profiles p
  where p.role = 'tutor';
$function$;

revoke execute on function public.get_tutors() from public, anon, authenticated;
grant execute on function public.get_tutors() to authenticated;
