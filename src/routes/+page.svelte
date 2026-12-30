<script>
  import { supabase } from '$lib/supabaseClient';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { fly } from 'svelte/transition';


  let email = $state('');
  let password = $state('');
  // The auth callback sends people here with ?error=link when a link fails.
  let errorMessage = $state(
    page.url.searchParams.get('error') === 'link'
      ? "That sign-in link didn't work. If you've already confirmed your email, sign in below."
      : ''
  );
  let loading = $state(false);

  /** @param {SubmitEvent} event */
  const signIn = async (event) => {
    event.preventDefault();
    errorMessage = '';
    loading = true;
    const { data: { user }, error: err } = await supabase.auth.signInWithPassword({ email, password });
    loading = false;
    if (err || !user) {
      errorMessage = err?.message ?? 'Could not sign in. Please try again.';
      return;
    }
    const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
    goto(profile?.role === 'tutor' ? '/tutor' : '/book');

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

<main class="min-h-dvh grid place-items-center bg-gradient-to-br from-white via-blue-100 to-blue-400 px-5 py-8">
  <div class="w-[min(1100px,90vw)] grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] rounded-3xl overflow-hidden bg-white/30 backdrop-blur-xl border border-white/40 shadow-[0_30px_80px_rgba(30,64,175,0.25)]">
    <section
      class="relative p-7 text-slate-900 bg-white/20 backdrop-blur-md hidden lg:block"
    >
      <h2 
      in:fly={{ y: 40, duration: 700, delay: 100 }}
      class="mt-20 font-extrabold text-center text-5xl lg:text-9xl font-semibold text-blue-300">
      Book. Learn. Grow.
      </h2>
  
      
    </section>

    <section class="p-12 bg-white/70 backdrop-blur-md text-slate-900 flex items-center justify-center">
      <form class="flex flex-col gap-3 w-full max-w-sm" onsubmit={signIn}>
        <label class="text-sm font-medium text-slate-700" for="email">Email</label>
        <input
          id="email"
          class="w-full px-3 py-2 rounded bg-white/70 text-black border border-blue-200 rounded-md"
          type="email"
          name="email"
          placeholder="Enter your email"
          bind:value={email}
        />
        <label class="text-sm font-medium text-slate-700" for="password">Password</label>
        <input
          id="password"
          class="w-full px-3 py-2 rounded bg-white/70 text-black border border-blue-200 rounded-md"
          type="password"
          name="password"
          placeholder="Enter your password"
          bind:value={password}
        />
        <div class="w-full max-w-sm flex flex-col gap-3">
        <button class="w-full py-2.5 rounded-md bg-blue-500 text-white disabled:opacity-50 disabled:cursor-not-allowed" type="submit" disabled={loading || !email || !password}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
        {#if errorMessage}
          <p class="text-sm text-red-600">{errorMessage}</p>
        {/if}
        <button class="w-full py-2.5 rounded-md bg-blue-500 text-white" type="button" onclick={signInWithGoogle}>
          Sign in with Google
        </button>
        <a href="/signup" class="text-sm text-blue-500">First time? Sign up</a>
      </div>
      </form>

    </section>
  </div>
</main>
