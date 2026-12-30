// Shared by the "Add times" form (for its preview) and the server (to create the
// slots), so what the tutor sees is exactly what gets saved.

export const SLOT_DURATIONS = [
    { minutes: 30, label: '30 minutes' },
    { minutes: 60, label: '1 hour' },
    { minutes: 90, label: '1.5 hours' },
    { minutes: 120, label: '2 hours' }
];

export const MAX_SLOTS_IN_A_ROW = 8;

/**
 * Back-to-back slots: each one starts when the previous one ends.
 *
 * @param {string} startIso
 * @param {number} minutes
 * @param {number} count
 */
export const buildSlots = (startIso, minutes, count) => {
    const length = minutes * 60 * 1000;
    const first = new Date(startIso).getTime();

    return Array.from({ length: count }, (_, i) => ({
        start_time: new Date(first + i * length).toISOString(),
        end_time: new Date(first + (i + 1) * length).toISOString()
    }));
};
