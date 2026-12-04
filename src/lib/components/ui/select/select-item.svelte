<script lang="ts">
	import { Select as SelectPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let {
		value,
		label,
		class: className = '',
		children: itemChildren
	}: {
		value: string;
		label?: string;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<SelectPrimitive.Item
	{value}
	{label}
	class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 select-none outline-none cursor-pointer data-[highlighted]:bg-slate-100 data-[highlighted]:text-slate-900 data-[selected]:bg-orange-50 data-[selected]:font-semibold data-[selected]:text-accent-dark {className}"
>
	{#snippet children({ selected })}
		<span>{@render itemChildren()}</span>
		{#if selected}
			<iconify-icon icon="lucide:check" width="14" height="14" class="text-accent" aria-hidden="true"></iconify-icon>
		{/if}
	{/snippet}
</SelectPrimitive.Item>
