/**
 * The page someone lands on after signing in. Tutors who aren't approved yet are still
 * students in the database, with a request.
 *
 * @param {{ role: 'student' | 'tutor', tutor_request: string | null } | null | undefined} profile
 */
export const homePathFor = (profile) => {
    if (profile?.role === 'tutor') return '/tutor';
    return profile?.tutor_request ? '/pending' : '/book';
};
