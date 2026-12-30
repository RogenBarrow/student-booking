<script>
    import { enhance } from '$app/forms';
    import TutorPhoto from '$lib/component/TutorPhoto.svelte';
    import { toSquareJpeg } from '$lib/photo.js';

    /** @type {{ name: string, url: string | null, message?: string, success?: boolean }} */
    const { name, url, message = '', success = false } = $props();

    let saving = $state(false);
    // A file the browser can't open never reaches the server, so its message lives here.
    let unreadable = $state(false);

    /** @type {import('@sveltejs/kit').SubmitFunction} */
    const save = async ({ formData, formElement, cancel }) => {
        saving = true;
        unreadable = false;
        try {
            formData.set('photo', await toSquareJpeg(/** @type {File} */ (formData.get('photo'))), 'photo.jpg');
        } catch {
            unreadable = true;
            saving = false;
            cancel();
            return;
        } finally {
            // Browsers ignore choosing the same file twice, so clear it to allow another try.
            formElement.reset();
        }
        return async ({ update }) => {
            await update();
            saving = false;
        };
    };

    /** @type {import('@sveltejs/kit').SubmitFunction} */
    const remove = () => {
        saving = true;
        unreadable = false;
        return async ({ update }) => {
            await update();
            saving = false;
        };
    };
</script>

<div class="flex flex-wrap items-center gap-5">
    <TutorPhoto {name} {url} />
    <div class="flex-1 min-w-56">
        <h3 class="text-xl">Your photo</h3>
        <p class="mt-1 text-muted">Students see it when they choose a tutor. It's cut to a square and saved right away.</p>
        <div class="mt-3 flex flex-wrap gap-3">
            <form method="POST" action="?/savePhoto" enctype="multipart/form-data" use:enhance={save}>
                <label class="btn btn-outline hover:border-grape has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-grape {saving ? 'opacity-50 pointer-events-none' : ''}">
                    {saving ? 'Saving…' : url ? 'Change photo' : 'Add a photo'}
                    <input class="sr-only" type="file" name="photo" accept="image/jpeg,image/png,image/webp" disabled={saving}
                        onchange={(event) => { if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit(); }}>
                </label>
            </form>
            {#if url}
                <form method="POST" action="?/removePhoto" use:enhance={remove}>
                    <button class="btn btn-danger" type="submit" disabled={saving}>Remove photo</button>
                </form>
            {/if}
        </div>
    </div>
    {#if unreadable}
        <p class="notice notice-error w-full" role="alert">We couldn't open that file. Please choose a JPG, PNG or WebP photo.</p>
    {:else if message}
        <p class="notice w-full {success ? 'notice-success' : 'notice-error'}" role={success ? 'status' : 'alert'}>{message}</p>
    {/if}
</div>
