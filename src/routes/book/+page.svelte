<script>
    import { enhance } from '$app/forms';
    import AppHeader from '$lib/component/AppHeader.svelte';
    import BookingCalender from '$lib/component/BookingCalender.svelte';
    import TimezoneSync from '$lib/component/TimezoneSync.svelte';
    import { formatSlot } from '$lib/dateTime.js';

    const { data, form } = $props();
</script>

<svelte:head>
    <title>Book a session</title>
</svelte:head>

<TimezoneSync userId={data.userId} timezone={data.timezone} />

<AppHeader displayName={data.displayName} subtitle="Ready to learn something new?" />

<main class="mx-auto max-w-6xl px-4 pb-12 -mt-14 flex flex-col gap-5">
    {#if form?.message}
        <p class="notice {form.success ? 'notice-success' : 'bg-white text-brick'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
    {/if}
    {#if data.message}
        <p class="notice bg-white text-brick" role="alert">{data.message}</p>
    {/if}

    <div class="grid gap-5 lg:grid-cols-[2fr_1fr] items-start">
        <section class="card">
            <h2 class="text-2xl">Pick a day</h2>
            <p class="mt-1 mb-5 text-muted">Yellow days have open slots. Times are shown in {data.timezone}.</p>

            {#if data.slots.length === 0}
                <p class="rounded-3xl bg-mist px-5 py-10 text-center font-bold">No open slots right now. Check back soon!</p>
            {:else}
                <BookingCalender slots={data.slots} tutors={data.tutors} timezone={data.timezone} />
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
