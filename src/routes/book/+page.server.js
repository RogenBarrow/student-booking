import { bookingFallback } from "$lib/bookingFallBack.js";
import { toBookingErrorHelper } from "$lib/server/errorHelper.js";
import { requireRole } from "$lib/server/auth.js";
import { fail } from "@sveltejs/kit";
import { isUUID } from "$lib/server/uuidValidator.js";
import { sendConfirmationEmail } from "$lib/server/mail.js";
import { formatSlot } from "$lib/dateTime.js";
import { photoUrl } from "$lib/server/photos.js";
import { sessionLabel } from "$lib/sessionTypes.js";


export const load = async ( {locals, url }) => {
    // session management
  const { profile } = await requireRole({ locals, role: 'student'});
   

   //read the url parameters
   const start = url.searchParams.get('start');
   const end = url.searchParams.get('end');

   const { startIso, endIso } = bookingFallback({ start, end });

   const viewer = { userId: profile.id, timezone: profile.timezone, displayName: profile.display_name, isAdmin: profile.isAdmin };

   let slotsQuery = locals.supabase
    .from('availability_slots')
    .select('id, tutor_id, start_time, end_time, status')
    .eq('status', 'open')
    .gte('start_time', startIso)
    .order('start_time', { ascending: true });

   if (endIso) slotsQuery = slotsQuery.lte('end_time', endIso);

    // None of these need each other's answer, so ask them all at once. One after the
    // other, every trip to the database would add to the time the page takes to open.
    const [
        { data: slots, error },
        { data: tutorRows, error: tutorsError },
        { data: preference },
        { data: bookings, error: bookingError },
        { data: places, error: placesError }
    ] = await Promise.all([
        slotsQuery,
        locals.supabase.rpc('get_tutors'),
        locals.supabase
            .from('profiles')
            .select('preferred_session')
            .eq('id', profile.id)
            .single(),
        locals.supabase
            .from('bookings')
            // !inner drops bookings whose slot doesn't match the end_time filter below
            .select('id, status, tutor_id, session_type, availability_slots!inner(start_time, end_time)')
            .eq('student_id', profile.id)
            .neq('status', 'cancelled')
            .gte('availability_slots.end_time', new Date().toISOString())
            .order('availability_slots(start_time)', { ascending: true }),
        locals.supabase.rpc('get_meeting_places')
    ]);

    if (error) {
        return { ...viewer, preferredSession: null, slots: [], bookings: [], tutors: [], message: toBookingErrorHelper(error.message, 'Could not load available slots. Please refresh the page.') };
    }

    // If the tutors fail to load, the page shows all open slots and booking still works.
    if (tutorsError) console.error('Could not load tutors:', tutorsError.message);
    const tutors = (tutorRows ?? []).map(({ photo_path, ...tutor }) => ({ ...tutor, photoUrl: photoUrl(locals.supabase, photo_path) }));

    // The answer from signup is a good first choice. Google signups never gave one.
    const choices = { slots: slots ?? [], tutors, preferredSession: preference?.preferred_session ?? null };

    if (bookingError) {
        return { ...viewer, ...choices, bookings: [], message: toBookingErrorHelper(bookingError.message, 'Could not load your bookings. Please refresh the page.') };
    }

    if (placesError) console.error('Could not load meeting places:', placesError.message);

    return {
        ...viewer,
        ...choices,
        // meetingPlace: the link or address, null if the tutor has none, undefined if loading failed
        bookings: (bookings ?? []).map((booking) => ({
            ...booking,
            meetingPlace: places?.find((place) => place.booking_id === booking.id)?.place
        })),
        message: ''
    };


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

        const sessionType = String(form.get('session_type') ?? '');
        if (!sessionLabel(sessionType)) {
            return fail(400, { message: 'Please choose online or in person.' });
        }

        const { data: slot, error: slotError } = await locals.supabase
        .from('availability_slots')
        .select('start_time, end_time')
        .eq('id', slotId).single()

        if (slotError || !slot) {
            return fail(400, { message: 'This slot is no longer available.' });
        }

        const { data: booking, error } = await locals.supabase.rpc('book_slot', {
            p_slot_id: slotId,
            p_session_type: sessionType // book_slot checks that this tutor offers it
        });

        if (error) {
            return fail(400, { message: toBookingErrorHelper(error.message)});
        }

        // Without the place the email is still useful, so a failure here is only logged.
        const { data: places, error: placesError } = await locals.supabase.rpc('get_meeting_places');
        if (placesError) console.error('Could not load meeting place for email:', placesError.message);

        await sendConfirmationEmail({
            to: profile.email,
            when: formatSlot(slot.start_time, slot.end_time, profile.timezone),
            sessionType,
            place: places?.find((place) => place.booking_id === booking.id)?.place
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
