<script>
  import { APP_NAME } from '$lib/appName.js';
  import { supabase } from '$lib/supabaseClient';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { homePathFor } from '$lib/homePath.js';
  import AuthLayout from '$lib/component/AuthLayout.svelte';
  import { quickFade } from '$lib/fade.js';
  import studentPhoto from '$lib/assets/photos/student.webp';
  import teacherPhoto from '$lib/assets/photos/teacher.webp';

  let email = $state('');
  let password = $state('');
  // The auth callback sends people here with ?error=link when a link fails.
  let errorMessage = $state(
    page.url.searchParams.get('error') === 'link'
      ? "That link didn't work. It may have expired, or been opened in a different browser than the one you started in. You can try signing in, or ask for a new password below."
      : ''
  );
  let loading = $state(false);

  /** @param {SubmitEvent} event */
  const signIn = async (event) => {
    event.preventDefault();
    errorMessage = '';
    loading = true;
    const { data: { user }, error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err || !user) {
      loading = false;
      errorMessage = err?.message ?? 'Could not sign in. Please try again.';
      return;
    }
    const { data: profile } = await supabase
    .from('profiles')
    .select('role, tutor_request')
    .eq('id', user.id)
    .single();
    // Wait for the next page, so the button says "Signing in…" until it is there.
    await goto(homePathFor(profile));
    loading = false;

  };

  const signInWithGoogle = async () => {
    errorMessage = '';
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`
      }
    });
    if (err) errorMessage = err.message;
  };
</script>

<svelte:head>
  <title>Sign in · {APP_NAME}</title>
</svelte:head>

<AuthLayout heading="Book. Learn. Grow.">
  {#snippet photos()}
    <!-- Decorative, so alt is empty and screen readers skip them. -->
    <div class="flex shrink-0 items-end lg:w-full lg:max-w-[min(42rem,72vh)] lg:gap-6">
      <img src={studentPhoto} alt="" width="720" height="960"
        class="motion-safe:animate-pop w-20 h-28 sm:w-28 sm:h-36 lg:w-1/2 lg:h-auto lg:aspect-[3/4] lg:min-w-0 object-cover rounded-full bg-coral border-4 lg:border-8 border-coral" />
      <img src={teacherPhoto} alt="" width="720" height="960"
        class="motion-safe:animate-pop [animation-delay:120ms] -ml-5 lg:ml-0 w-20 h-24 sm:w-28 sm:h-32 lg:w-1/2 lg:h-auto lg:aspect-[5/6] lg:min-w-0 object-cover object-top rounded-3xl lg:rounded-[3rem] bg-sun border-4 lg:border-8 border-sun" />
    </div>
  {/snippet}

  <h2 class="text-3xl">Welcome back</h2>

  <form class="mt-6 flex flex-col gap-4" onsubmit={signIn}>
    <div>
      <label class="label" for="email">Email</label>
      <input id="email" class="field" type="email" name="email" autocomplete="email" bind:value={email} />
    </div>
    <div>
      <label class="label" for="password">Password</label>
      <input id="password" class="field" type="password" name="password" autocomplete="current-password" bind:value={password} />
      <a href="/forgot-password" class="mt-2 inline-block font-bold text-grape underline underline-offset-4">Forgot password?</a>
    </div>

    {#if errorMessage}
      <p transition:quickFade class="notice notice-error" role="alert">{errorMessage}</p>
    {/if}

    <button class="btn btn-primary mt-2" type="submit" disabled={loading || !email || !password}>
      {loading ? 'Signing in…' : 'Sign in'}
    </button>
    <button class="btn btn-outline" type="button" onclick={signInWithGoogle}>
      Sign in with Google
    </button>
  </form>

  <p class="mt-6 text-muted">
    First time here? <a href="/signup" class="font-extrabold text-grape underline underline-offset-4">Create an account</a>
  </p>
</AuthLayout>
