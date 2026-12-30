import { fromDate, parseDateTime, toCalendarDate } from '@internationalized/date';

// The rule for the whole app: the database stores exact moments in UTC, and we
// convert to or from a person's timezone only when showing or reading a time.

// A fixed locale, so the server and the browser produce exactly the same text.
const LOCALE = 'en-US';

/**
 * Returns the timezone if it is a real one, otherwise 'UTC'. An unknown timezone
 * would make every date function below throw.
 *
 * @param {string | null | undefined} timeZone
 */
export const safeTimeZone = (timeZone) => {
    if (!timeZone) return 'UTC';
    try {
        new Intl.DateTimeFormat(LOCALE, { timeZone });
        return timeZone;
    } catch {
        return 'UTC';
    }
};

/**
 * Turns the value of a datetime-local input ("2027-01-15T09:00"), which has no
 * timezone of its own, into a UTC ISO string. Returns null if it isn't a date.
 *
 * @param {string} value
 * @param {string} timeZone
 */
export const localInputToUtcIso = (value, timeZone) => {
    try {
        return parseDateTime(value).toDate(timeZone).toISOString();
    } catch {
        return null;
    }
};

/**
 * The calendar day a moment falls on in a timezone, as "2027-01-15".
 *
 * @param {string} iso
 * @param {string} timeZone
 */
export const dayInTimeZone = (iso, timeZone) =>
    toCalendarDate(fromDate(new Date(iso), timeZone)).toString();

/**
 * @param {string} iso
 * @param {string} timeZone
 */
export const formatTime = (iso, timeZone) =>
    new Date(iso).toLocaleTimeString(LOCALE, { timeStyle: 'short', timeZone });

/**
 * A calendar day such as "2027-01-15" as "Friday, January 15". A bare day has no
 * timezone, so we read and print it in UTC to keep it from shifting.
 *
 * @param {string} day
 */
export const formatDay = (day) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString(LOCALE, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });

/**
 * "Jan 15, 2027, 9:00 AM — 10:00 AM"
 *
 * @param {string} startIso
 * @param {string} endIso
 * @param {string} timeZone
 */
export const formatSlot = (startIso, endIso, timeZone) => {
    const start = new Date(startIso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short', timeZone });
    return `${start} — ${formatTime(endIso, timeZone)}`;
};
