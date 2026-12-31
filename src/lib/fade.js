import { fade } from 'svelte/transition';
import { prefersReducedMotion } from 'svelte/motion';

// The one fade for things that change within a page. Page changes fade in
// +layout.svelte and app.css, for the same 200 ms.

/** @param {Element} node */
export const quickFade = (node) => fade(node, { duration: prefersReducedMotion.current ? 0 : 200 });
