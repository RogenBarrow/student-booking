-- People can sign up as a tutor, but an admin approves them first. Until then they stay
-- a student with a request, so every rule that asks for role = 'tutor' keeps them out.

-- Null: never asked, already approved, or changed their mind. Not in any update grant,
-- so nobody can change it on their own profile directly.
alter table public.profiles
  add column tutor_request text
    constraint profiles_tutor_request_check check (tutor_request in ('pending', 'declined'));

-- Who may approve tutors. People can only see their own row, and nobody can add one
-- through the site. Add an admin in the SQL editor:
--   insert into public.admins select id from public.profiles where email = '...';
create table public.admins (
  user_id uuid primary key references public.profiles (id) on delete cascade
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;

create policy admins_select_self on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Same as before, plus tutor_request. The role is always 'student': the metadata comes
-- from the user, so it may only ask to become a tutor.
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
    id, email, display_name, role, timezone, age, phone, preferred_session, notes, tutor_request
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
    nullif(trim(v_meta->>'notes'), ''),
    case when v_meta->>'account_type' = 'tutor' then 'pending' end
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

-- For someone who picked "tutor" by mistake, or was declined.
create function public.withdraw_tutor_request()
returns void
language sql
security definer
set search_path to ''
as $function$
  update public.profiles set tutor_request = null where id = (select auth.uid());
$function$;

-- The list on the admin page. Empty for everyone who isn't an admin. People who haven't
-- confirmed their email are left out, because the address might not be theirs.
create function public.get_tutor_requests()
returns table (
  id uuid, display_name text, email text, phone text, age integer, notes text,
  tutor_request text, created_at timestamptz
)
language sql
stable
security definer
set search_path to ''
as $function$
  select p.id, p.display_name, p.email, p.phone, p.age, p.notes, p.tutor_request, u.created_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.tutor_request is not null
    and p.role = 'student'
    and u.email_confirmed_at is not null
    and exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
  order by u.created_at;
$function$;

-- Approves or declines. Someone who was declined can still be approved later.
-- Returns the email address, so the app can tell them.
create function public.review_tutor_request(p_user_id uuid, p_approve boolean)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_email text;
begin
  if not exists (select 1 from public.admins a where a.user_id = auth.uid()) then
    raise exception 'Not allowed';
  end if;

  update public.profiles p
  set role = case when p_approve then 'tutor'::public.user_role else p.role end,
      tutor_request = case when p_approve then null else 'declined' end
  where p.id = p_user_id
    and p.role = 'student'
    and p.tutor_request is not null
    and exists (
      select 1 from auth.users u where u.id = p.id and u.email_confirmed_at is not null
    )
  returning p.email into v_email;

  if not found then
    raise exception 'Request not found';
  end if;

  return v_email;
end;
$function$;

revoke execute on function
  public.withdraw_tutor_request(), public.get_tutor_requests(),
  public.review_tutor_request(uuid, boolean)
  from public, anon, authenticated;

grant execute on function
  public.withdraw_tutor_request(), public.get_tutor_requests(),
  public.review_tutor_request(uuid, boolean)
  to authenticated;
