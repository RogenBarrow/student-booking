<script>
    import { untrack } from 'svelte';
    import { Calendar } from 'bits-ui';
    import { parseDate, today } from '@internationalized/date';
    import { enhance } from '$app/forms';
    import { ChevronLeft, ChevronRight } from 'lucide-svelte';
    import { dayInTimeZone, formatDay, formatTime } from '$lib/dateTime.js';
    import { quickFade } from '$lib/fade.js';
    import { describeSessionTypes, SESSION_TYPES } from '$lib/sessionTypes.js';

    /**
     * @type {{
     *   slots: { id: string, start_time: string, end_time: string }[],
     *   timezone: string,
     *   tutorName?: string,
     *   sessionTypes?: string[],
     *   preferredSession?: string | null
     * }}
     */
    const {
        slots,
        timezone,
        tutorName = 'your tutor',
        sessionTypes = SESSION_TYPES.map((type) => type.value),
        preferredSession = null
    } = $props();

    // Starts at the student's own preference. Without one they have to choose.
    let sessionType = $state(untrack(() => preferredSession));

    // Open on the first day that has a slot, until the student picks one.
    const firstOpenDay = $derived(slots.length ? parseDate(dayInTimeZone(slots[0].start_time, timezone)) : today(timezone));

    /** @type {import('@internationalized/date').DateValue | undefined} */
    let pickedDate = $state();
    const selectedDate = $derived(pickedDate ?? firstOpenDay);

    // $derived, so the days update after a slot is booked. Days are compared in
    // the same timezone the times are shown in, or late slots land on the wrong day.
    const slotDates = $derived(new Set(slots.map((slot) => dayInTimeZone(slot.start_time, timezone))));

    const selectedSlots = $derived(
        slots.filter((slot) => dayInTimeZone(slot.start_time, timezone) === selectedDate.toString())
    );

    /** @param {import('@internationalized/date').DateValue} date */
    const isDateUnavailable = (date) => !slotDates.has(date.toString());
</script>

<div class="grid gap-6 md:grid-cols-[1.3fr_1fr]">

    <!-- Calendar -->
    <Calendar.Root
        type="single"
        weekdayFormat="short"
        bind:value={() => selectedDate, (date) => (pickedDate = date)}
        {isDateUnavailable}
    >
        {#snippet children({ months, weekdays })}
            <Calendar.Header class="flex items-center justify-between mb-3">
                <Calendar.PrevButton class="btn bg-mist px-0 w-11 hover:bg-grape hover:text-white">
                    <ChevronLeft size={20} aria-hidden="true" />
                </Calendar.PrevButton>
                <Calendar.Heading class="font-display text-xl font-extrabold" />
                <Calendar.NextButton class="btn bg-mist px-0 w-11 hover:bg-grape hover:text-white">
                    <ChevronRight size={20} aria-hidden="true" />
                </Calendar.NextButton>
            </Calendar.Header>
            {#each months as month}
                <Calendar.Grid class="w-full">
                    <Calendar.GridHead>
                        <Calendar.GridRow class="flex">
                            {#each weekdays as day}
                                <Calendar.HeadCell class="flex-1 text-center text-xs font-bold text-muted pb-2">{day}</Calendar.HeadCell>
                            {/each}
                        </Calendar.GridRow>
                    </Calendar.GridHead>
                    <Calendar.GridBody>
                        {#each month.weeks as weekDates}
                            <Calendar.GridRow class="flex">
                                {#each weekDates as date}
                                    <Calendar.Cell {date} month={month.value} class="flex-1 p-0.5">
                                        <Calendar.Day class="mx-auto w-full max-w-12 aspect-square rounded-2xl flex items-center justify-center font-bold transition-colors
                                            {isDateUnavailable(date) ? 'text-muted/60 pointer-events-none' : 'bg-sun text-ink cursor-pointer hover:bg-sun-dark'}
                                            data-[outside-month]:invisible
                                            data-[selected]:bg-grape data-[selected]:text-white" />
                                    </Calendar.Cell>
                                {/each}
                            </Calendar.GridRow>
                        {/each}
                    </Calendar.GridBody>
                </Calendar.Grid>
            {/each}
        {/snippet}
    </Calendar.Root>

    <!-- How to meet, and the slots for the selected day. One form, so "Book it" sends both. -->
    <form method="POST" action="?/book" use:enhance={() => ({ update }) => update({ reset: false })}>
        {#if sessionTypes.length > 1}
            <fieldset class="mb-6">
                <legend class="font-display text-xl font-extrabold tracking-tight mb-3">Online or in person?</legend>
                <div class="grid grid-cols-2 gap-3">
                    {#each SESSION_TYPES as option}
                        <label class="choice">
                            <input class="size-5 accent-grape" type="radio" name="session_type" value={option.value} bind:group={sessionType} required>
                            {option.label}
                        </label>
                    {/each}
                </div>
            </fieldset>
        {:else}
            <input type="hidden" name="session_type" value={sessionTypes[0]}>
            <p class="mb-6 font-bold">{describeSessionTypes(sessionTypes)}</p>
        {/if}

        <div class="fade-stack" aria-live="polite">
            {#key selectedDate.toString()}
                <div transition:quickFade>
                    <h3 class="text-xl mb-3">{formatDay(selectedDate.toString())}</h3>
                    {#if selectedSlots.length === 0}
                        <p in:quickFade class="text-muted">Nothing open this day. Try a yellow one.</p>
                    {:else}
                        <ul class="flex flex-col gap-3">
                            {#each selectedSlots as slot (slot.id)}
                                {@const start = formatTime(slot.start_time, timezone)}
                                <li transition:quickFade class="rounded-3xl bg-mist p-4 flex items-center justify-between gap-3">
                                    <p>
                                        <span class="block font-display text-2xl font-extrabold">{start}</span>
                                        <span class="text-muted">until {formatTime(slot.end_time, timezone)}</span>
                                    </p>
                                    <button type="submit" name="slot_id" value={slot.id} class="btn btn-primary" aria-label="Book {start} with {tutorName}">Book it</button>
                                </li>
                            {/each}
                        </ul>
                    {/if}
                </div>
            {/key}
        </div>
    </form>

</div>
