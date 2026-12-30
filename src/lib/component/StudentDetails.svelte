<script>
    import { sessionLabel } from '$lib/sessionTypes.js';

    /** @type {{ student: import('$lib/schedule.js').Student, sessionType: string | null }} */
    const { student, sessionType } = $props();
</script>

<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
    <dt class="text-muted">Session</dt>
    <dd>{sessionLabel(sessionType) ?? 'Not given'}</dd>
    <dt class="text-muted">Phone</dt>
    <dd>
        {#if student.phone}
            <a class="font-bold text-grape underline underline-offset-4" href="tel:{student.phone}">{student.phone}</a>
        {:else}
            Not given
        {/if}
    </dd>
    <dt class="text-muted">Age</dt>
    <dd>{student.age ?? 'Not given'}</dd>
    <dt class="text-muted">Notes</dt>
    <dd class="wrap-break-word min-w-0">{student.notes || 'None'}</dd>
</dl>
