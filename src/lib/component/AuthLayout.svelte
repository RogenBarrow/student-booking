<script>
    import { APP_NAME } from '$lib/appName.js';
    import logo from '$lib/assets/logo/logo-on-purple.svg';
    import friendsPhoto from '$lib/assets/photos/friends.webp';

    // The shared frame for the signed-out pages: big heading and photos on one side,
    // the form on the other. On phones the form slides up over the photo area.
    // The photos are sized by screen height too (vh), so the logo still fits on a short laptop.

    /** @type {{ heading: string, photos?: import('svelte').Snippet, children: import('svelte').Snippet }} */
    const { heading, photos, children } = $props();
</script>

<main class="min-h-dvh flex flex-col bg-grape lg:grid lg:grid-cols-[1.1fr_1fr]">
    <section class="px-6 pt-6 pb-14 text-white overflow-hidden
        lg:sticky lg:top-0 lg:h-dvh lg:flex lg:flex-col lg:justify-center lg:gap-10 lg:px-14 lg:py-10">
        <img src={logo} alt={APP_NAME} width="775" height="128" class="mb-6 w-44 h-auto lg:mb-0 lg:w-64" />
        <div class="flex items-center justify-between gap-4 lg:flex-col lg:items-start lg:gap-10">
            <h1 class="text-4xl sm:text-5xl lg:text-7xl leading-[0.95]">{heading}</h1>
            {#if photos}
                {@render photos()}
            {:else}
                <!-- Decorative, so alt is empty and screen readers skip it. -->
                <img src={friendsPhoto} alt="" width="1100" height="825"
                  class="motion-safe:animate-pop shrink-0 w-36 h-28 sm:w-52 sm:h-36 lg:w-full lg:max-w-[min(36rem,60vh)] lg:h-auto lg:aspect-[4/3] object-cover rounded-3xl lg:rounded-[3rem] border-4 lg:border-8 border-sun" />
            {/if}
        </div>
    </section>

    <section class="flex-1 -mt-8 bg-white rounded-t-[2.5rem] px-6 py-9 flex justify-center
        lg:mt-0 lg:items-center lg:rounded-t-none lg:rounded-l-[3rem] lg:px-12">
        <div class="w-full max-w-md">
            {@render children()}
        </div>
    </section>
</main>
