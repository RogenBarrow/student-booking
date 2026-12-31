<script>
    import { today as todayIn } from '@internationalized/date';
    import { APP_NAME } from '$lib/appName.js';
    import AddTimesDialog from '$lib/component/AddTimesDialog.svelte';
    import AppHeader from '$lib/component/AppHeader.svelte';
    import ScheduleItemDialog from '$lib/component/ScheduleItemDialog.svelte';
    import StudentDetails from '$lib/component/StudentDetails.svelte';
    import TimezoneSync from '$lib/component/TimezoneSync.svelte';
    import WeekSchedule from '$lib/component/WeekSchedule.svelte';
    import { daysBetween, formatDay, formatTime } from '$lib/dateTime.js';
    import { buildSchedule } from '$lib/schedule.js';

    const { data, form } = $props();

    const today = $derived(todayIn(data.timezone).toString());
    const items = $derived(buildSchedule(data.slots, data.booking, data.timezone));
    const nextSession = $derived(items.find((item) => item.student));

    let week = $state(0);

    /** The day to add times on, or null while that dialog is closed. @type {string | null} */
    let addingDay = $state(null);
    /** @type {import('$lib/schedule.js').ScheduleItem | null} */
    let openItem = $state(null);

    /** @param {string} day */
    const relativeDay = (day) => ['Today', 'Tomorrow'][daysBetween(today, day)] ?? formatDay(day);

    /** @param {string} day */
    const showAdded = (day) => {
        addingDay = null;
        week = Math.floor(daysBetween(today, day) / 7);
    };
</script>

<svelte:head>
    <title>Your schedule · {APP_NAME}</title>
</svelte:head>

<TimezoneSync userId={data.userId} timezone={data.timezone} />

<AppHeader displayName={data.displayName} subtitle="Here's your teaching schedule." tutorNav isAdmin={data.isAdmin} />

<main class="mx-auto max-w-6xl px-4 pb-12 -mt-14 flex flex-col gap-5">
    <!-- Always on the page, so screen readers notice when a message appears in it. -->
    <div role="status" class={form?.success ? '' : '-mb-5'}>
        {#if form?.success}<p class="notice notice-success">{form.success}</p>{/if}
    </div>
    {#if data.message}
        <p class="notice bg-white text-brick" role="alert">{data.message}</p>
    {/if}

    {#if nextSession?.student}
        <section class="card grid gap-5 md:grid-cols-2 md:items-center">
            <div class="min-w-0">
                <p class="font-bold text-grape">Up next</p>
                <h2 class="mt-1 text-3xl wrap-break-word">{nextSession.name}</h2>
                <p class="mt-1 text-lg font-bold">{relativeDay(nextSession.day)}</p>
                <p class="font-bold">{formatTime(nextSession.start, data.timezone)} – {formatTime(nextSession.end, data.timezone)}</p>
                <button type="button" class="btn btn-outline mt-4" onclick={() => (openItem = nextSession)}>Manage session</button>
            </div>
            <StudentDetails student={nextSession.student} sessionType={nextSession.sessionType} />
        </section>
    {:else if !data.message}
        <section class="card">
            <h2 class="text-2xl">No sessions booked yet</h2>
            <p class="mt-1 text-muted">
                {items.length === 0 ? 'Add the times you can teach, so students can book you.' : 'Students can book any of your yellow times.'}
            </p>
        </section>
    {/if}

    <WeekSchedule {items} {today} timezone={data.timezone} bind:week onpick={(item) => (openItem = item)} onadd={(day) => (addingDay = day)} />
</main>

{#if addingDay}
    <AddTimesDialog day={addingDay} {today} timezone={data.timezone} onclose={() => (addingDay = null)} onadded={showAdded} />
{/if}
{#if openItem}
    <ScheduleItemDialog item={openItem} timezone={data.timezone} onclose={() => (openItem = null)} />
{/if}
