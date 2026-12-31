# PLAN.md — Project State, Roadmap & Collaboration Guide

> Context document for AI assistants working on this repo. Read this alongside the
> project memory (`MEMORY.md` in the Claude project folder). Written 2026-07-16 from
> direct analysis of the codebase at commit `afb8e2d` plus uncommitted changes.

---

## 1. What this project is

A tutor/student booking app. Students sign up, browse a tutor's open availability
slots, and book them; tutors create/delete slots, see who booked, and cancel
bookings. Both sides get transactional emails.

**Stack:** SvelteKit 2 + Svelte 5 (runes), Tailwind CSS 4, Supabase (auth + Postgres
+ RLS + RPCs), nodemailer + Mailtrap, pnpm, Docker (adapter-node, dynamic env vars).

**Owner:** Rogen — learning developer. This project exists primarily to learn. See
§5 before writing any code for them.

---

## 2. Where the project stands

### Working end-to-end
- Email/password signup with email confirmation, Google OAuth ([src/routes/signup/+page.server.js](src/routes/signup/+page.server.js), [src/routes/+page.svelte](src/routes/+page.svelte))
- Session handling: SSR Supabase client in [src/hooks.server.js](src/hooks.server.js), cookie session validated against `auth.getUser()` on every request
- Auth guards: `getSessionOrNull` / `requireSession` / `requireRole` in [src/lib/server/auth.js](src/lib/server/auth.js) — used consistently in every server action
- Student booking flow: choose a tutor, see that tutor's open slots, book via `book_slot` RPC, cancel via `cancel_booking` RPC, confirmation email ([src/routes/book/+page.server.js](src/routes/book/+page.server.js))
- Tutor schedule: next session, 7 days at a glance, add up to 8 slots in a row, delete slot, cancel booking + cancellation email ([src/routes/tutor/+page.server.js](src/routes/tutor/+page.server.js))
- Role-based redirect after login/callback with `homePathFor` ([src/lib/homePath.js](src/lib/homePath.js)): tutor → `/tutor`, waiting tutor → `/pending`, student → `/book`
- Styled HTML emails ([src/lib/server/mail.js](src/lib/server/mail.js))
- Docker build with runtime env vars (all env imports are `$env/dynamic/*`)

### Latest work (2026-12-30)
Bug fixes and the security migration (already applied to Supabase), the redesign,
password reset, tutor profiles and a new tutor schedule page. Still to do: test signup, Google login and booking
with real accounts.

### Database (schema is in [supabase/migrations/](supabase/migrations/))
- `profiles`: created by the `handle_new_user` trigger on `auth.users`, never by the app
- `availability_slots`: status open|closed. Overlaps blocked by the `no_overlap` constraint
- `bookings`: status booked|cancelled. Written only through RPCs
- `admins`: who may approve tutors. Add someone with SQL only (see the `tutor_requests` migration)
- RPCs: `book_slot`, `cancel_booking`, `delete_slot`, and the tutor request ones. All `SECURITY DEFINER`, so each
  one must check `auth.uid()` itself
- Signup always creates a student. Tutors get their role from an admin, see "Becoming a tutor"

### Tutor profiles
Tutors edit their photo, name, subjects and "about you" text on `/tutor/profile`. Students see
these when they choose a tutor on `/book`. The suggested subjects are in [src/lib/subjects.js](src/lib/subjects.js);
tutors can add their own. Subjects belong to the tutor, not to a single slot.
Students read them through the `get_tutors` function, never from `profiles` directly: RLS
hides rows, not columns, so a "students can read tutors" policy would also expose emails.
The database part (`20261230185423_tutor_profiles.sql`) is already applied to Supabase.

### Online or in person
Tutors choose what they offer on `/tutor/profile` (`profiles.session_types`); students pick one when
they book (`bookings.session_type`). `book_slot` refuses a type the tutor doesn't offer. The values are
`online` and `on_location`, the same as `profiles.preferred_session` from signup, which only preselects
the choice. Labels live in [src/lib/sessionTypes.js](src/lib/sessionTypes.js).
The database part (`20261230211757_session_types.sql`) is already applied to Supabase.

### Video link and address
Tutors add these on `/tutor/profile` (`profiles.video_link`, `profiles.meeting_address`). They are
private: `get_tutors` leaves them out, and `get_meeting_places` returns only the one that fits each of
the student's own active bookings. The page always shows the latest version; the confirmation email
keeps what was there at booking. Links must be https, checked by the server and the database.
The database part (`20261230212517_meeting_places.sql`) is already applied to Supabase.

### Tutor photos
The browser cuts the photo to a 640x640 JPEG before sending it ([src/lib/photo.js](src/lib/photo.js)):
the server accepts at most 512 KB per request, and redrawing removes hidden data such as GPS.
Files live in the public Supabase bucket `tutor-photos`, one folder per tutor. Public means
anyone with a photo's address can open it. `profiles.photo_path` holds the path, not the full address.
The database part (`20261230210309_tutor_photos.sql`) is already applied to Supabase.

### Choosing a tutor
`/book` lists all tutors, soonest open time first. The chosen tutor is in the address
(`/book?tutor=<id>`), so the back button works. It only filters what is shown; `book_slot`
still decides what can be booked. The subject filter works the same way (`?subject=<name>`) and
lists only subjects that a tutor teaches. If the tutors can't be loaded, all open slots are shown.

### Tutor schedule page
[WeekSchedule.svelte](src/lib/component/WeekSchedule.svelte) shows 7 days from today, not a
calendar week, so no space goes to days that are over. Purple is booked, yellow is open.
Details, adding and removing happen in dialogs built on [Modal.svelte](src/lib/component/Modal.svelte),
which uses the browser's own `<dialog>`. The form preview and the server both use `buildSlots` in
[src/lib/slots.js](src/lib/slots.js), so the tutor saves exactly what they saw.
Cancelling a session reopens its slot (`cancel_booking` does this); the page tells the tutor so.

### Password reset
`/forgot-password` emails a link → `/auth/callback` passes its one-time code on →
`/reset-password` checks the code when the form is sent, saves the password and signs out
other devices. The code is not checked on opening, because email scanners open links too.
It works on any device, but only with our template,
[supabase/templates/reset-password.html](supabase/templates/reset-password.html), pasted into
the Supabase dashboard. The default template still works, in the same browser only.
Supabase sends both emails through custom SMTP (Mailtrap), not `mail.js`. At launch, change the
Site URL there from localhost to the live address.

### Becoming a tutor (decision)
Tutors see students' phone, age and notes, and our students are teens, so an admin approves every
tutor. Signing up as a tutor creates a student with `profiles.tutor_request = 'pending'`; all rules
check `role = 'tutor'`, so they can't do anything extra while they wait on `/pending`. Admins approve or
decline on `/admin`. Google signups are always students.

### Confirming an account
Works the same way: the email → `/auth/callback` → `/confirm`, which sends the code by itself as soon
as it opens in a browser. Its template is
[supabase/templates/confirm-signup.html](supabase/templates/confirm-signup.html). With the default
template the link only signs people in in the browser they signed up with.

### Look and feel (decision)
Bold and playful, for teens 13-17. Colours, fonts and the shared classes (`btn`, `card`,
`field`, `notice`) live in [src/app.css](src/app.css); change them there, not per page.
`AuthLayout.svelte` frames login and signup, `AppHeader.svelte` the logged-in pages.
Both show the Easy Learning logo from [src/lib/assets/logo/](src/lib/assets/logo/). The name is for
now: page titles and our emails take it from [src/lib/appName.js](src/lib/appName.js).
The photos on login and signup are decorative stock images; see
[src/lib/assets/photos/README.md](src/lib/assets/photos/README.md).

### Loading speed
The database is in Oregon (us-west-2), so every trip takes about 0.2 s from Curaçao. In a `load`
function, run queries that don't need each other's answers together with `Promise.all`. Host the
site in or near US West. `+layout.svelte` shows a thin loading bar between pages.

### Fades
Student pages cross-fade in 0.2 s, using the browser's View Transitions (`onNavigate` in
`+layout.svelte`). It starts after the next page has loaded, so it adds no loading time. The browser
ignores clicks during that fade, so changes within a page (filter, chosen tutor, day, sessions) use
`quickFade` from [src/lib/fade.js](src/lib/fade.js) inside a `fade-stack` instead. Tutor pages don't
fade, and neither does anything for people whose device asks for less motion.

### Time handling (decision)
The database stores UTC. Everything is shown and entered in the person's profile
timezone, using only [src/lib/dateTime.js](src/lib/dateTime.js). `TimezoneSync.svelte`
keeps the profile timezone equal to the device's. Emails use the recipient's timezone.

---

## 3. Known issues & technical debt (prioritized)

### 3.1 🟡 Mark the baseline migration as applied before using the Supabase CLI
`20261230000000_baseline_schema.sql` only documents the original schema and must never
run on the live project. Before the first `supabase db push`, run
`supabase migration repair --status applied 20261230000000`, or the push will try to.

### 3.2 🟡 No automated tests in the repo
Good first Vitest targets: `dateTime.js`, `slots.js`, `schedule.js`, `bookingFallback`, `toBookingErrorHelper`,
`isUUID`.

### 3.3 🟡 Missing features found in the review
- Google users are never asked for age, phone or session preference (needs a student profile page)
- Tutors get no email when a student books or cancels
- No custom error page; the wrong role sees a bare 403

### 3.4 🟡 Free Supabase projects pause after about a week of low activity

---

## 4. Roadmap

1. Test with real accounts (signup, Google, booking emails).
2. First tests (§3.2).
3. Student profile page, which also covers Google signups (§3.3).
4. Tutor emails, error page (§3.3).
5. New features: save the subject on a booking, recurring slots, reminder emails.

---

## 5. How to work with Rogen (read before writing code)

Rogen is learning to code and building this project **to grow as a developer**.
The assistant's job is *senior dev mentor*, not code generator. That means:

### Session structure
- **Start by gathering context** (see checklist below), then state your
  understanding of the task in 2–3 sentences and confirm direction before editing.
- **Explain the "why" at decision points.** When there are two reasonable
  approaches (e.g. app code vs. a DB trigger), lay out the tradeoff
  in plain terms and let Rogen choose. Don't decide unilaterally on anything
  architectural; do decide unilaterally on trivia (variable names, obvious fixes).
- **Small steps over big diffs.** Prefer one concept per change so each change is
  understandable. After implementing, briefly recap what changed and what concept
  it demonstrates.
- **Push back** when a request would introduce fragility (e.g. hiding validation,
  skipping ownership checks, hardcoding timezones). Explain the risk concretely,
  then respect the final call.
- **Show relevant schema/SQL before proposing DB-touching changes.** Rogen has
  asked for this explicitly. The schema is in `supabase/migrations/`.

### Context checklist before touching code
1. This file (PLAN.md), especially §3 for known traps.
2. Project memory (`MEMORY.md`) — has Supabase gotchas (RLS policies, FK-join
   shapes, `SECURITY DEFINER`, manual tutor-role assignment).
3. `git status` / `git diff` — there is often uncommitted WIP; don't clobber it.
4. [src/hooks.server.js](src/hooks.server.js) + [src/lib/server/auth.js](src/lib/server/auth.js) — the auth model everything hangs off.
5. For DB work: `supabase/migrations/`.

### Project conventions to preserve
- Every server action starts with `requireRole({ locals, role })`, or `requireAdmin` / `requireProfile`.
- IDs from forms are validated with `isUUID` before any query.
- Mutations that need to bypass RLS go through RPCs, not direct table writes.
- User-facing errors go through a helper, never raw Postgres messages.
- All env access is `$env/dynamic/*` (Docker runtime compatibility) — never switch
  back to `$env/static/*`.
- Svelte 5 runes (`$state`, `$props`) — no legacy `$:` reactivity.

### Anti-patterns already bitten by (don't repeat)
- Writing timestamps in mixed formats / assuming UTC everywhere.
- Treating `user_metadata` as if it were the `profiles` table.
- Copy-pasting Tailwind responsive classes onto the wrong element.
- Duplicating the same logic (role redirect) in multiple places instead of
  extracting it.
- `.single()` queries without checking the error before using the data.
- Letting side-effects (email) sit in the critical path of a DB mutation.

### How Rogen gets the best help (phrasing guide)
- Name the goal, not the implementation: "students should see times in their own
  timezone" beats "add a timezone param to toLocaleString".
- Say when you want to *learn* vs. just *ship*: "walk me through it" → the
  assistant explains and lets you write/choose; "just fix it" → direct edit with a
  short explanation after.
- For DB changes, paste the relevant schema or ask the assistant to fetch it first.
- One feature or bug per session where possible; reference this file's section
  numbers ("let's do §3.2") to skip re-explaining context.

---

## 6. Keeping this file useful

Update PLAN.md when: an item in §3 is fixed (delete it), a roadmap step lands
(check it off), or a new architectural decision is made (record the decision and
the why, one paragraph max). Keep it under ~200 lines; this file is context, not
documentation — the code and future migrations folder are the source of truth.
