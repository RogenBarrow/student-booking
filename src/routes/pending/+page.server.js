import { fail, redirect } from '@sveltejs/kit';
import { homePathFor } from '$lib/homePath.js';
import { requireProfile } from '$lib/server/auth.js';

// Where people who signed up as a tutor wait until an admin approves them.
export const load = async ({ locals }) => {
    const { profile } = await requireProfile({ locals });

    const home = homePathFor(profile);
    if (home !== '/pending') throw redirect(303, home);

    return { email: profile.email, declined: profile.tutor_request === 'declined' };
};

export const actions = {
    withdraw: async ({ locals }) => {
        await requireProfile({ locals });

        const { error } = await locals.supabase.rpc('withdraw_tutor_request');
        if (error) {
            console.error('Could not withdraw tutor request:', error.message);
            return fail(400, { message: 'Something went wrong. Please try again.' });
        }
        throw redirect(303, '/book');
    }
};
