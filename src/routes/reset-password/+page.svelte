<script>
  import { enhance } from '$app/forms';
  import { APP_NAME } from '$lib/appName.js';
  import AuthLayout from '$lib/component/AuthLayout.svelte';
  import { quickFade } from '$lib/fade.js';

  const { data, form } = $props();

  let showPassword = $state(false);
  let saving = $state(false);
</script>

<svelte:head>
  <title>Choose a new password · {APP_NAME}</title>
</svelte:head>

<AuthLayout heading="Fresh start">
  {#if form?.success}
    <h2 class="text-3xl">You're all set</h2>
    <p class="mt-4 notice notice-success" role="status">{form.message}</p>
    <a class="btn btn-primary mt-6 w-full" href={form.home}>Go to my sessions</a>
  {:else}
    <h2 class="text-3xl">Choose a new password</h2>
    {#if data.email}
      <p class="mt-2 text-muted wrap-break-word">For {data.email}</p>
    {/if}

    <form
      method="POST"
      class="mt-6 flex flex-col gap-4"
      use:enhance={() => {
        saving = true;
        return async ({ update }) => {
          await update({ reset: false });
          saving = false;
        };
      }}
    >
      <!-- The one-time code from the email, until the server says it has been used. -->
      {#if data.tokenHash && !form?.codeUsed}
        <input type="hidden" name="token_hash" value={data.tokenHash} />
      {/if}
      <!-- Hidden from view, but lets password managers save the right account. -->
      {#if data.email}
        <input class="hidden" type="email" name="username" autocomplete="username" value={data.email} readonly />
      {/if}
      <div>
        <label class="label" for="password">New password</label>
        <input id="password" class="field" type={showPassword ? 'text' : 'password'} name="password"
          autocomplete="new-password" minlength={data.minLength} aria-describedby="password-hint" required />
        <p id="password-hint" class="mt-1.5 text-sm text-muted">At least {data.minLength} characters.</p>
      </div>
      <label class="flex min-h-11 items-center gap-3 font-bold cursor-pointer">
        <input class="size-5 accent-grape" type="checkbox" bind:checked={showPassword} />
        Show password
      </label>

      {#if form?.message}
        <p transition:quickFade class="notice notice-error" role="alert">
          {form.message}
          {#if form.expired}
            <a href="/forgot-password" class="underline underline-offset-4">Get a new link</a>
          {/if}
        </p>
      {/if}

      <button class="btn btn-primary" type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save new password'}
      </button>
    </form>
  {/if}
</AuthLayout>
