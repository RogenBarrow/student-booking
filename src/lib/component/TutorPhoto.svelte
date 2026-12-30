<script>
    /** @type {{ name: string, url: string | null }} */
    const { name, url } = $props();
</script>

{#if url}
    <img src={url} alt="Photo of {name}" width="640" height="640" class="size-36 rounded-3xl object-cover bg-sun">
{:else}
    <div class="size-36 rounded-3xl bg-sun flex items-center justify-center font-display text-6xl font-extrabold" aria-hidden="true">
        {name.charAt(0).toUpperCase()}
    </div>
{/if}
