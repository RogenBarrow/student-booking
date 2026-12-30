// How a session takes place. The database knows the values; people see the labels.
export const SESSION_TYPES = [
    { value: 'online', label: 'Online' },
    { value: 'on_location', label: 'In person' }
];

/**
 * "Online", "In person", or null if it isn't known.
 *
 * @param {string | null | undefined} value
 */
export const sessionLabel = (value) => SESSION_TYPES.find((type) => type.value === value)?.label ?? null;

/**
 * "Online or in person", "Online only" or "In person only".
 *
 * @param {string[]} values
 */
export const describeSessionTypes = (values) =>
    values.length > 1 ? 'Online or in person' : `${sessionLabel(values[0])} only`;
