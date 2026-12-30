<script>
    import { enhance } from '$app/forms';
    import Modal from '$lib/component/Modal.svelte';
    import StudentDetails from '$lib/component/StudentDetails.svelte';
    import { formatDay, formatTime } from '$lib/dateTime.js';

    // Details of one open slot or booked session, with the way to remove it.

    /** @type {{ item: import('$lib/schedule.js').ScheduleItem, timezone: string, onclose: () => void }} */
    const { item, timezone, onclose } = $props();

    let confirming = $state(false);
    let saving = $state(false);
    let error = $state('');

    /** @type {import('@sveltejs/kit').SubmitFunction} */
    const save = () => {
        saving = true;
        return async ({ result, update }) => {
            await update();
            saving = false;
            if (result.type === 'failure') error = result.data?.message;
            if (result.type === 'success') onclose();
        };
    };
</script>

<Modal title={item.student ? item.name : 'Open slot'} {onclose}>
    <p class="text-lg font-bold">{formatDay(item.day)}</p>
    <p class="font-bold">{formatTime(item.start, timezone)} – {formatTime(item.end, timezone)}</p>

    {#if error}
        <p class="notice notice-error mt-4" role="alert">{error}</p>
    {/if}

    {#if !item.student}
        <p class="mt-3 text-muted">Nobody has booked this yet. If you delete it, students can't book it any more.</p>
        <form method="POST" action="?/deleteSlot" use:enhance={save} class="mt-5">
            <input type="hidden" name="slot_id" value={item.id}>
            <button class="btn btn-danger" type="submit" disabled={saving}>Delete slot</button>
        </form>
    {:else if !confirming}
        <div class="mt-4">
            <StudentDetails student={item.student} sessionType={item.sessionType} />
        </div>
        <button class="btn btn-danger mt-5" type="button" onclick={() => (confirming = true)}>Cancel session</button>
    {:else}
        <p class="mt-4">Cancel this session? We'll email {item.name}, and the time opens up again for other students.</p>
        <form method="POST" action="?/cancelBooking" use:enhance={save} class="mt-5 flex flex-wrap gap-3">
            <input type="hidden" name="booking_id" value={item.id}>
            <button class="btn btn-danger" type="submit" disabled={saving}>Yes, cancel it</button>
            <button class="btn btn-outline" type="button" disabled={saving} onclick={() => (confirming = false)}>Keep session</button>
        </form>
    {/if}
</Modal>
