import { fail, redirect } from '@sveltejs/kit';
import { getSessionOrNull, homePathFor } from '$lib/server/auth.js';

const MIN_PASSWORD_LENGTH = 6; // Supabase's default minimum

// Opening the emailed link signs the person in, and that session is what
// allows them to set a new password. No session means no valid link.
export const load = async ({ locals }) => {
    const session = await getSessionOrNull({ locals });
    if (!session) throw redirect(303, '/forgot-password?error=link');

    return { email: session.user.email, minLength: MIN_PASSWORD_LENGTH };
};

export const actions = {
    default: async ({ request, locals }) => {
        const session = await getSessionOrNull({ locals });
        if (!session) throw redirect(303, '/forgot-password?error=link');

        const form = await request.formData();
        const password = String(form.get('password') ?? '');

        if (password.length < MIN_PASSWORD_LENGTH) {
            return fail(400, { message: `Use at least ${MIN_PASSWORD_LENGTH} characters.` });
        }

        const { error } = await locals.supabase.auth.updateUser({ password });

        if (error) {
            console.error('Password update failed:', error.code, error.message);
            if (error.code === 'same_password') {
                return fail(400, { message: "That's already your password. Choose a different one." });
            }
            if (error.code === 'weak_password') {
                return fail(400, { message: error.message });
            }
            return fail(400, { message: 'Could not save your new password. Please ask for a new reset link.' });
        }

        // If someone else knew the old password, this signs them out everywhere.
        const { error: signOutError } = await locals.supabase.auth.signOut({ scope: 'others' });
        if (signOutError) console.error('Could not sign out other devices:', signOutError.message);

        const { data: profile } = await locals.supabase
            .from('profiles')
            .select('role')
            .eq('id', session.user.id)
            .single();

        return { success: true, message: 'Your new password is saved.', home: homePathFor(profile?.role) };
    }
};
