<script>
  import { onMount } from 'svelte';
  import { enhance } from '$app/forms';
  import { APP_NAME } from '$lib/appName.js';
  import AuthLayout from '$lib/component/AuthLayout.svelte';
  import { quickFade } from '$lib/fade.js';

  const { data, form } = $props();

  /** @type {HTMLFormElement | undefined} */
  let confirmForm = $state();
  let confirming = $state(false);

  // People already tapped "Confirm my account" in the email, so don't ask them again.
  // The button is for when something goes wrong.
  onMount(() => {
    if (!form) confirmForm?.requestSubmit();
  });
</script>

<svelte:head>
  <title>Confirm your account · {APP_NAME}</title>
</svelte:head>

<AuthLayout heading="Almost there">
  {#if form?.expired}
    <h2 class="text-3xl">This link doesn't work any more</h2>
    <p class="mt-4 notice notice-error" role="alert">It has expired or was already used.</p>
    <p class="mt-4 text-muted">Your account may be confirmed already, so try signing in first.</p>
    <a class="btn btn-primary mt-6 w-full" href="/">Sign in</a>
    <p class="mt-6 text-muted">
      Can't sign in? <a href="/signup" class="font-extrabold text-grape underline underline-offset-4">Sign up again</a> to get a new link.
    </p>
  {:else}
    <h2 class="text-3xl">Confirm your account</h2>
    <p class="mt-2 text-muted">Then you can start booking.</p>

    <form
      bind:this={confirmForm}
      method="POST"
      class="mt-6 flex flex-col gap-4"
      use:enhance={() => {
        confirming = true;
        return async ({ update }) => {
          await update({ reset: false });
          confirming = false;
        };
      }}
    >
      <input type="hidden" name="token_hash" value={data.tokenHash} />
      {#if form?.message}
        <p transition:quickFade class="notice notice-error" role="alert">{form.message}</p>
      {/if}
      <button class="btn btn-primary" type="submit" disabled={confirming}>
        {confirming ? 'Confirming…' : 'Confirm my account'}
      </button>
    </form>
  {/if}
</AuthLayout>
