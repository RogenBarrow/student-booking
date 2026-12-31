<script>
  import { enhance } from '$app/forms';
  import { goto } from '$app/navigation';
  import { APP_NAME } from '$lib/appName.js';
  import AuthLayout from '$lib/component/AuthLayout.svelte';
  import { quickFade } from '$lib/fade.js';
  import { supabase } from '$lib/supabaseClient';

  const { data, form } = $props();

  const signOut = async () => {
    await supabase.auth.signOut();
    goto('/');
  };
</script>

<svelte:head>
  <title>Your tutor account · {APP_NAME}</title>
</svelte:head>

<AuthLayout heading="Thanks for signing up">
  {#if data.declined}
    <h2 class="text-3xl">We couldn't approve your tutor account</h2>
    <p class="mt-4 text-muted">You can still use {APP_NAME} as a student, to book sessions with our tutors.</p>
  {:else}
    <h2 class="text-3xl">We're checking your account</h2>
    <p class="mt-4 text-muted">We look at every new tutor before students can see them.</p>
    <p class="mt-3 text-muted wrap-break-word">We'll email you{data.email ? ` at ${data.email}` : ''} when you can start teaching.</p>
    <!-- Reloads, so an approved tutor goes straight to their schedule. -->
    <a class="btn btn-primary mt-6 w-full" href="/pending" data-sveltekit-reload>Check again</a>
  {/if}

  {#if form?.message}
    <p transition:quickFade class="mt-4 notice notice-error" role="alert">{form.message}</p>
  {/if}

  <form method="POST" action="?/withdraw" use:enhance class="mt-4">
    <button class="btn w-full {data.declined ? 'btn-primary' : 'btn-outline'}" type="submit">Continue as a student</button>
  </form>
  <button class="btn btn-outline mt-4 w-full" type="button" onclick={signOut}>Sign out</button>
</AuthLayout>
