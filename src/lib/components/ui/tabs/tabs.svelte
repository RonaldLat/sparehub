<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let {
		value = $bindable(''),
		onValueChange,
		class: className = '',
		children
	}: {
		value?: string;
		onValueChange?: (val: string) => void;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<TabsPrimitive.Root bind:value {onValueChange} class={className}>
	{@render children()}
</TabsPrimitive.Root>
