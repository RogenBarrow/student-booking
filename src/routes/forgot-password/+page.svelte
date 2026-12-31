<script>
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import { APP_NAME } from '$lib/appName.js';
  import AuthLayout from '$lib/component/AuthLayout.svelte';
  import { quickFade } from '$lib/fade.js';

  const { form } = $props();

  let sending = $state(false);
</script>

<svelte:head>
  <title>Forgot password · {APP_NAME}</title>
</svelte:head>

<AuthLayout heading="It happens to everyone">
  <h2 class="text-3xl">Forgot your password?</h2>
  <p class="mt-2 text-muted">Enter your email and we'll send you a link to choose a new one.</p>

  <form
    method="POST"
    class="mt-6 flex flex-col gap-4"
    use:enhance={() => {
      sending = true;
      return async ({ update }) => {
        await update();
        sending = false;
      };
    }}
  >
    <div>
      <label class="label" for="email">Email</label>
      <input id="email" class="field" type="email" name="email" autocomplete="email" required />
    </div>

    {#if form?.message}
      <p transition:quickFade class="notice {form.success ? 'notice-success' : 'notice-error'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
    {:else if page.url.searchParams.get('error') === 'link'}
      <p transition:quickFade class="notice notice-error" role="alert">That reset link has expired. Enter your email to get a new one.</p>
    {/if}

    <button class="btn btn-primary mt-2" type="submit" disabled={sending}>
      {sending ? 'Sending…' : 'Send reset link'}
    </button>
  </form>

  <p class="mt-6 text-muted">
    Remembered it? <a href="/" class="font-extrabold text-grape underline underline-offset-4">Sign in</a>
  </p>
</AuthLayout>
