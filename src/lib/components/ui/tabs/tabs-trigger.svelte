<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let {
		value,
		class: className = '',
		children
	}: {
		value: string;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<TabsPrimitive.Trigger
	{value}
	class="inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs hover:text-slate-900 {className}"
>
	{@render children()}
</TabsPrimitive.Trigger>
