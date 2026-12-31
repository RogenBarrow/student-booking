import { error, redirect } from "@sveltejs/kit";
import { homePathFor } from "$lib/homePath.js";
import { safeTimeZone } from "$lib/dateTime.js";

/**
 * @param {{ locals: App.Locals }} params
 * @returns {Promise<import('@supabase/supabase-js').Session | null>}
 */
export const getSessionOrNull = async ({ locals }) => {
   
   const session = await locals.getSession();
   if (!session) return null;

   return session;

};

/**
 * @param {{ locals: App.Locals }} params
 * @returns {Promise<import('@supabase/supabase-js').Session>}
 */
export const requireSession = async ({ locals }) => {
  
   const session = await getSessionOrNull({ locals });
   if (!session) throw redirect(303, '/');

   return session;

};

/**
 * The signed-in person's own profile, whatever their role.
 *
 * @param {{ locals: App.Locals }} params
 */
export const requireProfile = async ({ locals }) => {
   const session = await requireSession({ locals });

   const { data, error: profileError } = await locals.supabase
     .from('profiles')
     // `admins` has a row for admins only, and people can only see their own.
     .select('id, role, timezone, email, display_name, tutor_request, admins(user_id)')
     .eq('id', session.user.id)
     .single();

   if (profileError || !data) throw error(403, 'Profile not found');

   const { admins, ...profile } = data;
   return { session, profile: { ...profile, timezone: safeTimeZone(profile.timezone), isAdmin: Boolean(admins?.user_id) } };
};

/**
 * @param {{ locals: App.Locals, role: 'student' | 'tutor' }} params
 */
export const requireRole = async ({ locals, role }) => {
   const { session, profile } = await requireProfile({ locals });

   // Someone who signed up as a tutor waits there until an admin approves them.
   if (homePathFor(profile) === '/pending') throw redirect(303, '/pending');
   if (profile.role !== role) throw error(403, 'Forbidden');

   return { session, profile };
};

/**
 * @param {{ locals: App.Locals }} params
 */
export const requireAdmin = async ({ locals }) => {
   const { session, profile } = await requireProfile({ locals });

   // "Not found", so the page doesn't give away that it exists.
   if (!profile.isAdmin) throw error(404, 'Not found');

   return { session, profile };
};
