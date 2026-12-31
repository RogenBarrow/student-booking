<script>
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import { LogOut } from 'lucide-svelte';
    import { APP_NAME } from '$lib/appName.js';
    import logo from '$lib/assets/logo/logo-on-purple.svg';
    import { supabase } from '$lib/supabaseClient';

    /** @type {{ displayName: string | null, subtitle: string, tutorNav?: boolean, isAdmin?: boolean }} */
    const { displayName, subtitle, tutorNav = false, isAdmin = false } = $props();

    const TUTOR_LINKS = [
        { href: '/tutor', label: 'Schedule' },
        { href: '/tutor/profile', label: 'Profile' }
    ];

    // Students have one page, so they only need links when they are an admin as well.
    const links = $derived([
        ...(tutorNav ? TUTOR_LINKS : isAdmin ? [{ href: '/book', label: 'Book' }] : []),
        ...(isAdmin ? [{ href: '/admin', label: 'New tutors' }] : [])
    ]);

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

<header class="bg-grape text-white pt-6 pb-24">
    <div class="mx-auto max-w-6xl px-4">
        <div class="mb-6 flex items-center justify-between gap-4">
            <a href={tutorNav ? '/tutor' : '/book'} class="flex min-h-11 min-w-0 items-center rounded-xl focus-visible:outline-white">
                <img src={logo} alt={APP_NAME} width="775" height="128" class="w-44 h-auto sm:w-56" />
            </a>
            <button onclick={signOut} class="btn shrink-0 bg-white/15 text-white hover:bg-white/25 focus-visible:outline-white">
                <LogOut size={18} aria-hidden="true" />
                Sign out
            </button>
        </div>
        <h1 class="text-4xl sm:text-5xl wrap-break-word">Hey {greetingName}!</h1>
        <p class="mt-2 text-lg font-semibold text-white/90">{subtitle}</p>
        {#if links.length > 0}
            <nav class="mt-4 flex flex-wrap gap-2" aria-label="Pages">
                {#each links as link}
                    {@const current = page.url.pathname === link.href}
                    <a href={link.href} aria-current={current ? 'page' : undefined}
                        class="btn focus-visible:outline-white {current ? 'bg-sun text-ink' : 'bg-white/15 text-white hover:bg-white/25'}">{link.label}</a>
                {/each}
            </nav>
        {/if}
    </div>
</header>
