<script>
	import { onNavigate } from '$app/navigation';
	import { navigating } from '$app/state';
	import { prefersReducedMotion } from 'svelte/motion';
	import iconPng from '$lib/assets/logo/icon.png';
	import iconSvg from '$lib/assets/logo/icon.svg';
	import "../app.css";
	const { children } = $props();

	/** @param {import('@sveltejs/kit').NavigationTarget | null} target */
	const isWorkPage = (target) => /^\/(tutor|admin)/.test(target?.url.pathname ?? '');

	// Fades from one student page to the next. This runs once the next page has loaded,
	// so it never holds up loading. Browsers that can't do it just switch pages.
	// The browser ignores clicks during this fade, so changes within a page, like
	// filtering tutors, use quickFade instead.
	onNavigate((navigation) => {
		if (!document.startViewTransition || prefersReducedMotion.current) return;
		if (isWorkPage(navigation.from) || isWorkPage(navigation.to)) return;
		if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head>
	<!-- The PNG is for browsers that can't show an SVG icon, such as older Safari. -->
	<link rel="icon" href={iconPng} type="image/png" sizes="512x512" />
	<link rel="icon" href={iconSvg} type="image/svg+xml" sizes="any" />
</svelte:head>

{#if navigating.to}
	<div class="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden" role="progressbar" aria-label="Loading page">
		<div class="loading-bar h-full w-1/3 bg-sun"></div>
	</div>
{/if}

{@render children()}
