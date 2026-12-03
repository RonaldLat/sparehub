<script lang="ts">
	import StorefrontHome from '#lib/components/StorefrontHome.svelte';

	let { data } = $props();
</script>

<StorefrontHome business={data.business} categories={data.categories} featured={data.featured} />
