<script>
    import { untrack } from 'svelte';
    import { enhance } from '$app/forms';
    import { APP_NAME } from '$lib/appName.js';
    import AppHeader from '$lib/component/AppHeader.svelte';
    import PhotoUpload from '$lib/component/PhotoUpload.svelte';
    import { SESSION_TYPES } from '$lib/sessionTypes.js';
    import { MAX_SUBJECTS, SUBJECTS } from '$lib/subjects.js';

    const { data, form } = $props();

    // Kept here, so saving a photo doesn't undo what the tutor is still typing.
    let name = $state(untrack(() => data.displayName ?? ''));
    let bio = $state(untrack(() => data.bio));
    let sessionTypes = $state(untrack(() => data.sessionTypes));
    let videoLink = $state(untrack(() => data.videoLink));
    let address = $state(untrack(() => data.address));
    let otherSubjects = $state('');
    let saving = $state(false);

    // Subjects the tutor typed in earlier get their own box next to the standard ones.
    const options = $derived([...SUBJECTS, ...data.subjects.filter((subject) => !SUBJECTS.includes(subject))]);
</script>

<svelte:head>
    <title>Your profile · {APP_NAME}</title>
</svelte:head>

<AppHeader displayName={data.displayName} subtitle="This is how students get to know you." tutorNav isAdmin={data.isAdmin} />

<main class="mx-auto max-w-6xl px-4 pb-12 -mt-14">
    <section class="card max-w-3xl">
        <h2 class="text-2xl mb-5">Your profile</h2>

        {#if data.message}
            <!-- No form here: it would be empty, and saving it would erase the real profile. -->
            <p class="notice notice-error" role="alert">{data.message}</p>
        {:else}
            <PhotoUpload name={data.displayName ?? 'Tutor'} url={data.photoUrl} message={form?.photoMessage} success={form?.photoSuccess} />

            <form
                method="POST"
                action="?/saveProfile"
                class="mt-8 flex flex-col gap-6"
                use:enhance={() => {
                    saving = true;
                    return async ({ result, update }) => {
                        await update({ reset: false });
                        if (result.type === 'success') otherSubjects = '';
                        saving = false;
                    };
                }}
            >
                <div>
                    <label class="label" for="display_name">Name students see</label>
                    <input class="field" type="text" id="display_name" name="display_name" autocomplete="name"
                        maxlength={data.maxNameLength} bind:value={name} required>
                </div>

                <fieldset>
                    <legend class="label">Subjects you teach <span class="font-semibold text-muted">(up to {MAX_SUBJECTS})</span></legend>
                    <div class="flex flex-wrap gap-2">
                        {#each options as subject (subject)}
                            <label class="flex min-h-11 items-center gap-2 rounded-2xl border-2 border-grape/30 bg-mist px-4 font-bold cursor-pointer
                                hover:border-grape/60 has-checked:border-sun-dark has-checked:bg-sun has-focus-visible:outline-3 has-focus-visible:outline-grape">
                                <input class="size-4 accent-ink" type="checkbox" name="subjects" value={subject} checked={data.subjects.includes(subject)}>
                                {subject}
                            </label>
                        {/each}
                    </div>
                    <label class="label mt-4" for="other_subjects">Something else? <span class="font-semibold text-muted">(separate with commas)</span></label>
                    <input class="field" type="text" id="other_subjects" name="other_subjects" bind:value={otherSubjects}>
                </fieldset>

                <fieldset>
                    <legend class="label">How do you teach? <span class="font-semibold text-muted">(choose one or both)</span></legend>
                    <div class="flex flex-wrap gap-2">
                        {#each SESSION_TYPES as type}
                            <label class="choice">
                                <input class="size-5 accent-grape" type="checkbox" name="session_types" value={type.value} bind:group={sessionTypes}>
                                {type.label}
                            </label>
                        {/each}
                    </div>
                    <p class="mt-1.5 text-sm text-muted">Students choose one of these when they book you. Sessions already booked don't change.</p>
                </fieldset>

                {#if sessionTypes.includes('online')}
                    <div>
                        <label class="label" for="video_link">Your video link <span class="font-semibold text-muted">(optional)</span></label>
                        <input class="field" type="text" inputmode="url" id="video_link" name="video_link" autocomplete="off" autocapitalize="none" spellcheck="false"
                            placeholder="https://meet.google.com/abc-defg-hij" aria-describedby="video-hint" bind:value={videoLink}>
                        <p id="video-hint" class="mt-1.5 text-sm text-muted">The same link is used for all your online sessions. Only students who booked you online can see it.</p>
                    </div>
                {/if}
                {#if sessionTypes.includes('on_location')}
                    <div>
                        <label class="label" for="meeting_address">Where you meet students <span class="font-semibold text-muted">(optional)</span></label>
                        <textarea class="field py-3" id="meeting_address" name="meeting_address" rows="3" maxlength={data.maxAddressLength}
                            aria-describedby="address-hint" bind:value={address}></textarea>
                        <p id="address-hint" class="mt-1.5 text-sm text-muted">Only students who booked you in person can see it. A public place, like a library, works well.</p>
                    </div>
                {/if}

                <div>
                    <label class="label" for="bio">About you <span class="font-semibold text-muted">(optional)</span></label>
                    <textarea class="field py-3" id="bio" name="bio" rows="5" maxlength={data.maxBioLength} aria-describedby="bio-hint" bind:value={bio}></textarea>
                    <p id="bio-hint" class="mt-1.5 text-sm text-muted">How do you teach? What do you enjoy? Up to {data.maxBioLength} characters.</p>
                </div>

                <p class="text-muted wrap-break-word">You sign in as {data.email}. Students can't see your email.</p>

                {#if form?.message}
                    <p class="notice {form.success ? 'notice-success' : 'notice-error'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
                {/if}

                <button class="btn btn-primary self-start" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
            </form>
        {/if}
    </section>
</main>
