-- Tutors can describe themselves and list the subjects they teach.

alter table public.profiles
  add column bio text
    constraint profiles_bio_length check (char_length(bio) <= 500),
  add column subjects text[] not null default '{}'
    constraint profiles_subjects_size check (
      cardinality(subjects) <= 10
      and array_position(subjects, null) is null
      and char_length(array_to_string(subjects, '')) <= 400
    );

-- The existing profiles_self_update policy already limits this to your own row.
grant update (bio, subjects) on public.profiles to authenticated;

-- What students may see about tutors. Row level security can hide rows but not
-- columns, so opening the tutor rows in `profiles` would also show their email and
-- phone. This function returns only the public columns instead.
create function public.get_tutors()
returns table (id uuid, display_name text, bio text, subjects text[])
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
    p.subjects
  from public.profiles p
  where p.role = 'tutor';
$function$;

revoke execute on function public.get_tutors() from public, anon, authenticated;
grant execute on function public.get_tutors() to authenticated;
