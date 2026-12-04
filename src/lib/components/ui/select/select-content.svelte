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

<SelectPrimitive.Portal>
	<SelectPrimitive.Content
		sideOffset={4}
		class="z-50 max-h-72 min-w-[11rem] overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl {className}"
	>
		<SelectPrimitive.Viewport class="space-y-0.5">
			{@render children()}
		</SelectPrimitive.Viewport>
	</SelectPrimitive.Content>
</SelectPrimitive.Portal>
