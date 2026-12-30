<script>
    import { Calendar } from 'bits-ui';
    import { today } from '@internationalized/date';
    import { untrack } from 'svelte';
    import { enhance } from '$app/forms';
    import { dayInTimeZone, formatTime } from '$lib/dateTime.js';

    /** @type {{ slots: { id: string, start_time: string, end_time: string }[], timezone: string }} */
    const { slots, timezone } = $props();

    /** @type {import('@internationalized/date').DateValue | undefined} */
    let selectedDate = $state(untrack(() => today(timezone)));

    // $derived, so the dots update after a slot is booked. Days are compared in
    // the same timezone the times are shown in, or late slots land on the wrong day.
    const slotDates = $derived(new Set(slots.map((slot) => dayInTimeZone(slot.start_time, timezone))));

    const selectedSlots = $derived(
        slots.filter((slot) => dayInTimeZone(slot.start_time, timezone) === selectedDate?.toString())
    );

    /** @param {import('@internationalized/date').DateValue} date */
    const isDateUnavailable = (date) => !slotDates.has(date.toString());
</script>

<div class="flex gap-8 flex-col lg:flex-row">

    <!-- Calendar -->
    <div class="flex-1">
        <Calendar.Root type="single" bind:value={selectedDate} {isDateUnavailable}>
            {#snippet children({ months, weekdays })}
                <Calendar.Header class="flex items-center justify-between mb-4">
                    <Calendar.PrevButton class="px-2 py-1 rounded hover:bg-white/40 text-slate-700 text-lg">‹</Calendar.PrevButton>
                    <Calendar.Heading class="font-semibold text-slate-800" />
                    <Calendar.NextButton class="px-2 py-1 rounded hover:bg-white/40 text-slate-700 text-lg">›</Calendar.NextButton>
                </Calendar.Header>
                {#each months as month}
                    <Calendar.Grid class="w-full">
                        <Calendar.GridHead>
                            <Calendar.GridRow class="flex">
                                {#each weekdays as day}
                                    <Calendar.HeadCell class="flex-1 text-center text-xs text-slate-500 pb-2">
                                        {day.slice(0, 2)}
                                    </Calendar.HeadCell>
                                {/each}
                            </Calendar.GridRow>
                        </Calendar.GridHead>
                        <Calendar.GridBody>
                            {#each month.weeks as weekDates}
                                <Calendar.GridRow class="flex">
                                    {#each weekDates as date}
                                    <Calendar.Cell {date} month={month.value} class="flex-1 p-1">
                                        <div class="flex flex-col items-center gap-0.5">
                                            <Calendar.Day class="w-8 h-8 rounded-full flex items-center justify-center text-sm
                                                data-[selected]:bg-blue-500 data-[selected]:text-white
                                                data-[unavailable]:text-slate-300 data-[unavailable]:pointer-events-none
                                                hover:bg-blue-100 cursor-pointer transition-colors" />
                                            {#if !isDateUnavailable(date)}
                                                <span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                                            {:else}
                                                <span class="w-1.5 h-1.5"></span>
                                            {/if}
                                        </div>
                                    </Calendar.Cell>                                    
                                    {/each}
                                </Calendar.GridRow>
                            {/each}
                        </Calendar.GridBody>
                    </Calendar.Grid>
                {/each}
            {/snippet}
        </Calendar.Root>
    </div>

    <!-- Slots for selected day -->
    <div class="flex-1">
        {#if selectedSlots.length === 0}
            <p class="text-slate-500 text-center mt-10">No slots available for this day.</p>
        {:else}
            {#each selectedSlots as slot}
                <article class="bg-white/50 rounded-xl p-4 flex justify-between items-center mb-3">
                    <p class="text-slate-700 font-medium">
                        {formatTime(slot.start_time, timezone)} — {formatTime(slot.end_time, timezone)}
                    </p>
                    <form method="POST" action="?/book" use:enhance>
                        <button type="submit" name="slot_id" value={slot.id} class="px-4 py-2 rounded-md bg-blue-500 text-white">Book</button>
                    </form>
                </article>
            {/each}
        {/if}
    </div>

</div>
