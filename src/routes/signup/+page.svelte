<script lang="ts">
	import { enhance } from '$app/forms';
	import { authClient } from '#lib/client/auth-client.ts';

	let { data, form } = $props();
	let loading = $state(false);
	let googleLoading = $state(false);
	let googleError = $state('');

	async function handleGoogleSignup() {
		googleLoading = true;
		googleError = '';
		try {
			await authClient.signIn.social({
				provider: 'google',
				callbackURL: data.redirectTo
			});
		} catch {
			googleError = 'Could not start Google sign-up. Please register with email.';
			googleLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Create Account — {data.business.name}</title>
</svelte:head>

<div class="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
	<div class="card p-6 sm:p-8">
		<div class="mb-6 text-center">
			<span class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-lg font-black text-accent">
				{data.business.name.slice(0, 2).toUpperCase()}
			</span>
			<h1 class="text-2xl font-extrabold tracking-tight text-slate-900">Create your account</h1>
			<p class="mt-1 text-sm text-slate-500">Order genuine auto parts with fast Nairobi delivery.</p>
		</div>

		{#if form?.message || googleError}
			<div role="alert" class="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
				{form?.message || googleError}
			</div>
		{/if}

		{#if data.hasGoogleAuth}
			<button
				type="button"
				onclick={handleGoogleSignup}
				disabled={googleLoading}
				class="mb-4 flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
			>
				<svg class="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
					<path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
					<path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
					<path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
					<path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
				</svg>
				{googleLoading ? 'Redirecting…' : 'Continue with Google'}
			</button>
			<div class="relative my-5 flex items-center">
				<div class="flex-grow border-t border-slate-200"></div>
				<span class="mx-3 text-xs font-medium uppercase text-slate-400">or</span>
				<div class="flex-grow border-t border-slate-200"></div>
			</div>
		{/if}

		<form
			method="POST"
			use:enhance={() => {
				loading = true;
				return async ({ update }) => {
					loading = false;
					await update();
				};
			}}
			class="space-y-4"
		>
			<input type="hidden" name="redirectTo" value={data.redirectTo} />

			<div>
				<label for="name" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
					Full Name
				</label>
				<input
					id="name"
					name="name"
					type="text"
					required
					autocomplete="name"
					value={form?.name ?? ''}
					placeholder="John Kamau"
					class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-accent focus:ring-2 focus:ring-accent/20"
				/>
			</div>

			<div>
				<label for="email" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
					Email address
				</label>
				<input
					id="email"
					name="email"
					type="email"
					required
					autocomplete="email"
					value={form?.email ?? ''}
					placeholder="you@example.com"
					class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-accent focus:ring-2 focus:ring-accent/20"
				/>
			</div>

			<div>
				<label for="phone" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
					Phone / WhatsApp (Optional)
				</label>
				<input
					id="phone"
					name="phone"
					type="tel"
					autocomplete="tel"
					value={form?.phone ?? ''}
					placeholder="+254 700 000 000"
					class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-accent focus:ring-2 focus:ring-accent/20"
				/>
			</div>

			<div>
				<label for="password" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
					Password (min 8 characters)
				</label>
				<input
					id="password"
					name="password"
					type="password"
					required
					minlength="8"
					autocomplete="new-password"
					placeholder="••••••••"
					class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-accent focus:ring-2 focus:ring-accent/20"
				/>
			</div>

			<button type="submit" disabled={loading} class="btn-primary w-full justify-center py-3 disabled:opacity-60">
				{loading ? 'Creating account…' : 'Create Account'}
			</button>
		</form>

		<p class="mt-6 text-center text-sm text-slate-500">
			Already have an account?
			<a href="/login?redirectTo={encodeURIComponent(data.redirectTo)}" class="font-semibold text-accent hover:underline">
				Sign in
			</a>
		</p>
	</div>
</div>
