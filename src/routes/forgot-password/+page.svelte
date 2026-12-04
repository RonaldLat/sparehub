<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form } = $props();
	let loading = $state(false);
</script>

<svelte:head>
	<title>Forgot Password — {data.business.name}</title>
</svelte:head>

<div class="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
	<div class="card p-6 sm:p-8">
		<div class="mb-6 text-center">
			<span class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 font-display text-lg font-bold text-accent">
				{data.business.name.slice(0, 2).toUpperCase()}
			</span>
			<h1 class="text-2xl font-extrabold tracking-tight text-slate-900">Reset your password</h1>
			<p class="mt-1 text-sm text-slate-500">
				Enter your account email and we'll send you a reset link.
			</p>
		</div>

		{#if form?.sent}
			<div class="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
				<p class="font-medium">{form.message}</p>
				{#if form.devResetUrl}
					<div class="mt-3 border-t border-emerald-200 pt-2.5">
						<span class="block text-[11px] font-bold uppercase tracking-wider text-emerald-700">
							Dev Reset Link:
						</span>
						<a
							href={form.devResetUrl}
							class="mt-1 block font-mono text-xs break-all text-accent underline"
						>
							{form.devResetUrl}
						</a>
					</div>
				{/if}
			</div>
		{:else if form?.message}
			<div role="alert" class="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
				{form.message}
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
					class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
				/>
			</div>

			<button type="submit" disabled={loading} class="btn-primary w-full justify-center py-3 disabled:opacity-60">
				{loading ? 'Sending link…' : 'Send Reset Link'}
			</button>
		</form>

		<p class="mt-6 text-center text-sm text-slate-500">
			Remembered your password?
			<a href="/login" class="font-semibold text-accent hover:underline">Back to Sign In</a>
		</p>
	</div>
</div>
