-- Tutors choose how they teach (online, in person or both) and students pick one of
-- those when they book. The values match profiles.preferred_session.

-- Existing tutors start with both, so students can keep booking them.
alter table public.profiles
  add column session_types text[] not null default '{online,on_location}'
    constraint profiles_session_types_check check (
      cardinality(session_types) between 1 and 2
      and session_types <@ array['online', 'on_location']
    );

grant update (session_types) on public.profiles to authenticated;

-- Null for bookings made before this existed.
alter table public.bookings
  add column session_type text
    constraint bookings_session_type_check check (session_type in ('online', 'on_location'));

-- Replace the function instead of adding a second version with the same name. The new
-- argument is optional, so app code from before this change can still book.
drop function public.book_slot(uuid);

create function public.book_slot(p_slot_id uuid, p_session_type text default null)
returns public.bookings
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_slot public.availability_slots;
  v_booking public.bookings;
begin
  -- FOR UPDATE makes a second student wait here until the first is finished.
  select * into v_slot
  from public.availability_slots
  where id = p_slot_id
  for update;

  if not found or v_slot.status <> 'open' or v_slot.start_time <= now() then
    raise exception 'Slot not available';
  end if;

  if p_session_type is not null and not exists (
    select 1 from public.profiles p
    where p.id = v_slot.tutor_id and p_session_type = any (p.session_types)
  ) then
    raise exception 'Session type not offered';
  end if;

  insert into public.bookings (slot_id, student_id, tutor_id, session_type)
  values (p_slot_id, auth.uid(), v_slot.tutor_id, p_session_type)
  returning * into v_booking;

  update public.availability_slots
  set status = 'closed'
  where id = p_slot_id;

  return v_booking;
end;
$function$;

revoke execute on function public.book_slot(uuid, text) from public, anon, authenticated;
grant execute on function public.book_slot(uuid, text) to authenticated;

-- Students need to see what each tutor offers.
drop function public.get_tutors();

create function public.get_tutors()
returns table (id uuid, display_name text, bio text, subjects text[], photo_path text, session_types text[])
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
    p.photo_path,
    p.session_types
  from public.profiles p
  where p.role = 'tutor';
$function$;

revoke execute on function public.get_tutors() from public, anon, authenticated;
grant execute on function public.get_tutors() to authenticated;
