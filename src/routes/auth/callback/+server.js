import { redirect } from '@sveltejs/kit';
import { homePathFor } from '$lib/homePath.js';

// The profile row is created by the handle_new_user trigger in the database,
// for both email and Google signups, so there is nothing to insert here.
export const GET = async ({ url, locals }) => {
  // Our emails carry a one-time code that works on any device. Pass it on without
  // using it: those pages check it when their form is sent.
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  if (tokenHash && type === 'recovery') {
    throw redirect(303, `/reset-password?token_hash=${encodeURIComponent(tokenHash)}`);
  }
  if (tokenHash && type === 'email') {
    throw redirect(303, `/confirm?token_hash=${encodeURIComponent(tokenHash)}`);
  }

  const code = url.searchParams.get('code');
  if (!code) throw redirect(303, '/?error=link');

  const { data, error } = await locals.supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error('Auth callback failed:', error?.message);
    throw redirect(303, '/?error=link');
  }

  // Reset links from Supabase's default email template arrive with a normal code instead.
  // resetPasswordForEmail marks them, so we can tell them apart from sign-in links.
  // It is missing from the library's types, hence the 'in' check.
  if ('redirectType' in data && data.redirectType === 'PASSWORD_RECOVERY') {
    throw redirect(303, '/reset-password');
  }

  const { data: profile } = await locals.supabase
    .from('profiles')
    .select('role, tutor_request')
    .eq('id', data.user.id)
    .single();

  throw redirect(303, homePathFor(profile));
};
