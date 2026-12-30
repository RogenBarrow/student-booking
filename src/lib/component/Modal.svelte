<script>
    import { X } from 'lucide-svelte';

    // Built on the browser's own <dialog>. It keeps keyboard focus inside, closes on
    // Escape and gives focus back afterwards. Show it with {#if}, hide it in `onclose`.

    /** @type {{ title: string, onclose: () => void, children: import('svelte').Snippet }} */
    const { title, onclose, children } = $props();

    const titleId = $props.id();

    /** @type {HTMLDialogElement} */
    let dialog;

    $effect(() => {
        dialog.showModal();
        return () => dialog.close();
    });
</script>

<!-- The dialog has no padding, so a click on the dialog itself is a click outside the box. -->
<dialog
    bind:this={dialog}
    {onclose}
    onclick={(event) => { if (event.target === dialog) dialog.close(); }}
    aria-labelledby={titleId}
    class="m-auto w-[calc(100%-2rem)] max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[2rem] bg-white text-ink backdrop:bg-ink/60"
>
    <div class="p-5 sm:p-7">
        <div class="flex items-start justify-between gap-3 mb-4">
            <h2 id={titleId} class="text-2xl pt-1.5 min-w-0 wrap-break-word">{title}</h2>
            <button type="button" class="btn bg-mist px-0 w-11 shrink-0 hover:bg-grape hover:text-white" aria-label="Close" onclick={() => dialog.close()}>
                <X size={20} aria-hidden="true" />
            </button>
        </div>
        {@render children()}
    </div>
</dialog>
