/**
 * Build an ISO date range for booking queries.
 * A missing, invalid or past `start` becomes now, because past slots can't be
 * booked. A missing or invalid `end` becomes null, meaning "no end limit".
 *
 * @param {{ start?: string | null, end?: string | null }} params
 * @returns {{ startIso: string, endIso: string | null }}
 */
export const bookingFallback = ({ start, end }) => {
    const now = new Date();
    const startDate = toDateOrNull(start);
    const endDate = toDateOrNull(end);

    return {
        startIso: (startDate && startDate > now ? startDate : now).toISOString(),
        endIso: endDate ? endDate.toISOString() : null
    };
};

/** @param {string | null | undefined} value */
const toDateOrNull = (value) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};
