<script>
    import { enhance } from '$app/forms';
    import { APP_NAME } from '$lib/appName.js';
    import AppHeader from '$lib/component/AppHeader.svelte';

    const { data, form } = $props();
</script>

<svelte:head>
    <title>New tutors · {APP_NAME}</title>
</svelte:head>

<AppHeader displayName={data.displayName} subtitle="These people would like to teach." tutorNav={data.isTutor} isAdmin />

<main class="mx-auto max-w-6xl px-4 pb-12 -mt-14 flex flex-col gap-5">
    {#if form?.message}
        <p class="notice {form.success ? 'notice-success' : 'bg-white text-brick'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
    {/if}
    {#if data.message}
        <p class="notice bg-white text-brick" role="alert">{data.message}</p>
    {/if}

    <section class="card">
        <h2 class="text-2xl">Waiting for you</h2>
        {#if data.waiting.length === 0}
            <p class="mt-3 text-muted">Nobody is waiting right now.</p>
        {:else}
            <p class="mt-1 text-muted">Students can see a tutor as soon as you approve them. Call or email first if you don't know someone.</p>
            {@render people(data.waiting)}
        {/if}
    </section>

    {#if data.declined.length > 0}
        <section class="card">
            <h2 class="text-2xl">Declined</h2>
            {@render people(data.declined)}
        </section>
    {/if}
</main>

{#snippet people(/** @type {typeof data.waiting} */ requests)}
    <ul class="mt-4 grid gap-3 md:grid-cols-2">
        {#each requests as person (person.id)}
            {@const name = person.display_name ?? person.email}
            <li class="flex flex-col rounded-3xl bg-mist p-5">
                <h3 class="text-xl wrap-anywhere">{name}</h3>
                <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                    <dt class="text-muted">Email</dt>
                    <dd class="wrap-anywhere"><a class="font-bold text-grape underline underline-offset-4" href="mailto:{person.email}">{person.email}</a></dd>
                    {#if person.phone}
                        <dt class="text-muted">Phone</dt>
                        <dd class="wrap-anywhere"><a class="font-bold text-grape underline underline-offset-4" href="tel:{person.phone}">{person.phone}</a></dd>
                    {/if}
                    {#if person.age}
                        <dt class="text-muted">Age</dt>
                        <dd>{person.age}</dd>
                    {/if}
                </dl>
                {#if person.notes}
                    <p class="mt-3 whitespace-pre-line wrap-anywhere">{person.notes}</p>
                {/if}
                <form method="POST" action="?/review" use:enhance class="mt-auto flex flex-wrap gap-3 pt-4">
                    <input type="hidden" name="user_id" value={person.id}>
                    <button class="btn btn-primary" name="decision" value="approve" aria-label="Approve {name}">Approve</button>
                    {#if person.tutor_request === 'pending'}
                        <button class="btn btn-danger" name="decision" value="decline" aria-label="Decline {name}">Decline</button>
                    {/if}
                </form>
            </li>
        {/each}
    </ul>
{/snippet}
