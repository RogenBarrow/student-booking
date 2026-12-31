import { requireRole } from '$lib/server/auth';
import { toBookingErrorHelper } from '$lib/server/errorHelper';
import { sendCancellationEmail } from '$lib/server/mail.js';
import { isUUID } from '$lib/server/uuidValidator.js';
import { dayInTimeZone, formatDay, formatSlot, localInputToUtcIso, safeTimeZone } from '$lib/dateTime.js';
import { buildSlots, MAX_SLOTS_IN_A_ROW, SLOT_DURATIONS } from '$lib/slots.js';
import { fail } from '@sveltejs/kit';

export const load = async ( {locals }) => {
   
    const { profile } = await requireRole({ locals, role: 'tutor' });
    const viewer = { userId: profile.id, timezone: profile.timezone, displayName: profile.display_name, isAdmin: profile.isAdmin };
    const nowIso = new Date().toISOString();

    // Both at once, so the page only waits for the slowest of the two.
    const [{ data: slots, error }, { data: booking, error: bookingError }] = await Promise.all([
        locals.supabase
            .from('availability_slots')
            .select('id, tutor_id, start_time, end_time, status')
            .eq('tutor_id', profile.id)
            .eq('status', 'open')
            .gte('end_time', nowIso)
            .order('start_time', { ascending: true }),
        locals.supabase
            .from('bookings')
            .select('id, slot_id, status, session_type, profiles!bookings_student_id_fkey(display_name, email, age, phone, preferred_session, notes), availability_slots!inner(start_time, end_time)')
            .eq('tutor_id', profile.id)
            .neq('status', 'cancelled')
            .gte('availability_slots.end_time', nowIso)
            .order('availability_slots(start_time)', { ascending: true })
    ]);

    if (error) {
        return { ...viewer, slots: [], booking: [], message: toBookingErrorHelper(error.message, 'Could not load your slots. Please refresh the page.') };
    }

    if (bookingError) {
        return { ...viewer, slots: slots ?? [], booking: [], message: toBookingErrorHelper(bookingError.message, 'Could not load your bookings. Please refresh the page.') };
    }

   return { ...viewer, slots: slots ?? [], booking: booking ?? [], message: '' };

};

export const actions = {

    createSlots: async ({ request, locals}) => {

        const { profile } = await requireRole({ locals, role: 'tutor' });

        const form = await request.formData();
        const date = String(form.get('date') ?? '');
        const time = String(form.get('time') ?? '');
        const duration = Number(form.get('duration'));
        const count = Number(form.get('count'));

        if (!date || !time) {
            return fail(400, { message: 'Please choose a date and a start time.' });
        }

        if (!SLOT_DURATIONS.some((option) => option.minutes === duration)) {
            return fail(400, { message: 'Please choose one of the listed session lengths.' });
        }

        if (!Number.isInteger(count) || count < 1 || count > MAX_SLOTS_IN_A_ROW) {
            return fail(400, { message: `Please add between 1 and ${MAX_SLOTS_IN_A_ROW} slots at a time.` });
        }

        // The inputs are the tutor's local time; the database stores UTC.
        const startIso = localInputToUtcIso(`${date}T${time}`, profile.timezone);
        if (!startIso) {
            return fail(400, { message: 'Please enter a valid date and start time.' });
        }

        if (new Date(startIso) <= new Date()) {
            return fail(400, { message: 'That time has already passed. Please choose a later one.' });
        }

        // One insert for all slots: if a single one overlaps, none are saved.
        const { error } = await locals.supabase
            .from('availability_slots')
            .insert(buildSlots(startIso, duration, count).map((slot) => ({ ...slot, tutor_id: profile.id, status: /** @type {const} */ ('open') })));

            if (error) {
                return fail(400, { message: toBookingErrorHelper(error.message, 'Could not add these times. Please try again.')})
            }

            const day = formatDay(dayInTimeZone(startIso, profile.timezone));
            return { success: `Added ${count === 1 ? '1 open slot' : `${count} open slots`} on ${day}.` };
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

            return { success: 'Slot deleted.' };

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
                when
            });

            // cancel_booking reopens the slot, which the tutor may not want.
            return { success: "Session cancelled. The time is open again, so delete it if you can't teach then." };
        }
};
