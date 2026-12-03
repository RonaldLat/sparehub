<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		page,
		isActive = false,
		disabled = false,
		href,
		class: className = '',
		onclick,
		children
	}: {
		page?: number;
		isActive?: boolean;
		disabled?: boolean;
		href?: string;
		class?: string;
		onclick?: (e: MouseEvent) => void;
		children?: Snippet;
	} = $props();

	const classes = $derived(
		`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-medium transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
			isActive
				? 'border border-accent bg-accent text-white font-semibold shadow-xs'
				: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
		} ${disabled ? 'pointer-events-none opacity-45' : ''} ${className}`
	);
</script>

{#if href && !disabled}
	<a
		{href}
		aria-current={isActive ? 'page' : undefined}
		data-slot="pagination-link"
		data-active={isActive}
		{onclick}
		class={classes}
	>
		{#if children}
			{@render children()}
		{:else if page !== undefined}
			{page}
		{/if}
	</a>
{:else}
	<button
		type="button"
		{disabled}
		aria-current={isActive ? 'page' : undefined}
		data-slot="pagination-link"
		data-active={isActive}
		{onclick}
		class={classes}
	>
		{#if children}
			{@render children()}
		{:else if page !== undefined}
			{page}
		{/if}
	</button>
{/if}
