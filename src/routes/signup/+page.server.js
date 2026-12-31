import { fail, redirect } from "@sveltejs/kit";
import { sessionLabel } from "$lib/sessionTypes.js";

export const actions = {
    default: async ({request, locals, url}) => {
        const form = await request.formData();
        // Anything else counts as a student, also in the handle_new_user trigger.
        const wantsToTeach = form.get('account_type') === 'tutor';
        const firstName = String(form.get('first_name') ?? '').trim();
        const lastName = String(form.get('last_name') ?? '').trim();
        const age = Number(form.get('age') ?? 0);
        const phone = String(form.get('phone') ?? '').trim();
        const preferredSession = String(form.get('preferred_session') ?? '');
        const notes = String(form.get('notes') ?? '').trim();
        const timezone = String(form.get('timezone') ?? '');
        const email = String(form.get('email') ?? '')
        const password = String(form.get('password') ?? '')

        if (!email || !password) {
            return fail(400, { message: 'Email and password are required'})
        }
        // The browser checks these too, but a request can skip the browser.
        if (!firstName || !lastName || !phone) {
            return fail(400, { message: 'Name and phone number are required' })
        }
        if (!Number.isInteger(age) || age < 1 || age > 120) {
            return fail(400, { message: 'Please enter a valid age' })
        }
        if (!wantsToTeach && !sessionLabel(preferredSession)) {
            return fail(400, { message: 'Please choose a preferred session' })
        }
        // Whoever approves new tutors needs something to go on.
        if (wantsToTeach && !notes) {
            return fail(400, { message: 'Please tell us what you teach' })
        }

        const { data, error } = await locals.supabase.auth.signUp({
            email,
            password,
            options: {
                // The handle_new_user database trigger copies this into `profiles`.
                data: { first_name: firstName, last_name: lastName, timezone: timezone, age: age, phone: phone, preferred_session: preferredSession, notes: notes, account_type: wantsToTeach ? 'tutor' : 'student' },
                emailRedirectTo: `${url.origin}/auth/callback`
            }
        })

        if (error) {
            return fail(400, { message: error.message})
        }

        if (!data.session) {
            return { success: true, message: wantsToTeach
                ? "Check your email to confirm your account. Then we'll check it before you can start teaching."
                : 'Check your email to confirm your account.' }
        }

        throw redirect(303, wantsToTeach ? '/pending' : '/book')
    }
}
