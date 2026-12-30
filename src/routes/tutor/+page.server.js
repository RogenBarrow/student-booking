import { requireRole } from '$lib/server/auth';
import { toBookingErrorHelper } from '$lib/server/errorHelper';
import { sendCancellationEmail } from '$lib/server/mail.js';
import { isUUID } from '$lib/server/uuidValidator.js';
import { formatSlot, localInputToUtcIso, safeTimeZone } from '$lib/dateTime.js';
import { fail } from '@sveltejs/kit';

const SLOT_DURATIONS = [30, 60, 90, 120];



export const load = async ( {locals }) => {
   
    const { profile } = await requireRole({ locals, role: 'tutor' });
    const viewer = { userId: profile.id, timezone: profile.timezone, displayName: profile.display_name };
    const nowIso = new Date().toISOString();

    const { data: slots, error } = await locals.supabase
    .from('availability_slots')
    .select('id, tutor_id, start_time, end_time, status')
    .eq('tutor_id', profile.id)
    .eq('status', 'open')
    .gte('end_time', nowIso)
    .order('start_time', { ascending: true });

    if (error) {
        return { ...viewer, slots: [], booking: [], message: toBookingErrorHelper(error.message, 'Could not load your slots. Please refresh the page.') };
    }

    const { data: booking, error: bookingError } = await locals.supabase
    .from('bookings')
    .select('id, slot_id, status, profiles!bookings_student_id_fkey(display_name, email, age, phone, preferred_session, notes), availability_slots!inner(start_time, end_time)')
    .eq('tutor_id', profile.id)
    .neq('status', 'cancelled')
    .gte('availability_slots.end_time', nowIso)
    .order('availability_slots(start_time)', { ascending: true });

    if (bookingError) {
        return { ...viewer, slots: slots ?? [], booking: [], message: toBookingErrorHelper(bookingError.message, 'Could not load your bookings. Please refresh the page.') };
    }    

   return { ...viewer, slots: slots ?? [], booking: booking ?? [], message: '' };

};

export const actions = {

    createSlot: async ({ request, locals}) => {

        const { profile } = await requireRole({ locals, role: 'tutor' });

        const form = await request.formData();
        const startTime = String(form.get('start_time') ?? '');
        const duration = Number(form.get('duration') ?? 0);

        if (!startTime || !duration) {
         return fail(400, { message: 'Start time and duration are required.' })
        }

        if (!SLOT_DURATIONS.includes(duration)) {
            return fail(400, { message: 'Please choose one of the listed durations.' });
        }

        // The input is the tutor's local time; the database stores UTC.
        const startIso = localInputToUtcIso(startTime, profile.timezone);
        if (!startIso) {
            return fail(400, { message: 'Please enter a valid start time.' });
        }

        const start = new Date(startIso);
        if (start <= new Date()) {
            return fail(400, { message: 'The start time must be in the future.' });
        }
        const endIso = new Date(start.getTime() + duration * 60 * 1000).toISOString();

        const { error } = await locals.supabase
            .from('availability_slots')
            .insert({ tutor_id: profile.id, start_time: startIso, end_time: endIso, status: 'open'})
            
            if (error) {
                return fail(400, { message: toBookingErrorHelper(error.message, 'Could not create the slot. Please try again.')})
            }

            return { success: true };
        },

        deleteSlot: async ({ request, locals }) => {
            await requireRole({ locals, role: 'tutor' });
            const form = await request.formData();

            const slotID = String(form.get('slot_id'))
            const isUUIDValidated = isUUID(slotID)

            if (!isUUIDValidated) {
                return fail(400, { message: 'Invalid slot id.'});
            }

            // delete_slot checks that the slot belongs to this tutor and isn't booked.
            const { error } = await locals.supabase.rpc('delete_slot', { p_slot_id: slotID });

            if (error) {
                return fail(400, { message: toBookingErrorHelper(error.message, 'Could not delete the slot. Please try again.')})
            }

            return { success: true };

        },

        cancelBooking: async ({ request, locals }) => {

            const { profile } = await requireRole({ locals, role: 'tutor'});
            const form = await request.formData();

            const bookingID = String(form.get('booking_id'));
            const isUUIDValidated = isUUID(bookingID);

            if (!isUUIDValidated) {
                return fail(400, { message: 'Invalid booking id.'});
            }

            const { data: booking, error } = await locals.supabase
            .from('bookings')
            .select('id, profiles!bookings_student_id_fkey(email, display_name, timezone), availability_slots(start_time, end_time)')
            .eq('id', bookingID)
            .eq('tutor_id', profile.id)
            .single()

            if (error) {
                return fail(400, { message: 'Booking not found.' })
            }

            const { error: rpcError } = await locals.supabase.rpc('cancel_booking', { p_booking_id: bookingID });
                if (rpcError) {
                    return fail(400, { message: toBookingErrorHelper(rpcError.message, 'Could not cancel the booking. Please try again.') });
            }

            const { start_time, end_time } = booking.availability_slots;
            // The student reads this email, so use their timezone and not the tutor's.
            const when = formatSlot(start_time, end_time, safeTimeZone(booking.profiles.timezone));

            await sendCancellationEmail({
                to: booking.profiles.email,
                subject: 'Your booking has been cancelled',
                text: `Your booking for ${when} has been cancelled.`
            });

            return { success: true };
        }
};
