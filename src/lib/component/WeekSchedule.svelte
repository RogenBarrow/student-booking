<script>
    import { parseDate } from '@internationalized/date';
    import { ChevronLeft, ChevronRight, Plus } from 'lucide-svelte';
    import { daysBetween, formatDay, formatShortDay, formatTime, formatWeekday } from '$lib/dateTime.js';
    import { sessionLabel } from '$lib/sessionTypes.js';

    // Seven days at a time, starting today, so no space is lost on days that are over.
    // Side by side on a wide screen, stacked on a phone.

    /**
     * @type {{
     *   items: import('$lib/schedule.js').ScheduleItem[],
     *   today: string,
     *   timezone: string,
     *   week: number,
     *   onpick: (item: import('$lib/schedule.js').ScheduleItem) => void,
     *   onadd: (day: string) => void
     * }}
     */
    let { items, today, timezone, week = $bindable(), onpick, onadd } = $props();

    const days = $derived(
        Array.from({ length: 7 }, (_, i) => parseDate(today).add({ days: week * 7 + i }).toString())
    );
    const shown = $derived(items.filter((item) => days.includes(item.day)));
    const bookedCount = $derived(shown.filter((item) => item.student).length);
    const nextAfter = $derived(items.find((item) => item.day > days[6]));
</script>

<section class="card">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div class="flex items-center gap-2">
            <button type="button" class="btn bg-mist px-0 w-11 enabled:hover:bg-grape enabled:hover:text-white" aria-label="Previous 7 days" disabled={week === 0} onclick={() => week--}>
                <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" class="btn bg-mist px-0 w-11 hover:bg-grape hover:text-white" aria-label="Next 7 days" onclick={() => week++}>
                <ChevronRight size={20} aria-hidden="true" />
            </button>
            <h2 class="text-2xl ml-2" aria-live="polite">{formatShortDay(days[0])} – {formatShortDay(days[6])}</h2>
        </div>
        <div class="flex flex-wrap gap-3 max-sm:w-full">
            {#if week > 0}
                <button type="button" class="btn btn-outline max-sm:flex-1" onclick={() => (week = 0)}>Today</button>
            {/if}
            <button type="button" class="btn btn-primary max-sm:flex-1" onclick={() => onadd(days[0])}>
                <Plus size={20} aria-hidden="true" />
                Add times
            </button>
        </div>
    </div>

    <p class="mt-3 text-muted">{bookedCount} booked, {shown.length - bookedCount} open. Times are shown in {timezone}.</p>

    <ul class="mt-4 grid gap-2 lg:grid-cols-7">
        {#each days as day (day)}
            {@const isToday = day === today}
            <li class="flex items-start gap-2 rounded-3xl bg-mist p-3 border-2 lg:flex-col lg:items-stretch lg:min-h-64 {isToday ? 'border-grape' : 'border-transparent'}">
                <h3 class="w-16 shrink-0 pt-1 lg:w-auto lg:pt-0 lg:px-1 leading-tight" aria-label={formatDay(day)}>
                    <span class="block text-sm {isToday ? 'text-grape' : 'text-muted'}">{isToday ? 'Today' : formatWeekday(day)}</span>
                    <span class="block text-lg whitespace-nowrap">{formatShortDay(day)}</span>
                </h3>
                <ul class="flex min-w-0 flex-1 flex-col gap-2">
                    {#each items.filter((item) => item.day === day) as item (item.id)}
                        <li>
                            <button type="button" onclick={() => onpick(item)}
                                class="w-full min-h-11 rounded-2xl px-2.5 py-2 text-left cursor-pointer transition-colors
                                    {item.student ? 'bg-grape text-white hover:bg-grape-dark' : 'bg-sun text-ink hover:bg-sun-dark'}">
                                <span class="font-extrabold wrap-anywhere line-clamp-2 lg:max-xl:text-sm">{item.name}</span>
                                <span class="block text-sm font-bold">{formatTime(item.start, timezone)} <span class="lg:hidden">– {formatTime(item.end, timezone)}</span></span>
                                {#if item.sessionType}<span class="block text-sm font-bold">{sessionLabel(item.sessionType)}</span>{/if}
                            </button>
                        </li>
                    {/each}
                </ul>
                <button type="button" class="btn shrink-0 bg-white px-0 w-11 lg:w-full hover:bg-grape hover:text-white" aria-label="Add times on {formatDay(day)}" onclick={() => onadd(day)}>
                    <Plus size={20} aria-hidden="true" />
                </button>
            </li>
        {/each}
    </ul>

    {#if nextAfter}
        <button type="button" class="btn btn-outline mt-4 max-sm:w-full" onclick={() => (week = Math.floor(daysBetween(today, nextAfter.day) / 7))}>
            Later: {formatWeekday(nextAfter.day)}, {formatShortDay(nextAfter.day)}
            <ChevronRight size={20} aria-hidden="true" />
        </button>
    {/if}
</section>
