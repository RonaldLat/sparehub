<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		class: className = '',
		children
	}: {
		class?: string;
		children: Snippet;
	} = $props();
</script>

<ul data-slot="pagination-content" class="flex flex-row items-center gap-1 {className}">
	{@render children()}
</ul>
