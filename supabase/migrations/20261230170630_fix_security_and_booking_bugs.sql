-- Security and correctness fixes found in the 2026-12-30 review.
--
-- Two layers protect each table, and a request must pass both:
--   GRANT  = which operations and columns a role may touch at all
--   POLICY = which rows it may touch
-- Apply this BEFORE deploying the matching app code, which calls delete_slot().

-- 1. Table permissions -------------------------------------------------------
-- Start from nothing, then allow only what the app uses. Visitors who are not
-- signed in (anon) need no table access.

revoke all on public.profiles, public.availability_slots, public.bookings
  from anon, authenticated;

grant select on public.profiles, public.availability_slots, public.bookings
  to authenticated;

-- `role`, `email` and `id` are left out on purpose. Before this, a student could
-- update their own row and set role = 'tutor'.
grant update (display_name, timezone, age, phone, preferred_session, notes)
  on public.profiles to authenticated;

grant insert on public.availability_slots to authenticated;

-- 2. Profiles: only you, and tutors you have booked with ----------------------
-- Profiles are created by the handle_new_user trigger, so users need no insert.

drop policy "Users can insert their own profile" on public.profiles;
drop policy "Authenticated users can read profiles" on public.profiles;
drop policy profiles_self_update on public.profiles;

create policy profiles_self_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy profiles_select_own_students on public.profiles
  for select to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.student_id = profiles.id
        and b.tutor_id = (select auth.uid())
    )
  );

-- 3. Slots: only tutors can create them --------------------------------------
-- The old policy checked that tutor_id was your own id, but not that you were
-- a tutor. Deleting goes through delete_slot() below.

drop policy slots_tutor_manage on public.availability_slots;

create policy slots_tutor_insert on public.availability_slots
  for insert to authenticated
  with check (
    tutor_id = (select auth.uid())
    and status = 'open'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'tutor'
    )
  );

-- 4. Bookings: only through book_slot() --------------------------------------
-- A direct insert skipped the "is it open?" check and never closed the slot.

drop policy bookings_insert_self on public.bookings;

-- 5. Functions ---------------------------------------------------------------
-- SECURITY DEFINER functions bypass row level security, so each one has to
-- check the caller itself. An empty search_path means every name is written in
-- full and cannot be hijacked by an object with the same name elsewhere.

create or replace function public.book_slot(p_slot_id uuid)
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

  insert into public.bookings (slot_id, student_id, tutor_id)
  values (p_slot_id, auth.uid(), v_slot.tutor_id)
  returning * into v_booking;

  update public.availability_slots
  set status = 'closed'
  where id = p_slot_id;

  return v_booking;
end;
$function$;

create or replace function public.cancel_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_booking public.bookings;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id
    and (student_id = auth.uid() or tutor_id = auth.uid())
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  -- Without this, cancelling twice reopened the slot even if another student
  -- had booked it in between.
  if v_booking.status = 'cancelled' then
    raise exception 'Booking already cancelled';
  end if;

  update public.bookings set status = 'cancelled' where id = v_booking.id;
  update public.availability_slots set status = 'open' where id = v_booking.slot_id;
end;
$function$;

-- A cancelled booking still points at its slot, so a plain delete failed and the
-- tutor could never remove that slot. This clears the cancelled bookings first.
create or replace function public.delete_slot(p_slot_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_slot public.availability_slots;
begin
  select * into v_slot
  from public.availability_slots
  where id = p_slot_id and tutor_id = auth.uid()
  for update;

  if not found then
    raise exception 'Slot not found';
  end if;

  if v_slot.status <> 'open' or exists (
    select 1 from public.bookings
    where slot_id = p_slot_id and status <> 'cancelled'
  ) then
    raise exception 'Slot already booked';
  end if;

  delete from public.bookings where slot_id = p_slot_id and status = 'cancelled';
  delete from public.availability_slots where id = p_slot_id;
end;
$function$;

-- Copies the signup form fields into the profile. The metadata comes from the
-- user, so bad values become null instead of making the whole signup fail.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (
    id, email, display_name, role, timezone, age, phone, preferred_session, notes
  )
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(concat_ws(' ', v_meta->>'first_name', v_meta->>'last_name')), ''),
      nullif(trim(v_meta->>'full_name'), ''),  -- set by Google sign-in
      new.email
    ),
    'student',
    coalesce(nullif(v_meta->>'timezone', ''), 'UTC'),
    case when v_meta->>'age' ~ '^[0-9]{1,3}$' then (v_meta->>'age')::integer end,
    nullif(trim(v_meta->>'phone'), ''),
    case when v_meta->>'preferred_session' in ('online', 'on_location')
      then v_meta->>'preferred_session' end,
    nullif(trim(v_meta->>'notes'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

-- Functions are callable by everyone by default, including without signing in.
revoke execute on function
  public.book_slot(uuid), public.cancel_booking(uuid),
  public.delete_slot(uuid), public.handle_new_user()
  from public, anon, authenticated;

grant execute on function
  public.book_slot(uuid), public.cancel_booking(uuid), public.delete_slot(uuid)
  to authenticated;

-- 6. Clean-up ----------------------------------------------------------------
-- Unused duplicate of preferred_session; empty for every profile on 2026-12-30.

alter table public.profiles drop column session_type;
