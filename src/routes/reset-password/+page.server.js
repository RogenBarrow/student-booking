import { fail, redirect } from '@sveltejs/kit';
import { homePathFor } from '$lib/homePath.js';
import { getSessionOrNull } from '$lib/server/auth.js';

const MIN_PASSWORD_LENGTH = 6; // Supabase's default minimum

// Someone may set a new password if they have either:
// - a one-time code from the email (?token_hash=...), which works on any device
// - a session, because they are signed in already
export const load = async ({ locals, url, setHeaders }) => {
    // The address can contain the code, so don't cache it or share it with other sites.
    setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'same-origin' });

    // We don't check the code here. Some email apps open links in advance to scan
    // them, and checking uses the code up. It is checked when the form is sent.
    const tokenHash = url.searchParams.get('token_hash');
    if (tokenHash) return { tokenHash, email: null, minLength: MIN_PASSWORD_LENGTH };

    const session = await getSessionOrNull({ locals });
    if (!session) throw redirect(303, '/forgot-password?error=link');

    return { tokenHash: null, email: session.user.email ?? null, minLength: MIN_PASSWORD_LENGTH };
};

export const actions = {
    default: async ({ request, locals }) => {
        const form = await request.formData();
        const password = String(form.get('password') ?? '');
        const tokenHash = String(form.get('token_hash') ?? '');

        // Before the code is used, so a password that's too short doesn't waste it.
        if (password.length < MIN_PASSWORD_LENGTH) {
            return fail(400, { message: `Use at least ${MIN_PASSWORD_LENGTH} characters.`, codeUsed: !tokenHash });
        }

        // The code comes first: on a shared computer someone else may be signed in.
        let user;
        if (tokenHash) {
            const { data, error } = await locals.supabase.auth.verifyOtp({ type: 'recovery', token_hash: tokenHash });
            if (error || !data.user) {
                console.error('Reset code rejected:', error?.code, error?.message);
                return fail(400, { message: 'That reset link has expired or was already used.', expired: true });
            }
            user = data.user;
        } else {
            const session = await getSessionOrNull({ locals });
            if (!session) throw redirect(303, '/forgot-password?error=link');
            user = session.user;
        }

        // From here on they are signed in, so if the password is refused they can try
        // again without the code. codeUsed tells the page to stop sending it.
        const { error } = await locals.supabase.auth.updateUser({ password });

        if (error) {
            console.error('Password update failed:', error.code, error.message);
            if (error.code === 'same_password') {
                return fail(400, { message: "That's already your password. Choose a different one.", codeUsed: true });
            }
            if (error.code === 'weak_password') {
                return fail(400, { message: error.message, codeUsed: true });
            }
            return fail(400, { message: 'Could not save your new password. Please try again.', codeUsed: true });
        }

        // If someone else knew the old password, this signs them out everywhere.
        const { error: signOutError } = await locals.supabase.auth.signOut({ scope: 'others' });
        if (signOutError) console.error('Could not sign out other devices:', signOutError.message);

        const { data: profile } = await locals.supabase
            .from('profiles')
            .select('role, tutor_request')
            .eq('id', user.id)
            .single();

        return { success: true, message: 'Your new password is saved.', home: homePathFor(profile) };
    }
};
