<script lang="ts">
	import { Select as SelectPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let {
		class: className = '',
		children
	}: {
		class?: string;
		children: Snippet;
	} = $props();
</script>

<SelectPrimitive.Trigger
	class="inline-flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 cursor-pointer sm:w-auto sm:text-sm {className}"
>
	<span class="truncate">{@render children()}</span>
	<iconify-icon icon="lucide:chevrons-up-down" width="14" height="14" class="shrink-0 text-slate-400" aria-hidden="true"></iconify-icon>
</SelectPrimitive.Trigger>
