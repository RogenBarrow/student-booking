<script>
    import { enhance } from "$app/forms";
    import { supabase } from '$lib/supabaseClient';
    import { goto } from '$app/navigation';
    import { LogOut } from 'lucide-svelte';
    import TimezoneSync from '$lib/component/TimezoneSync.svelte';
    import { formatSlot } from '$lib/dateTime.js';
    
    const { data, form } = $props();
    
    const signOut = async () => {
    await supabase.auth.signOut();
    goto('/');
};


</script>

<TimezoneSync userId={data.userId} timezone={data.timezone} />

<main class="min-h-screen flex flex-col items-center pt-16 bg-gradient-to-br from-white via-blue-100 to-blue-400 px-5 p-8">
   <div class="w-[min(1100px,90vw)] flex flex-col gap-6 rounded-3xl bg-white/30 backdrop-blur-xl border border-white/40 shadow-[0_30px_80px_rgba(30,64,175,0.25)] p-8">
   
    <div class="flex justify-between items-center">
        <h1 class="text-2xl font-bold text-slate-800" >Admin Dashboard</h1>
        <button 
    onclick={signOut} 
    class="p-2 rounded-md bg-white/60 text-red-700 hover:bg-white/80 border border-white/40"
    title="Sign out"
>
    <LogOut size={18} />
</button>
    </div>   

    {#if data.message}
        <p class="bg-red-100 text-red-700 border border-red-300 rounded-lg px-4 py-3">{data.message}</p>
    {/if}

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="flex flex-col gap-6">
    <section class="bg-white/50 rounded-xl p-4 flex flex-col">
    <h2 class="text-lg font-semibold text-slate-800 mb-3">Create Booking</h2>
    <form class="flex flex-col gap-3 max-w-sm" method="POST" action="?/createSlot" use:enhance>
            <label class="text-sm font-medium text-slate-700" for="start_time">Start time ({data.timezone})</label>
                <input class="px-3 py-2 rounded-md bg-white/70 text-slate-800 border border-blue-200" id="start_time" type="datetime-local" name="start_time" required>
                <label class="text-sm font-medium text-slate-700" for="duration">Duration</label>
                <select class="px-3 py-2 rounded-md bg-white/70 text-slate-800 border border-blue-200" id="duration" name="duration">
                    <option value="30">30 minutes</option>
                    <option value="60">1 hour</option>
                    <option value="90">1.5 hours</option>
                    <option value="120">2 hours</option>
                </select>                
                <button class="px-4 py-2 rounded-md bg-blue-500 text-white self-start" type="submit">Create Booking</button>
                {#if form?.message}
                <p class="text-sm text-red-500">{form.message}</p>
                {/if}
            </form>
        </section>


    <section class="bg-white/50 rounded-xl p-4 flex flex-col">
        <h2 class="text-lg font-semibold text-slate-800 mb-3">Available Booking</h2>
        {#each data.slots as slot }
            <article class="bg-white/70 rounded-lg p-3 flex justify-between items-center mb-2">
                <p class="text-slate-700 font-medium">
                    {formatSlot(slot.start_time, slot.end_time, data.timezone)}
                </p>                
            <form method="POST" action="?/deleteSlot" use:enhance>
            <input type="hidden" name="slot_id" value={slot.id}>
            <button class="px-4 py-2 rounded-md bg-red-400 text-white" type="submit">Delete</button>
            </form>
            </article>
            {/each}
        </section>
    </div>
    <section class="bg-white/50 rounded-xl p-4 flex flex-col">
        <h2 class="text-lg font-semibold text-slate-800 mb-3">Upcoming Bookings</h2>
        {#each data.booking as booking }
        <article class="bg-white/70 rounded-lg p-3 flex-col gap-2 sm:flex-row items-center mb-2">
        <p class="text-slate-700 font-medium">{booking.profiles.display_name ?? 'Unknown student'}</p>
        <p class="text-slate-700 font-medium">Age: {booking.profiles.age ?? 'Unknown age'}</p>
        <p class="text-slate-700 font-medium">Phone: {booking.profiles.phone ?? 'Unknown phone'}</p>
        <p class="text-slate-700 font-medium">Preferred Session: {booking.profiles.preferred_session ?? 'Unknown preferred session'}</p>
        <p class="text-slate-700 font-medium">Notes: {booking.profiles.notes ?? 'Unknown notes'}</p>
        <p class="text-slate-500 text-sm">{formatSlot(booking.availability_slots.start_time, booking.availability_slots.end_time, data.timezone)}</p>
    <form method="POST" action="?/cancelBooking" use:enhance>
        <input type="hidden" name="booking_id" value={booking.id}>
        <button class="px-4 py-2 rounded-md bg-red-400 text-white" type="submit">Cancel booking</button>
    </form>
        </article>
        {/each}
    </section>
</div>

   
    </div>
</main>
