<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let {
		class: className = '',
		children
	}: {
		class?: string;
		children: Snippet;
	} = $props();
</script>

<TabsPrimitive.List
	class="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/90 p-1 text-slate-600 {className}"
>
	{@render children()}
</TabsPrimitive.List>
