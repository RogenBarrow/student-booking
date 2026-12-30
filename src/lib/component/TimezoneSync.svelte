<script>
    import { onMount } from 'svelte';
    import { invalidateAll } from '$app/navigation';
    import { supabase } from '$lib/supabaseClient';

    // Keeps the saved timezone equal to the one this device is in. The server
    // needs it saved to format emails, and Google signups start out as UTC.

    /** @type {{ userId: string, timezone: string }} */
    const { userId, timezone } = $props();

    onMount(async () => {
        const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (!deviceTimezone || deviceTimezone === timezone) return;

        const { error } = await supabase
            .from('profiles')
            .update({ timezone: deviceTimezone })
            .eq('id', userId);

        if (error) {
            console.error('Could not save timezone:', error.message);
            return;
        }
        await invalidateAll();
    });
</script>
