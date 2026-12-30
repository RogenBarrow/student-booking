<script>
    import TutorPhoto from '$lib/component/TutorPhoto.svelte';
    import { describeSessionTypes } from '$lib/sessionTypes.js';

    /** @type {{ tutor: { name: string, photoUrl: string | null, session_types: string[], subjects: string[], bio: string | null } }} */
    const { tutor } = $props();
</script>

<div class="mt-3 flex justify-center">
    <TutorPhoto name={tutor.name} url={tutor.photoUrl} />
</div>

<p class="mt-3 font-bold">{describeSessionTypes(tutor.session_types)}</p>
{#if tutor.subjects.length > 0}
    <ul class="mt-3 flex flex-wrap justify-center gap-1.5" aria-label="Subjects">
        {#each tutor.subjects as subject}
            <li class="rounded-xl bg-white px-2.5 py-1 text-sm font-bold wrap-anywhere">{subject}</li>
        {/each}
    </ul>
{/if}
{#if tutor.bio}
    <p class="mt-3 whitespace-pre-line wrap-anywhere">{tutor.bio}</p>
{/if}
