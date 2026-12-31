// The subjects a tutor can tick on their profile. They can type others as well.
export const SUBJECTS = [
    'Math',
    'English',
    'Dutch',
    'Papiamentu',
    'Spanish',
    'Biology',
    'Chemistry',
    'Physics',
    'History',
    'Geography',
    'Economics',
    'Computer science'
];

// The database enforces the same maximum.
export const MAX_SUBJECTS = 10;
export const MAX_SUBJECT_LENGTH = 40;

/**
 * Tutors can type their own subjects, so "Music Theory" and "music theory" count as one.
 *
 * @param {string} a
 * @param {string} b
 */
export const isSameSubject = (a, b) => a.toLowerCase() === b.toLowerCase();

/**
 * Tidies a list of subjects: trims spaces, drops empty ones, removes repeats
 * ("math" and "Math") and uses our spelling when the subject is on the list.
 *
 * @param {string[]} subjects
 */
export const cleanSubjects = (subjects) => {
    /** @type {Map<string, string>} */
    const unique = new Map();
    for (const subject of subjects) {
        const name = subject.trim().replace(/\s+/g, ' ');
        const key = name.toLowerCase();
        if (!name || unique.has(key)) continue;
        unique.set(key, SUBJECTS.find((known) => known.toLowerCase() === key) ?? name);
    }
    return [...unique.values()];
};
