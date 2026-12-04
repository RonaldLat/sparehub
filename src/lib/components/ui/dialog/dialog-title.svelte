<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';

	let { class: className = '', children }: { class?: string; children: Snippet } = $props();
</script>

<DialogPrimitive.Title class="text-lg font-extrabold tracking-tight text-slate-900 {className}">
	{@render children()}
</DialogPrimitive.Title>
