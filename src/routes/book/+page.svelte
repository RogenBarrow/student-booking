<script>
    import { enhance } from '$app/forms';
    import { page } from '$app/state';
    import { ChevronLeft } from 'lucide-svelte';
    import AppHeader from '$lib/component/AppHeader.svelte';
    import BookingCalender from '$lib/component/BookingCalender.svelte';
    import TimezoneSync from '$lib/component/TimezoneSync.svelte';
    import TutorInfo from '$lib/component/TutorInfo.svelte';
    import { dayInTimeZone, formatShortDay, formatSlot, formatTime, formatWeekday } from '$lib/dateTime.js';
    import { sessionLabel } from '$lib/sessionTypes.js';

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

    // The choice lives in the address (/book?tutor=...), so the back button works.
    const chosen = $derived(tutors.find((tutor) => tutor.id === page.url.searchParams.get('tutor')));

    /** @param {string} iso */
    const shortWhen = (iso) => {
        const day = dayInTimeZone(iso, data.timezone);
        return `${formatWeekday(day)}, ${formatShortDay(day)}, ${formatTime(iso, data.timezone)}`;
    };
</script>

<svelte:head>
    <title>Book a session</title>
</svelte:head>

<TimezoneSync userId={data.userId} timezone={data.timezone} />

<AppHeader displayName={data.displayName} subtitle="Ready to learn something new?" />

<main class="mx-auto max-w-6xl px-4 pb-12 -mt-14 flex flex-col gap-5">
    {#if form?.message}
        <!-- "Book it" can be far down the page on a phone, so bring each new message into view. -->
        {#key form}
            <p {@attach (el) => el.scrollIntoView({ block: 'center' })} class="notice {form.success ? 'notice-success' : 'bg-white text-brick'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
        {/key}
    {/if}
    {#if data.message}
        <p class="notice bg-white text-brick" role="alert">{data.message}</p>
    {/if}

    <div class="grid gap-5 lg:grid-cols-[2fr_1fr] items-start">
        <section class="card">
            {#if chosen}
                <a href="/book" class="btn btn-outline mb-5">
                    <ChevronLeft size={20} aria-hidden="true" />
                    All tutors
                </a>
                <div class="rounded-3xl bg-mist p-5 mb-6 text-center">
                    <h2 class="text-3xl wrap-anywhere">{chosen.name}</h2>
                    <TutorInfo tutor={chosen} />
                </div>
                {@render pickDay(chosen.slots, chosen)}
            {:else if tutors.length > 0}
                <h2 class="text-2xl">Choose your tutor</h2>
                <p class="mt-1 mb-5 text-muted">Then pick a time that suits you.</p>
                <ul class="grid gap-3 sm:grid-cols-2">
                    {#each tutors as tutor (tutor.id)}
                        <li class="flex flex-col rounded-3xl bg-mist p-5 text-center">
                            <h3 class="text-xl wrap-anywhere">{tutor.name}</h3>
                            <TutorInfo {tutor} />
                            <div class="mt-auto pt-4">
                                {#if tutor.slots.length > 0}
                                    <p class="mb-3 text-muted">Next open time: <span class="block font-bold text-ink">{shortWhen(tutor.slots[0].start_time)}</span></p>
                                    <a href="/book?tutor={tutor.id}" class="btn bg-grape text-white hover:bg-grape-dark w-full" aria-label="See times with {tutor.name}">See times</a>
                                {:else}
                                    <p class="text-muted">No open times right now. Check back soon!</p>
                                {/if}
                            </div>
                        </li>
                    {/each}
                </ul>
            {:else}
                <!-- The tutors could not be loaded. Showing every open slot keeps booking possible. -->
                {@render pickDay(data.slots)}
            {/if}
        </section>

        <section class="card">
            <h2 class="text-2xl mb-4">Your sessions</h2>
            {#if data.bookings.length === 0}
                <p class="text-muted">Nothing booked yet. Pick a day to get started.</p>
            {:else}
                <ul class="flex flex-col gap-3">
                    {#each data.bookings as booking (booking.id)}
                        {@const when = formatSlot(booking.availability_slots.start_time, booking.availability_slots.end_time, data.timezone)}
                        {@const tutorName = data.tutors.find((tutor) => tutor.id === booking.tutor_id)?.display_name}
                        <li class="rounded-3xl bg-mist p-4">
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
