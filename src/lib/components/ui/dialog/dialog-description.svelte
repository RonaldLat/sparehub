<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let { class: className = '', children }: { class?: string; children: Snippet } = $props();
</script>

<DialogPrimitive.Description class="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm {className}">
	{@render children()}
</DialogPrimitive.Description>
