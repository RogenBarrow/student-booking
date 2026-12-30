import { fail } from '@sveltejs/kit';
import { requireRole } from '$lib/server/auth.js';
import { deletePhoto, photoUrl, readJpeg, uploadPhoto } from '$lib/server/photos.js';
import { SESSION_TYPES } from '$lib/sessionTypes.js';
import { cleanSubjects, MAX_SUBJECT_LENGTH, MAX_SUBJECTS } from '$lib/subjects.js';

const MAX_NAME_LENGTH = 60;
const MAX_BIO_LENGTH = 500; // the database enforces the same limit

export const load = async ({ locals }) => {
    const { profile } = await requireRole({ locals, role: 'tutor' });

    const { data, error } = await locals.supabase
        .from('profiles')
        .select('bio, subjects, photo_path, session_types')
        .eq('id', profile.id)
        .single();

    if (error) console.error('Could not load tutor profile:', error.message);

    return {
        displayName: profile.display_name,
        email: profile.email,
        bio: data?.bio ?? '',
        subjects: data?.subjects ?? [],
        sessionTypes: data?.session_types ?? [],
        photoUrl: photoUrl(locals.supabase, data?.photo_path),
        maxNameLength: MAX_NAME_LENGTH,
        maxBioLength: MAX_BIO_LENGTH,
        message: error ? 'Could not load your profile. Please refresh the page.' : ''
    };
};

/**
 * Points the profile at a photo (or at none) and then deletes the previous file.
 *
 * @param {App.Locals['supabase']} supabase
 * @param {string} userId
 * @param {string | null} path
 */
const replacePhoto = async (supabase, userId, path) => {
    const { data: before, error: readError } = await supabase.from('profiles').select('photo_path').eq('id', userId).single();
    const { error } = readError
        ? { error: readError }
        : await supabase.from('profiles').update({ photo_path: path }).eq('id', userId);

    if (error) {
        console.error('Could not save photo on profile:', error.message);
        return false;
    }
    await deletePhoto(supabase, before?.photo_path);
    return true;
};

export const actions = {
    savePhoto: async ({ request, locals }) => {
        const { profile } = await requireRole({ locals, role: 'tutor' });

        const form = await request.formData();
        const bytes = await readJpeg(form.get('photo'));
        if (!bytes) {
            return fail(400, { photoMessage: "That photo didn't work. Please try another one." });
        }

        const path = await uploadPhoto(locals.supabase, profile.id, bytes);
        if (!path || !(await replacePhoto(locals.supabase, profile.id, path))) {
            await deletePhoto(locals.supabase, path); // don't leave an unused file behind
            return fail(400, { photoMessage: 'Could not save your photo. Please try again.' });
        }

        return { photoSuccess: true, photoMessage: 'Your photo is saved.' };
    },

    removePhoto: async ({ locals }) => {
        const { profile } = await requireRole({ locals, role: 'tutor' });

        if (!(await replacePhoto(locals.supabase, profile.id, null))) {
            return fail(400, { photoMessage: 'Could not remove your photo. Please try again.' });
        }
        return { photoSuccess: true, photoMessage: 'Your photo is removed.' };
    },

    saveProfile: async ({ request, locals }) => {
        const { profile } = await requireRole({ locals, role: 'tutor' });

        const form = await request.formData();
        const name = String(form.get('display_name') ?? '').trim();
        // Browsers send line breaks as two characters, which would count double.
        const bio = String(form.get('bio') ?? '').replace(/\r\n/g, '\n').trim();
        const subjects = cleanSubjects([
            ...form.getAll('subjects').map(String),
            ...String(form.get('other_subjects') ?? '').split(',')
        ]);

        const chosenTypes = form.getAll('session_types');
        const sessionTypes = SESSION_TYPES.map((type) => type.value).filter((value) => chosenTypes.includes(value));

        if (!name || name.length > MAX_NAME_LENGTH) {
            return fail(400, { message: `Please enter a name of up to ${MAX_NAME_LENGTH} characters.` });
        }
        if (name.includes('@')) {
            return fail(400, { message: "Please use your name, not an email address. Students will see it." });
        }
        if (subjects.length === 0) {
            return fail(400, { message: 'Please choose at least one subject.' });
        }
        if (subjects.length > MAX_SUBJECTS) {
            return fail(400, { message: `Please choose up to ${MAX_SUBJECTS} subjects.` });
        }
        if (subjects.some((subject) => subject.length > MAX_SUBJECT_LENGTH)) {
            return fail(400, { message: `Please keep each subject under ${MAX_SUBJECT_LENGTH} characters, with commas in between.` });
        }
        if (sessionTypes.length === 0) {
            return fail(400, { message: 'Please choose online, in person or both.' });
        }
        if (bio.length > MAX_BIO_LENGTH) {
            return fail(400, { message: `Please keep your bio under ${MAX_BIO_LENGTH} characters.` });
        }

        const { error } = await locals.supabase
            .from('profiles')
            .update({ display_name: name, bio: bio || null, subjects, session_types: sessionTypes })
            .eq('id', profile.id);

        if (error) {
            console.error('Could not save tutor profile:', error.message);
            return fail(400, { message: 'Could not save your profile. Please try again.' });
        }

        return { success: true, message: 'Your profile is saved.' };
    }
};
