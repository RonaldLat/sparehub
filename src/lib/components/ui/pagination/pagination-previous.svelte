<script lang="ts">
	import PaginationLink from './pagination-link.svelte';

	let {
		disabled = false,
		href,
		class: className = '',
		onclick
	}: {
		disabled?: boolean;
		href?: string;
		class?: string;
		onclick?: (e: MouseEvent) => void;
	} = $props();
</script>

<PaginationLink
	{disabled}
	{href}
	{onclick}
	class="gap-1 px-3 {className}"
>
	<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
		<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
	</svg>
	<span class="hidden sm:inline">Previous</span>
</PaginationLink>
