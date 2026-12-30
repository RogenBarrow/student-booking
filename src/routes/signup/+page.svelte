<script>
  import { enhance } from '$app/forms';
  import AuthLayout from '$lib/component/AuthLayout.svelte';
  import friendsPhoto from '$lib/assets/photos/friends.webp';
  const { form } = $props();

  let timezone = $state('');
  $effect(() => {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  });
</script>

<svelte:head>
  <title>Create an account</title>
</svelte:head>

<AuthLayout heading="Let's get you started">
  {#snippet photos()}
    <img src={friendsPhoto} alt="" width="1100" height="825"
      class="motion-safe:animate-pop shrink-0 w-36 h-28 sm:w-52 sm:h-36 lg:w-full lg:max-w-xl lg:h-auto lg:aspect-[4/3] object-cover rounded-3xl lg:rounded-[3rem] border-4 lg:border-8 border-sun" />
  {/snippet}

  <h2 class="text-3xl">Create your account</h2>

  <form method="POST" use:enhance class="mt-6 grid grid-cols-2 gap-4">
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

    <fieldset class="col-span-2">
      <legend class="label">Where do you want to learn?</legend>
      <div class="grid grid-cols-2 gap-3">
        {#each [{ value: 'online', label: 'Online' }, { value: 'on_location', label: 'On location' }] as option, i}
          <label class="flex min-h-12 items-center gap-3 rounded-2xl border-2 border-grape/30 bg-mist px-4 font-bold cursor-pointer
            hover:border-grape/60 has-checked:border-grape has-checked:bg-white has-focus-visible:outline-3 has-focus-visible:outline-grape">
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
      <p class="col-span-2 notice {form.success ? 'notice-success' : 'notice-error'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
    {/if}

    <button class="btn btn-primary col-span-2 mt-2" type="submit">Create account</button>
  </form>

  <p class="mt-6 text-muted">
    Already have an account? <a href="/" class="font-extrabold text-grape underline underline-offset-4">Sign in</a>
  </p>
</AuthLayout>
