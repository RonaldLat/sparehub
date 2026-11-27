<script lang="ts">
	let { data } = $props();

	const icons: Record<string, string> = {
		engine: '⚙️', electrical: '⚡', suspension: '🔩', brakes: '🛑',
		body: '🚗', transmission: '⛓️', filters: '🌀', lubricants: '🛢️'
	};
</script>

<svelte:head>
	<title>Categories — SpareHub</title>
	<meta name="description" content="Browse auto spare parts by category — engine, electrical, suspension, brakes, body, transmission, filters, and lubricants." />
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
		<h1 class="text-3xl font-bold tracking-tight sm:text-4xl">Part Categories</h1>
		<p class="mt-2 text-slate-400">Browse by category to find exactly what you need.</p>
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
		{#each data.categories as cat}
			<a href="/parts?category={cat.slug}" class="card group flex flex-col items-center px-6 py-10 text-center">
				<span class="mb-4 text-5xl transition-transform group-hover:scale-110">{icons[cat.slug] ?? '📦'}</span>
				<h2 class="mb-1 text-lg font-bold group-hover:text-accent">{cat.name}</h2>
				{#if cat.description}
					<p class="mb-3 text-sm text-slate-500">{cat.description}</p>
				{/if}
				<span class="mt-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
					{cat.productCount} part{cat.productCount === 1 ? '' : 's'}
				</span>
			</a>
		{/each}
	</div>
</div>
