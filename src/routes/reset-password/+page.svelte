<script lang="ts">
	import { enhance } from '$app/forms';
	import PasswordInput from '#lib/components/PasswordInput.svelte';

	let { data, form } = $props();
	let loading = $state(false);
</script>

<svelte:head>
	<title>Set New Password — {data.business.name}</title>
</svelte:head>

<div class="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
	<div class="card p-6 sm:p-8">
		<div class="mb-6 text-center">
			<span class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 font-display text-lg font-bold text-accent">
				{data.business.name.slice(0, 2).toUpperCase()}
			</span>
			<h1 class="text-2xl font-extrabold tracking-tight text-slate-900">Set new password</h1>
			<p class="mt-1 text-sm text-slate-500">Choose a strong password for your account.</p>
		</div>

		{#if form?.resetSuccess}
			<div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center text-sm text-emerald-800">
				<p class="font-semibold">Your password has been updated.</p>
				<p class="mt-1 text-xs text-emerald-700">You can now sign in with your new password.</p>
				<a href="/login" class="btn-primary mt-4 w-full justify-center py-2.5 text-sm">
					Sign In Now →
				</a>
			</div>
		{:else if data.invalidToken}
			<div role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
				<p class="font-semibold">This password reset link is invalid or has expired.</p>
				<a href="/forgot-password" class="btn-primary mt-4 w-full justify-center py-2.5 text-sm">
					Request a New Reset Link
				</a>
			</div>
		{:else}
			{#if form?.message}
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
				<input type="hidden" name="token" value={data.token} />

				<div>
					<label for="newPassword" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						New Password (min 8 characters)
					</label>
					<PasswordInput
						id="newPassword"
						name="newPassword"
						required
						minlength={8}
						autocomplete="new-password"
					/>
				</div>

				<div>
					<label for="confirmPassword" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Confirm Password
					</label>
					<PasswordInput
						id="confirmPassword"
						name="confirmPassword"
						required
						minlength={8}
						autocomplete="new-password"
					/>
				</div>

				<button type="submit" disabled={loading} class="btn-primary w-full justify-center py-3 disabled:opacity-60">
					{loading ? 'Updating password…' : 'Update Password'}
				</button>
			</form>
		{/if}
	</div>
</div>
