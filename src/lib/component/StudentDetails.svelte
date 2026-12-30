<script>
    /** @type {{ student: { age: number | null, phone: string | null, preferred_session: string | null, notes: string | null } }} */
    const { student } = $props();

    /** @type {Record<string, string>} */
    const SESSION_LABELS = { online: 'Online', on_location: 'On location' };
</script>

<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
    <dt class="text-muted">Session</dt>
    <dd>{SESSION_LABELS[student.preferred_session ?? ''] ?? 'Not given'}</dd>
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
