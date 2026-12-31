<script>
  import { enhance } from '$app/forms';
  import { APP_NAME } from '$lib/appName.js';
  import AuthLayout from '$lib/component/AuthLayout.svelte';
  import { quickFade } from '$lib/fade.js';
  import { SESSION_TYPES } from '$lib/sessionTypes.js';

  const { form } = $props();

  let accountType = $state('student');
  const teaching = $derived(accountType === 'tutor');

  let timezone = $state('');
  $effect(() => {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  });
</script>

<svelte:head>
  <title>Create an account · {APP_NAME}</title>
</svelte:head>

<AuthLayout heading="Let's get you started">
  <h2 class="text-3xl">Create your account</h2>

  <!-- Clearing the form afterwards would also clear the student or tutor choice. -->
  <form method="POST" use:enhance={() => ({ update }) => update({ reset: false })} class="mt-6 grid grid-cols-2 gap-4">
    <fieldset class="col-span-2">
      <legend class="label">I'm signing up as a…</legend>
      <div class="grid grid-cols-2 gap-3">
        {#each [{ value: 'student', label: 'Student' }, { value: 'tutor', label: 'Tutor' }] as option}
          <label class="choice">
            <input class="size-5 accent-grape" type="radio" name="account_type" value={option.value} bind:group={accountType} />
            {option.label}
          </label>
        {/each}
      </div>
      {#if teaching}
        <p class="mt-2 text-sm text-muted">We check every new tutor before students can see them.</p>
      {/if}
    </fieldset>

    <div>
      <label class="label" for="first_name">First name</label>
      <input class="field" type="text" id="first_name" name="first_name" autocomplete="given-name" required />
    </div>
    <div>
      <label class="label" for="last_name">Last name</label>
      <input class="field" type="text" id="last_name" name="last_name" autocomplete="family-name" required />
    </div>
    <div>
      <label class="label" for="age">Age</label>
      <input class="field" type="number" id="age" name="age" min="1" max="120" inputmode="numeric" required />
    </div>
    <div>
      <label class="label" for="phone">Phone number</label>
      <input class="field" type="tel" id="phone" name="phone" autocomplete="tel" required />
    </div>

    {#if teaching}
      <div class="col-span-2">
        <label class="label" for="notes">What do you teach, and what's your experience?</label>
        <textarea class="field min-h-28 py-3" id="notes" name="notes" maxlength="1000" required></textarea>
      </div>
    {:else}
      <fieldset class="col-span-2">
        <legend class="label">How do you want to learn?</legend>
        <div class="grid grid-cols-2 gap-3">
          {#each SESSION_TYPES as option, i}
            <label class="choice">
              <input class="size-5 accent-grape" type="radio" name="preferred_session" value={option.value} checked={i === 0} />
              {option.label}
            </label>
          {/each}
        </div>
      </fieldset>

      <div class="col-span-2">
        <label class="label" for="notes">Anything your tutor should know? <span class="font-semibold text-muted">(optional)</span></label>
        <input class="field" type="text" id="notes" name="notes" />
      </div>
    {/if}
    <div class="col-span-2">
      <label class="label" for="email">Email</label>
      <input class="field" type="email" name="email" id="email" autocomplete="email" required />
    </div>
    <div class="col-span-2">
      <label class="label" for="password">Password</label>
      <input class="field" type="password" id="password" name="password" autocomplete="new-password" required />
    </div>
    <input type="hidden" name="timezone" bind:value={timezone} />

    {#if form?.message}
      <p transition:quickFade class="col-span-2 notice {form.success ? 'notice-success' : 'notice-error'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
    {/if}

    <button class="btn btn-primary col-span-2 mt-2" type="submit">Create account</button>
  </form>

  <p class="mt-6 text-muted">
    Already have an account? <a href="/" class="font-extrabold text-grape underline underline-offset-4">Sign in</a>
  </p>
</AuthLayout>
