<script>
    import { enhance } from '$app/forms';
    import AppHeader from '$lib/component/AppHeader.svelte';
    import TimezoneSync from '$lib/component/TimezoneSync.svelte';
    import { formatSlot } from '$lib/dateTime.js';

    const { data, form } = $props();

    /** @type {Record<string, string>} */
    const SESSION_LABELS = { online: 'Online', on_location: 'On location' };
</script>

<svelte:head>
    <title>Your schedule</title>
</svelte:head>

<TimezoneSync userId={data.userId} timezone={data.timezone} />

<AppHeader displayName={data.displayName} subtitle="Here's your teaching schedule." tutorNav />

<main class="mx-auto max-w-6xl px-4 pb-12 -mt-14 flex flex-col gap-5">
    {#if form?.message}
        <p class="notice bg-white text-brick" role="alert">{form.message}</p>
    {/if}
    {#if data.message}
        <p class="notice bg-white text-brick" role="alert">{data.message}</p>
    {/if}

    <div class="grid gap-5 lg:grid-cols-2 items-start">
        <div class="flex flex-col gap-5">
            <section class="card">
                <h2 class="text-2xl mb-4">Add a slot</h2>
                <form class="flex flex-col gap-4" method="POST" action="?/createSlot" use:enhance>
                    <div>
                        <label class="label" for="start_time">Start time <span class="font-semibold text-muted">({data.timezone})</span></label>
                        <input class="field" id="start_time" type="datetime-local" name="start_time" required>
                    </div>
                    <div>
                        <label class="label" for="duration">Duration</label>
                        <select class="field" id="duration" name="duration">
                            <option value="30">30 minutes</option>
                            <option value="60">1 hour</option>
                            <option value="90">1.5 hours</option>
                            <option value="120">2 hours</option>
                        </select>
                    </div>
                    <button class="btn btn-primary self-start" type="submit">Add slot</button>
                </form>
            </section>

            <section class="card">
                <h2 class="text-2xl mb-4">Open slots</h2>
                {#if data.slots.length === 0}
                    <p class="text-muted">No open slots. Add one above so students can book you.</p>
                {:else}
                    <ul class="flex flex-col gap-3">
                        {#each data.slots as slot (slot.id)}
                            {@const when = formatSlot(slot.start_time, slot.end_time, data.timezone)}
                            <li class="rounded-3xl bg-mist p-4 flex items-center justify-between gap-3">
                                <p class="font-bold">{when}</p>
                                <form method="POST" action="?/deleteSlot" use:enhance>
                                    <input type="hidden" name="slot_id" value={slot.id}>
                                    <button class="btn btn-danger" type="submit" aria-label="Delete slot on {when}">Delete</button>
                                </form>
                            </li>
                        {/each}
                    </ul>
                {/if}
            </section>
        </div>

        <section class="card">
            <h2 class="text-2xl mb-4">Upcoming sessions</h2>
            {#if data.booking.length === 0}
                <p class="text-muted">No sessions booked yet.</p>
            {:else}
                <ul class="flex flex-col gap-3">
                    {#each data.booking as booking (booking.id)}
                        {@const student = booking.profiles}
                        {@const name = student.display_name ?? 'Unknown student'}
                        <li class="rounded-3xl bg-mist p-5">
                            <h3 class="text-xl wrap-break-word">{name}</h3>
                            <p class="mt-1 font-bold">{formatSlot(booking.availability_slots.start_time, booking.availability_slots.end_time, data.timezone)}</p>
                            <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                                <dt class="text-muted">Age</dt>
                                <dd>{student.age ?? 'Not given'}</dd>
                                <dt class="text-muted">Phone</dt>
                                <dd>
                                    {#if student.phone}
                                        <a class="font-bold text-grape underline underline-offset-4" href="tel:{student.phone}">{student.phone}</a>
                                    {:else}
                                        Not given
                                    {/if}
                                </dd>
                                <dt class="text-muted">Session</dt>
                                <dd>{SESSION_LABELS[student.preferred_session ?? ''] ?? 'Not given'}</dd>
                                <dt class="text-muted">Notes</dt>
                                <dd class="wrap-break-word min-w-0">{student.notes ?? 'None'}</dd>
                            </dl>
                            <form method="POST" action="?/cancelBooking" use:enhance class="mt-4">
                                <input type="hidden" name="booking_id" value={booking.id}>
                                <button class="btn btn-danger" type="submit" aria-label="Cancel session with {name}">Cancel session</button>
                            </form>
                        </li>
                    {/each}
                </ul>
            {/if}
        </section>
    </div>
</main>
