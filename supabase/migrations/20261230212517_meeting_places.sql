-- Tutors can add a video link and an address, so students know where to go.

alter table public.profiles
  -- https only: this becomes a link that students click.
  add column video_link text
    constraint profiles_video_link_check check (
      video_link ~ '^https://[^[:space:]]+$' and char_length(video_link) <= 500
    ),
  add column meeting_address text
    constraint profiles_meeting_address_check check (char_length(meeting_address) <= 300);

grant update (video_link, meeting_address) on public.profiles to authenticated;

-- Where to go for each of your own upcoming sessions. These details are private, so
-- they are not in get_tutors(): only a student with an active booking sees them, and
-- only the one that fits the booking. Cancelling takes them away again.
create function public.get_meeting_places()
returns table (booking_id uuid, place text)
language sql
stable
security definer
set search_path to ''
as $function$
  select
    b.id,
    case b.session_type
      when 'online' then p.video_link
      when 'on_location' then p.meeting_address
    end
  from public.bookings b
  join public.profiles p on p.id = b.tutor_id
  join public.availability_slots s on s.id = b.slot_id
  where b.student_id = (select auth.uid())
    and b.status = 'booked'
    and s.end_time >= now();
$function$;

revoke execute on function public.get_meeting_places() from public, anon, authenticated;
grant execute on function public.get_meeting_places() to authenticated;
