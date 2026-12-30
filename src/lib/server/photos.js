const BUCKET = 'tutor-photos';
const MAX_BYTES = 400 * 1024; // the bucket enforces the same limit

/** @typedef {import('@supabase/supabase-js').SupabaseClient<import('$lib/database.types.ts').Database>} Supabase */

/**
 * The address to show a photo from, or null if there is none.
 *
 * @param {Supabase} supabase
 * @param {string | null | undefined} path
 */
export const photoUrl = (supabase, path) =>
    path ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null;

/**
 * Checks the file itself, because its name and type can say anything.
 * Every JPEG starts with the bytes FF D8 FF.
 *
 * @param {FormDataEntryValue | null} file
 * @returns {Promise<Uint8Array | null>}
 */
export const readJpeg = async (file) => {
    if (!(file instanceof File) || file.size > MAX_BYTES) return null;
    const bytes = new Uint8Array(await file.arrayBuffer());
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff ? bytes : null;
};

/**
 * Saves a photo under a new name every time, so nobody keeps seeing an old one
 * from their browser's cache. Returns its path, or null if it failed.
 *
 * @param {Supabase} supabase
 * @param {string} userId
 * @param {Uint8Array} bytes
 */
export const uploadPhoto = async (supabase, userId, bytes) => {
    const path = `${userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg' });
    if (error) {
        console.error('Could not upload photo:', error.message);
        return null;
    }
    return path;
};

/**
 * A photo that stays behind does no harm to the profile, so a failure is only logged.
 *
 * @param {Supabase} supabase
 * @param {string | null | undefined} path
 */
export const deletePhoto = async (supabase, path) => {
    if (!path) return;
    const { error } = await supabase.storage.from(BUCKET).remove([path]);
    if (error) console.error('Could not delete old photo:', error.message);
};
