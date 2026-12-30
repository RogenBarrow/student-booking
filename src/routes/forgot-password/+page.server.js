import { fail } from '@sveltejs/kit';

export const actions = {
    default: async ({ request, locals, url }) => {
        const form = await request.formData();
        const email = String(form.get('email') ?? '').trim();

        if (!email) {
            return fail(400, { message: 'Please enter your email.' });
        }

        // The email link leads to /auth/callback, which sends resets to /reset-password.
        const { error } = await locals.supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${url.origin}/auth/callback`
        });

        if (error) {
            console.error('Password reset email failed:', error.code, error.message);
        }
        // Being rate limited can mean "we just emailed this account", so it gets the
        // normal answer below. A different one would reveal that the account exists.
        if (error && error.code !== 'over_email_send_rate_limit') {
            return fail(400, { message: 'Could not send the email. Please try again in a few minutes.' });
        }

        // Never say whether the account exists: anyone can type anyone's email here.
        return {
            success: true,
            message: `If ${email} has an account, a reset link is on its way. Open the newest email in this same browser. Nothing after a few minutes? Check your spam folder.`
        };
    }
};
