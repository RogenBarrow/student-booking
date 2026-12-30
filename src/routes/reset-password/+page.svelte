<script>
  import { enhance } from '$app/forms';
  import AuthLayout from '$lib/component/AuthLayout.svelte';

  const { data, form } = $props();

  let showPassword = $state(false);
  let saving = $state(false);
</script>

<svelte:head>
  <title>Choose a new password</title>
</svelte:head>

<AuthLayout heading="Fresh start">
  {#if form?.success}
    <h2 class="text-3xl">You're all set</h2>
    <p class="mt-4 notice notice-success" role="status">{form.message}</p>
    <a class="btn btn-primary mt-6 w-full" href={form.home}>Go to my sessions</a>
  {:else}
    <h2 class="text-3xl">Choose a new password</h2>
    <p class="mt-2 text-muted wrap-break-word">For {data.email}</p>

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
      <!-- Hidden from view, but lets password managers save the right account. -->
      <input class="hidden" type="email" name="username" autocomplete="username" value={data.email} readonly />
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
        <p class="notice notice-error" role="alert">{form.message}</p>
      {/if}

      <button class="btn btn-primary" type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save new password'}
      </button>
    </form>
  {/if}
</AuthLayout>
