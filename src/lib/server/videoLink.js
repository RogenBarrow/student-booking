/**
 * Turns what a tutor typed into a safe https link, or null if it isn't one. People
 * often leave out "https://", so we add it. Other kinds of links are refused, because
 * something like "javascript:..." would run code when a student clicks it.
 *
 * @param {string} input
 */
export const cleanVideoLink = (input) => {
    if (/\s/.test(input)) return null;
    try {
        const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : `https://${input}`);
        return url.protocol === 'https:' && url.hostname.includes('.') ? url.href : null;
    } catch {
        return null;
    }
};
