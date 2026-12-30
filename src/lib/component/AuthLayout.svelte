<script>
    // The shared frame for login and signup: big heading and photos on one side,
    // the form on the other. On phones the form slides up over the photo area.

    /** @type {{ heading: string, photos: import('svelte').Snippet, children: import('svelte').Snippet }} */
    const { heading, photos, children } = $props();
</script>

<main class="min-h-dvh flex flex-col bg-grape lg:grid lg:grid-cols-[1.1fr_1fr]">
    <section class="flex items-center justify-between gap-4 px-6 pt-8 pb-14 text-white overflow-hidden
        lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-start lg:justify-center lg:gap-10 lg:px-14 lg:py-10">
        <h1 class="text-4xl sm:text-5xl lg:text-7xl leading-[0.95]">{heading}</h1>
        {@render photos()}
    </section>

    <section class="flex-1 -mt-8 bg-white rounded-t-[2.5rem] px-6 py-9 flex justify-center
        lg:mt-0 lg:items-center lg:rounded-t-none lg:rounded-l-[3rem] lg:px-12">
        <div class="w-full max-w-md">
            {@render children()}
        </div>
    </section>
</main>
