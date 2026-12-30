<script>
    import { untrack } from 'svelte';
    import { enhance } from '$app/forms';
    import Modal from '$lib/component/Modal.svelte';
    import { formatDay, formatTime, localInputToUtcIso } from '$lib/dateTime.js';
    import { buildSlots, MAX_SLOTS_IN_A_ROW, SLOT_DURATIONS } from '$lib/slots.js';

    /**
     * @type {{
     *   day: string,
     *   today: string,
     *   timezone: string,
     *   onclose: () => void,
     *   onadded: (day: string) => void
     * }}
     */
    const { day, today, timezone, onclose, onadded } = $props();

    // `day` is only the starting value; after that the tutor can change it.
    let date = $state(untrack(() => day));
    let time = $state('15:00');
    let duration = $state(60);
    let count = $state(1);

    let saving = $state(false);
    let error = $state('');

    const preview = $derived.by(() => {
        const startIso = localInputToUtcIso(`${date}T${time}`, timezone);
        return startIso ? buildSlots(startIso, duration, count) : [];
    });

    /** @type {import('@sveltejs/kit').SubmitFunction} */
    const save = () => {
        saving = true;
        return async ({ result, update }) => {
            await update({ reset: false });
            saving = false;
            if (result.type === 'failure') error = result.data?.message;
            if (result.type === 'success') onadded(date);
        };
    };
</script>

<Modal title="Add open times" {onclose}>
    <form class="flex flex-col gap-4" method="POST" action="?/createSlots" use:enhance={save} oninput={() => (error = '')}>
        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label class="label" for="date">Date</label>
                <input class="field" id="date" type="date" name="date" min={today} bind:value={date} required>
            </div>
            <div>
                <label class="label" for="time">First session starts at</label>
                <input class="field" id="time" type="time" name="time" bind:value={time} required>
            </div>
            <div>
                <label class="label" for="duration">Session length</label>
                <select class="field" id="duration" name="duration" bind:value={duration}>
                    {#each SLOT_DURATIONS as option}
                        <option value={option.minutes}>{option.label}</option>
                    {/each}
                </select>
            </div>
            <div>
                <label class="label" for="count">How many in a row?</label>
                <select class="field" id="count" name="count" bind:value={count}>
                    {#each { length: MAX_SLOTS_IN_A_ROW }, i}
                        <option value={i + 1}>{i + 1}</option>
                    {/each}
                </select>
            </div>
        </div>

        {#if preview.length > 0}
            <div class="rounded-3xl bg-mist p-4">
                <p class="font-bold">Students can book these on {formatDay(date)}:</p>
                <ul class="mt-2 flex flex-wrap gap-2">
                    {#each preview as slot (slot.start_time)}
                        <li class="rounded-xl bg-sun px-2.5 py-1 text-sm font-bold">{formatTime(slot.start_time, timezone)}</li>
                    {/each}
                </ul>
                <p class="mt-2 text-sm text-muted">Done at {formatTime(preview[preview.length - 1].end_time, timezone)}. Times are in {timezone}.</p>
            </div>
        {/if}

        {#if error}
            <p class="notice notice-error" role="alert">{error}</p>
        {/if}

        <button class="btn btn-primary" type="submit" disabled={saving}>
            {count === 1 ? 'Add slot' : `Add ${count} slots`}
        </button>
    </form>
</Modal>
