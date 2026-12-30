<script>
    import { goto } from '$app/navigation';
    import { LogOut } from 'lucide-svelte';
    import { supabase } from '$lib/supabaseClient';

    /** @type {{ displayName: string | null, subtitle: string }} */
    const { displayName, subtitle } = $props();

    // Without a real name the profile falls back to the email address, and
    // "Hey sam@example.com!" is not much of a greeting.
    const firstName = $derived(displayName && !displayName.includes('@') ? displayName.split(' ')[0] : 'there');

    const signOut = async () => {
        await supabase.auth.signOut();
        goto('/');
    };
</script>

<header class="bg-grape text-white pt-8 pb-24">
    <div class="mx-auto max-w-6xl px-4 flex items-start justify-between gap-4">
        <div class="min-w-0">
            <h1 class="text-4xl sm:text-5xl wrap-break-word">Hey {firstName}!</h1>
            <p class="mt-2 text-lg font-semibold text-white/90">{subtitle}</p>
        </div>
        <button onclick={signOut} class="btn shrink-0 bg-white/15 text-white hover:bg-white/25 focus-visible:outline-white">
            <LogOut size={18} aria-hidden="true" />
            Sign out
        </button>
    </div>
</header>
