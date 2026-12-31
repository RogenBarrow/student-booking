<script>
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { ChevronLeft } from 'lucide-svelte';
    import { APP_NAME } from '$lib/appName.js';
    import AppHeader from '$lib/component/AppHeader.svelte';
    import BookingCalender from '$lib/component/BookingCalender.svelte';
    import TimezoneSync from '$lib/component/TimezoneSync.svelte';
    import TutorInfo from '$lib/component/TutorInfo.svelte';
    import { dayInTimeZone, formatShortDay, formatSlot, formatTime, formatWeekday } from '$lib/dateTime.js';
    import { quickFade } from '$lib/fade.js';
    import { sessionLabel } from '$lib/sessionTypes.js';
    import { isSameSubject } from '$lib/subjects.js';

    const { data, form } = $props();

    /** @param {{ start_time: string }[]} slots */
    const soonest = (slots) => (slots.length ? Date.parse(slots[0].start_time) : Number.MAX_SAFE_INTEGER);

    // Each tutor with their own open slots, soonest first. Tutors without any go last.
    const tutors = $derived(
        data.tutors
            .map((tutor) => ({
                ...tutor,
                name: tutor.display_name ?? 'Tutor',
                slots: data.slots.filter((slot) => slot.tutor_id === tutor.id)
            }))
            .sort((a, b) => soonest(a.slots) - soonest(b.slots))
    );

    // Only subjects that a tutor teaches, so a filter never comes up empty.
    const subjects = $derived(
        data.tutors
            .flatMap((tutor) => tutor.subjects)
            .filter((subject, i, all) => all.findIndex((other) => isSameSubject(other, subject)) === i)
            .sort((a, b) => a.localeCompare(b))
    );

    // The choices live in the address (/book?subject=...&tutor=...), so the back button
    // works. A subject that nobody teaches any more is ignored.
    const chosenSubject = $derived(subjects.find((subject) => isSameSubject(subject, page.url.searchParams.get('subject') ?? '')));
    const chosen = $derived(tutors.find((tutor) => tutor.id === page.url.searchParams.get('tutor')));

    const shownTutors = $derived(
        chosenSubject ? tutors.filter((tutor) => tutor.subjects.some((subject) => isSameSubject(subject, chosenSubject))) : tutors
    );

    /** @param {{ subject?: string, tutor?: string }} choices */
    const bookUrl = ({ subject, tutor }) => {
        const params = new URLSearchParams();
        if (subject) params.set('subject', subject);
        if (tutor) params.set('tutor', tutor);
        return params.size ? `/book?${params}` : '/book';
    };

    /** @param {string} iso */
    const shortWhen = (iso) => {
        const day = dayInTimeZone(iso, data.timezone);
        return `${formatWeekday(day)}, ${formatShortDay(day)}, ${formatTime(iso, data.timezone)}`;
    };
</script>

<svelte:head>
    <title>Book a session · {APP_NAME}</title>
</svelte:head>

<TimezoneSync userId={data.userId} timezone={data.timezone} />

<AppHeader displayName={data.displayName} subtitle="Ready to learn something new?" isAdmin={data.isAdmin} />

<main class="mx-auto max-w-6xl px-4 pb-12 -mt-14 flex flex-col gap-5">
    {#if form?.message}
        <!-- "Book it" can be far down the page on a phone, so bring each new message into view. -->
        {#key form}
            <p in:quickFade|global {@attach (el) => el.scrollIntoView({ block: 'center' })} class="notice {form.success ? 'notice-success' : 'bg-white text-brick'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
        {/key}
    {/if}
    {#if data.message}
        <p class="notice bg-white text-brick" role="alert">{data.message}</p>
    {/if}

    <div class="grid gap-5 lg:grid-cols-[2fr_1fr] items-start">
        <section class="card fade-stack">
            {#key chosen?.id}
                <div transition:quickFade>
                    {#if chosen}
                        <a href={bookUrl({ subject: chosenSubject })} class="btn btn-outline mb-5">
                            <ChevronLeft size={20} aria-hidden="true" />
                            {chosenSubject ? `${chosenSubject} tutors` : 'All tutors'}
                        </a>
                        <div class="rounded-3xl bg-mist p-5 mb-6 text-center">
                            <h2 class="text-3xl wrap-anywhere">{chosen.name}</h2>
                            <TutorInfo tutor={chosen} />
                        </div>
                        {@render pickDay(chosen.slots, chosen)}
                    {:else if tutors.length > 0}
                        <h2 class="text-2xl">Choose your tutor</h2>
                        {#if subjects.length > 0}
                            <nav class="mt-4" aria-labelledby="subject-filter">
                                <p id="subject-filter" class="label">Which subject do you need?</p>
                                <!-- replacestate: going back leaves the page, instead of undoing each filter. -->
                                <ul class="flex flex-wrap gap-2" data-sveltekit-replacestate data-sveltekit-noscroll data-sveltekit-keepfocus>
                                    {#each [undefined, ...subjects] as subject}
                                        {@const current = subject === chosenSubject}
                                        <li>
                                            <a href={bookUrl({ subject })} aria-current={current ? 'true' : undefined}
                                                class="flex min-h-9 items-center rounded-xl border-2 px-3 text-sm font-bold wrap-anywhere
                                                    {current ? 'border-sun-dark bg-sun' : 'border-grape/30 bg-mist hover:border-grape/60'}">{subject ?? 'All subjects'}</a>
                                        </li>
                                    {/each}
                                </ul>
                            </nav>
                        {/if}
                        <p class="mt-4 mb-4 text-muted" role="status">
                            {#if chosenSubject}
                                {shownTutors.length === 1 ? '1 tutor teaches' : `${shownTutors.length} tutors teach`} {chosenSubject}.
                            {:else}
                                Choose a tutor, then pick a time that suits you.
                            {/if}
                        </p>
                        <div class="fade-stack">
                            {#key chosenSubject}
                                <ul transition:quickFade class="grid gap-3 sm:grid-cols-2">
                                    {#each shownTutors as tutor (tutor.id)}
                                        <li class="flex flex-col rounded-3xl bg-mist p-5 text-center">
                                            <h3 class="text-xl wrap-anywhere">{tutor.name}</h3>
                                            <TutorInfo {tutor} />
                                            <div class="mt-auto pt-4">
                                                {#if tutor.slots.length > 0}
                                                    <p class="mb-3 text-muted">Next open time: <span class="block font-bold text-ink">{shortWhen(tutor.slots[0].start_time)}</span></p>
                                                    <a href={bookUrl({ subject: chosenSubject, tutor: tutor.id })} class="btn bg-grape text-white hover:bg-grape-dark w-full" aria-label="See times with {tutor.name}">See times</a>
                                                {:else}
                                                    <p class="text-muted">No open times right now. Check back soon!</p>
                                                {/if}
                                            </div>
                                        </li>
                                    {/each}
                                </ul>
                            {/key}
                        </div>
                    {:else}
                        <!-- The tutors could not be loaded. Showing every open slot keeps booking possible. -->
                        {@render pickDay(data.slots)}
                    {/if}
                </div>
            {/key}
        </section>

        <section class="card">
            <h2 class="text-2xl mb-4">Your sessions</h2>
            <div class="fade-stack">
                {#if data.bookings.length === 0}
                    <p transition:quickFade class="text-muted">Nothing booked yet. Pick a day to get started.</p>
                {:else}
                    <ul transition:quickFade class="flex flex-col gap-3">
                        {#each data.bookings as booking (booking.id)}
                            {@const when = formatSlot(booking.availability_slots.start_time, booking.availability_slots.end_time, data.timezone)}
                            {@const tutorName = data.tutors.find((tutor) => tutor.id === booking.tutor_id)?.display_name}
                            <li transition:quickFade class="rounded-3xl bg-mist p-4">
                                <p class="font-bold">{when}</p>
                                {#if tutorName}<p class="text-muted wrap-break-word">with {tutorName}</p>{/if}
                                {#if booking.session_type}<p class="text-muted">{sessionLabel(booking.session_type)}</p>{/if}
                                {#if booking.session_type === 'online' && booking.meetingPlace}
                                    <a class="btn btn-outline mt-3 hover:border-grape" href={booking.meetingPlace} target="_blank" rel="noopener noreferrer" aria-label="Join video call on {when}">Join video call</a>
                                {:else if booking.meetingPlace}
                                    <p class="mt-2 whitespace-pre-line wrap-anywhere">{booking.meetingPlace}</p>
                                {:else if booking.session_type && booking.meetingPlace === null}
                                    <p class="mt-2">Your tutor hasn't added {booking.session_type === 'online' ? 'a video link' : 'an address'} yet.</p>
                                {/if}
                                <form method="POST" action="?/cancelBooking" use:enhance class="mt-3">
                                    <input type="hidden" name="booking_id" value={booking.id}>
                                    <button type="submit" class="btn btn-danger" aria-label="Cancel session on {when}">Cancel</button>
                                </form>
                            </li>
                        {/each}
                    </ul>
                {/if}
            </div>
        </section>
    </div>
</main>

{#snippet pickDay(/** @type {typeof data.slots} */ slots, /** @type {typeof chosen} */ tutor = undefined)}
    <h2 class="text-2xl">Pick a day</h2>
    {#if slots.length === 0}
        <p class="mt-3 rounded-3xl bg-mist px-5 py-10 text-center font-bold">No open times right now. Check back soon!</p>
    {:else}
        <p class="mt-1 mb-5 text-muted">Yellow days have open times. Times are shown in {data.timezone}.</p>
        <BookingCalender {slots} tutorName={tutor?.name} sessionTypes={tutor?.session_types} preferredSession={data.preferredSession} timezone={data.timezone} />
    {/if}
{/snippet}
