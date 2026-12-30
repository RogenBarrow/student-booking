import { redirect } from '@sveltejs/kit';

// The profile row is created by the handle_new_user trigger in the database,
// for both email and Google signups, so there is nothing to insert here.
export const GET = async ({ url, locals }) => {
  const code = url.searchParams.get('code');
  if (!code) throw redirect(303, '/?error=link');

  const { data, error } = await locals.supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error('Auth callback failed:', error?.message);
    throw redirect(303, '/?error=link');
  }

  const { data: profile } = await locals.supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single();

  throw redirect(303, profile?.role === 'tutor' ? '/tutor' : '/book');
};
