import { fail, redirect } from '@sveltejs/kit';
import { homePathFor } from '$lib/homePath.js';

// The "confirm your account" email leads here, through /auth/callback.
export const load = async ({ url, setHeaders }) => {
    // The address contains the code, so don't cache it or share it with other sites.
    setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'same-origin' });

    // Like on /reset-password, the code isn't checked here: some email apps open links
    // in advance to scan them, and checking uses the code up.
    const tokenHash = url.searchParams.get('token_hash');
    if (!tokenHash) throw redirect(303, '/?error=link');

    return { tokenHash };
};

export const actions = {
    default: async ({ request, locals }) => {
        const form = await request.formData();
        const tokenHash = String(form.get('token_hash') ?? '');

        const { data, error } = await locals.supabase.auth.verifyOtp({ type: 'email', token_hash: tokenHash });
        if (error || !data.user) {
            console.error('Confirmation code rejected:', error?.code, error?.message);
            if (error?.code === 'otp_expired') return fail(400, { expired: true });
            return fail(400, { message: 'Could not confirm your account right now. Please try again.' });
        }

        const { data: profile } = await locals.supabase
            .from('profiles')
            .select('role, tutor_request')
            .eq('id', data.user.id)
            .single();

        throw redirect(303, homePathFor(profile));
    }
};
