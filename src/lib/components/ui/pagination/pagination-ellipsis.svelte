<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<span
	aria-hidden="true"
	data-slot="pagination-ellipsis"
	class="flex h-9 w-9 items-center justify-center text-slate-400 {className}"
>
	<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
		<circle cx="12" cy="12" r="1" fill="currentColor" />
		<circle cx="19" cy="12" r="1" fill="currentColor" />
		<circle cx="5" cy="12" r="1" fill="currentColor" />
	</svg>
	<span class="sr-only">More pages</span>
</span>
