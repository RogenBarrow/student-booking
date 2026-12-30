<script>
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import { LogOut } from 'lucide-svelte';
    import { supabase } from '$lib/supabaseClient';

    /** @type {{ displayName: string | null, subtitle: string, tutorNav?: boolean }} */
    const { displayName, subtitle, tutorNav = false } = $props();

    const TUTOR_LINKS = [
        { href: '/tutor', label: 'Schedule' },
        { href: '/tutor/profile', label: 'Profile' }
    ];

    // Without a real name the profile falls back to the email address, and
    // "Hey sam@example.com!" is not much of a greeting.
    const greetingName = $derived.by(() => {
        if (!displayName || displayName.includes('@')) return 'there';
        const [first] = displayName.split(' ');
        // "Ms. Rivera" should be greeted in full, not as "Ms."
        return /^(mr|mrs|ms|miss|mx|dr|prof)\.?$/i.test(first) ? displayName : first;
    });

    const signOut = async () => {
        await supabase.auth.signOut();
        goto('/');
    };
</script>

<header class="bg-grape text-white pt-8 pb-24">
    <div class="mx-auto max-w-6xl px-4 flex items-start justify-between gap-4">
        <div class="min-w-0">
            <h1 class="text-4xl sm:text-5xl wrap-break-word">Hey {greetingName}!</h1>
            <p class="mt-2 text-lg font-semibold text-white/90">{subtitle}</p>
            {#if tutorNav}
                <nav class="mt-4 flex gap-2" aria-label="Tutor pages">
                    {#each TUTOR_LINKS as link}
                        {@const current = page.url.pathname === link.href}
                        <a href={link.href} aria-current={current ? 'page' : undefined}
                            class="btn focus-visible:outline-white {current ? 'bg-sun text-ink' : 'bg-white/15 text-white hover:bg-white/25'}">{link.label}</a>
                    {/each}
                </nav>
            {/if}
        </div>
        <button onclick={signOut} class="btn shrink-0 bg-white/15 text-white hover:bg-white/25 focus-visible:outline-white">
            <LogOut size={18} aria-hidden="true" />
            Sign out
        </button>
    </div>
</header>
