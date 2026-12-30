import { dayInTimeZone } from '$lib/dateTime.js';

/**
 * One block on the tutor's schedule. `student` is null for an open slot. `id` is the
 * booking id for a session and the slot id for an open slot.
 *
 * @typedef {{ age: number | null, phone: string | null, preferred_session: string | null, notes: string | null }} Student
 * @typedef {{ id: string, day: string, start: string, end: string, name: string, student: Student | null, sessionType: string | null }} ScheduleItem
 */

/**
 * Merges open slots and booked sessions into one list, earliest first.
 *
 * @param {{ id: string, start_time: string, end_time: string }[]} slots
 * @param {{ id: string, session_type: string | null, profiles: Student & { display_name: string | null }, availability_slots: { start_time: string, end_time: string } }[]} bookings
 * @param {string} timezone
 * @returns {ScheduleItem[]}
 */
export const buildSchedule = (slots, bookings, timezone) => {
    const open = slots.map((slot) => ({
        id: slot.id,
        day: dayInTimeZone(slot.start_time, timezone),
        start: slot.start_time,
        end: slot.end_time,
        name: 'Open',
        student: null,
        sessionType: null
    }));

    const booked = bookings.map(({ id, session_type, profiles, availability_slots: slot }) => ({
        id,
        day: dayInTimeZone(slot.start_time, timezone),
        start: slot.start_time,
        end: slot.end_time,
        name: profiles.display_name ?? 'Unknown student',
        student: profiles,
        // Older bookings have no choice of their own, so show what the student prefers.
        sessionType: session_type ?? profiles.preferred_session
    }));

    return [...open, ...booked].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
};
