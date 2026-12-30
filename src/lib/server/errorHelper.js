/**
 * Turns a database error into a message that is safe and useful to show.
 * `fallback` is used when we don't recognise the error, so pass one that fits
 * what the user was doing.
 *
 * @param {string | null | undefined} message
 * @param {string} [fallback]
 */
export const toBookingErrorHelper = (message, fallback = 'Could not complete booking. Please try again.') => {
    const lowercaseMessage = String(message ?? '').toLowerCase();

    // 'not available' is raised by book_slot; 'unique' by the one-active-booking index.
    if (lowercaseMessage.includes('not available') || lowercaseMessage.includes('unique')) {
        return 'This slot is no longer available.';
    }
    if (lowercaseMessage.includes('type not offered')) {
        return "This tutor doesn't offer that kind of session. Please choose the other one.";
    }
    if (lowercaseMessage.includes('already cancelled')) {
        return 'This booking has already been cancelled.';
    }
    if (lowercaseMessage.includes('already booked')) {
        return 'Cannot delete a slot that has already been booked.';
    }
    if (lowercaseMessage.includes('no_overlap')) {
        return 'This overlaps with a slot you already have, so nothing was added.';
    }

    return fallback;
};
