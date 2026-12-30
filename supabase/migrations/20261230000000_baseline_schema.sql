-- Baseline: the schema as it existed in Supabase on 2026-12-30, before any fixes.
--
-- DO NOT run this against the live project: everything here already exists there.
-- It is in the repo so the schema can be read, reviewed and rebuilt from scratch.
-- It includes the security problems that the next migration fixes.

create extension if not exists btree_gist with schema public;

create type public.user_role as enum ('student', 'tutor');
create type public.slot_status as enum ('open', 'closed');
create type public.booking_status as enum ('booked', 'cancelled');

-- Tables ---------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'student',
  display_name text,
  timezone text not null,
  email text,
  age integer,
  phone text,
  notes text,
  session_type text,
  preferred_session text
    constraint profiles_preferred_session_check
    check (preferred_session = any (array['online'::text, 'on_location'::text]))
);

create table public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status public.slot_status not null default 'open',
  constraint availability_slots_check check (end_time > start_time),
  -- One tutor cannot have two slots that overlap in time.
  constraint no_overlap exclude using gist (
    tutor_id with =,
    tstzrange(start_time, end_time) with &&
  )
);

create index availability_slots_time_idx
  on public.availability_slots using btree (start_time, end_time);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.availability_slots (id) on delete restrict,
  student_id uuid not null references public.profiles (id) on delete cascade,
  tutor_id uuid not null references public.profiles (id) on delete cascade,
  status public.booking_status not null default 'booked',
  created_at timestamptz not null default now()
);

-- A slot can have many cancelled bookings, but only one active one.
create unique index bookings_slot_id_active_unique
  on public.bookings using btree (slot_id)
  where (status <> 'cancelled'::public.booking_status);

-- Row level security ---------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.availability_slots enable row level security;
alter table public.bookings enable row level security;

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Authenticated users can read profiles" on public.profiles
  for select using (auth.role() = 'authenticated'::text);
create policy profiles_self_select on public.profiles
  for select using (auth.uid() = id);
create policy profiles_self_update on public.profiles
  for update using (auth.uid() = id);

create policy slots_tutor_manage on public.availability_slots
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());
create policy slots_select_open_or_tutor on public.availability_slots
  for select using (status = 'open'::public.slot_status or tutor_id = auth.uid());
create policy "Students can read their booked slots" on public.availability_slots
  for select to authenticated using (
    exists (
      select 1 from public.bookings
      where bookings.slot_id = availability_slots.id
        and bookings.student_id = auth.uid()
    )
  );

create policy bookings_insert_self on public.bookings
  for insert with check (student_id = auth.uid());
create policy bookings_select_owner_or_tutor on public.bookings
  for select using (student_id = auth.uid() or tutor_id = auth.uid());

grant all on public.profiles, public.availability_slots, public.bookings
  to anon, authenticated, service_role;

-- Functions ------------------------------------------------------------------

create or replace function public.book_slot(p_slot_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_slot availability_slots;
  v_booking bookings;
begin
  select * into v_slot
  from availability_slots
  where id = p_slot_id
  for update;

  if not found or v_slot.status <> 'open' then
    raise exception 'Slot not available';
  end if;

  insert into bookings (slot_id, student_id, tutor_id)
  values (p_slot_id, auth.uid(), v_slot.tutor_id)
  returning * into v_booking;

  update availability_slots
  set status = 'closed'
  where id = p_slot_id;

  return v_booking;
end;
$function$;

create or replace function public.cancel_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
as $function$
declare v_slot_id uuid;
begin
  select slot_id into v_slot_id from bookings where id = p_booking_id;
  update bookings set status = 'cancelled' where id = p_booking_id;
  update availability_slots set status = 'open' where id = v_slot_id;
end;
$function$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $function$
begin
  insert into public.profiles (id, email, display_name, role, timezone)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim((new.raw_user_meta_data->>'first_name') || ' ' || (new.raw_user_meta_data->>'last_name')), ''),
      new.email
    ),
    'student',
    coalesce(new.raw_user_meta_data->>'timezone', 'UTC')
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

grant execute on function
  public.book_slot(uuid), public.cancel_booking(uuid), public.handle_new_user()
  to anon, authenticated, service_role;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
