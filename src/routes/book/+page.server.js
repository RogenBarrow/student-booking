import { bookingFallback } from "$lib/bookingFallBack.js";
import { toBookingErrorHelper } from "$lib/server/errorHelper.js";
import { requireRole } from "$lib/server/auth.js";
import { fail } from "@sveltejs/kit";
import { isUUID } from "$lib/server/uuidValidator.js";
import { sendConfirmationEmail } from "$lib/server/mail.js";
import { formatSlot } from "$lib/dateTime.js";


export const load = async ( {locals, url }) => {
    // session management
  const { profile } = await requireRole({ locals, role: 'student'});
   

   //read the url parameters
   const start = url.searchParams.get('start');
   const end = url.searchParams.get('end');

   const { startIso, endIso } = bookingFallback({ start, end });

   const viewer = { userId: profile.id, timezone: profile.timezone, displayName: profile.display_name };

   let slotsQuery = locals.supabase
    .from('availability_slots')
    .select('id, tutor_id, start_time, end_time, status')
    .eq('status', 'open')
    .gte('start_time', startIso)
    .order('start_time', { ascending: true });

   if (endIso) slotsQuery = slotsQuery.lte('end_time', endIso);

   const { data: slots, error } = await slotsQuery;

    if (error) {
        return { ...viewer, slots: [], bookings: [], tutors: [], message: toBookingErrorHelper(error.message, 'Could not load available slots. Please refresh the page.') };
    }    

    const { data: bookings, error: bookingError } = await locals.supabase
    .from('bookings')
    // !inner drops bookings whose slot doesn't match the end_time filter below
    .select('id, status, tutor_id, availability_slots!inner(start_time, end_time)')
    .eq('student_id', profile.id)
    .neq('status', 'cancelled')
    .gte('availability_slots.end_time', new Date().toISOString())
    .order('availability_slots(start_time)', { ascending: true });

    if (bookingError) {
        return { ...viewer, slots: slots ?? [], bookings: [], tutors: [], message: toBookingErrorHelper(bookingError.message, 'Could not load your bookings. Please refresh the page.') };
    }    

    // Names and subjects are a nice extra: if they fail to load, booking still works.
    const { data: tutors, error: tutorsError } = await locals.supabase.rpc('get_tutors');
    if (tutorsError) console.error('Could not load tutors:', tutorsError.message);

    return { ...viewer, slots: slots ?? [], bookings: bookings ?? [], tutors: tutors ?? [], message: '' };


};

export const actions = {

    book: async ({ request, locals }) => {
        const { profile } = await requireRole({ locals, role: 'student' });
        
        const form = await request.formData();
        const slotId = String(form.get('slot_id') ?? '');
        const isUUIDValidated = isUUID(slotId)

        if (!isUUIDValidated) {
            return fail(400, { message: 'Invalid slot id.'});
        }

        const { data: slot, error: slotError } = await locals.supabase
        .from('availability_slots')
        .select('start_time, end_time')
        .eq('id', slotId).single()

        if (slotError || !slot) {
            return fail(400, { message: 'This slot is no longer available.' });
        }

        const { error } = await locals.supabase.rpc('book_slot', {
            p_slot_id: slotId
        });

        if (error) {
            return fail(400, { message: toBookingErrorHelper(error.message)});
        }

        await sendConfirmationEmail({
            to: profile.email,
            when: formatSlot(slot.start_time, slot.end_time, profile.timezone)
        });

        return { success: true, message: 'Booking confirmed' };

    },

    cancelBooking: async ({ request, locals }) => {
        const { profile } = await requireRole({ locals, role: 'student' });
        const form = await request.formData();
        const bookingId = String(form.get('booking_id') ?? '');
    
        if (!isUUID(bookingId)) {
            return fail(400, { message: 'Invalid booking id.' });
        }
    
       
        const { data: booking, error: fetchError } = await locals.supabase
            .from('bookings')
            .select('id')
            .eq('id', bookingId)
            .eq('student_id', profile.id)
            .single();
    
        if (fetchError || !booking) {
            return fail(403, { message: 'Booking not found.' });
        }
    
        const { error } = await locals.supabase.rpc('cancel_booking', { p_booking_id: bookingId });
    
        if (error) {
            return fail(400, { message: toBookingErrorHelper(error.message, 'Could not cancel the booking. Please try again.') });
        }
    
        return { success: true, message: 'Booking cancelled.' };
    }
    

};
