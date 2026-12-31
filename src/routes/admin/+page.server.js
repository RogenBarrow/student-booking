import { fail } from '@sveltejs/kit';
import { requireAdmin } from '$lib/server/auth.js';
import { sendTutorApprovedEmail } from '$lib/server/mail.js';
import { isUUID } from '$lib/server/uuidValidator.js';

export const load = async ({ locals }) => {
    const { profile } = await requireAdmin({ locals });

    // The database checks again that this is an admin.
    const { data: requests, error } = await locals.supabase.rpc('get_tutor_requests');
    if (error) console.error('Could not load tutor requests:', error.message);

    return {
        displayName: profile.display_name,
        isTutor: profile.role === 'tutor',
        waiting: (requests ?? []).filter((request) => request.tutor_request === 'pending'),
        declined: (requests ?? []).filter((request) => request.tutor_request === 'declined'),
        message: error ? 'Could not load the requests. Please refresh the page.' : ''
    };
};

export const actions = {
    review: async ({ request, locals, url }) => {
        await requireAdmin({ locals });
        const form = await request.formData();

        const userId = String(form.get('user_id') ?? '');
        const decision = String(form.get('decision') ?? '');
        if (!isUUID(userId) || !['approve', 'decline'].includes(decision)) {
            return fail(400, { message: 'Invalid request.' });
        }

        const approve = decision === 'approve';
        const { data: email, error } = await locals.supabase.rpc('review_tutor_request', { p_user_id: userId, p_approve: approve });
        if (error) {
            console.error('Could not review tutor request:', error.message);
            return fail(400, { message: 'Could not save that. They may have changed their mind, so refresh the page and try again.' });
        }

        if (!approve) return { success: true, message: 'Declined. You can still approve them later.' };

        const sent = await sendTutorApprovedEmail({ to: email, profileUrl: `${url.origin}/tutor/profile` });
        return {
            success: true,
            message: sent
                ? 'Approved! We emailed them, and students can see them now.'
                : "Approved, and students can see them now. The email didn't go out, so please tell them yourself."
        };
    }
};
