<script lang="ts">
	import { cartStore } from '#lib/stores/cart.svelte.ts';
	import { formatKES, getEffectivePrice } from '#lib/utils/pricing.ts';

	let { data } = $props();
	let selectedVehicleType = $state('');
	let selectedBrand = $state('');

	$effect(() => {
		selectedVehicleType = data.filters.vehicleType;
		selectedBrand = data.filters.brand;
	});
</script>

<svelte:head>
	<title>{data.category.name} — {data.business.name}</title>
	<meta name="description" content={data.category.description ?? `Shop ${data.category.name} spare parts.`} />
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
		<nav class="mb-3 flex items-center gap-2 text-xs text-slate-400">
			<a href="/" class="hover:text-white">Home</a>
			<span>/</span>
			<a href="/categories" class="hover:text-white">Categories</a>
			<span>/</span>
			<span class="text-white">{data.category.name}</span>
		</nav>
		<h1 class="text-3xl font-bold tracking-tight sm:text-4xl">{data.category.name}</h1>
		{#if data.category.description}
			<p class="mt-2 max-w-2xl text-slate-300">{data.category.description}</p>
		{/if}
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<!-- Filters -->
	<form method="GET" class="mb-8 flex flex-wrap items-end gap-3">
		<div>
			<label for="vt" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Vehicle Type</label>
			<select id="vt" name="vehicleType" bind:value={selectedVehicleType} class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm">
				<option value="">All Vehicles</option>
				{#each data.vehicleTypes as vt}
					<option value={vt.slug}>{vt.name}</option>
				{/each}
			</select>
		</div>
		<div>
			<label for="brand" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Brand</label>
			<select id="brand" name="brand" bind:value={selectedBrand} class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm">
				<option value="">All Brands</option>
				{#each data.brands as b}
					<option value={b}>{b}</option>
				{/each}
			</select>
		</div>
		<button type="submit" class="btn-primary py-2.5 text-sm">Filter</button>
		{#if data.filters.vehicleType || data.filters.brand}
			<a href="/categories/{data.category.slug}" class="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100">
				Clear
			</a>
		{/if}
	</form>

	{#if data.parts.length > 0}
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
			{#each data.parts as part}
				<div class="card group flex flex-col overflow-hidden">
					<a href="/parts/{part.slug}" class="relative aspect-square w-full bg-slate-100">
						{#if part.image}
							<img src={part.image} alt={part.name} class="h-full w-full object-cover transition group-hover:scale-105" />
						{:else}
							<div class="flex h-full items-center justify-center text-slate-300">
								<svg class="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
									<path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
									<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
								</svg>
							</div>
						{/if}
						{#if part.isNew}
							<span class="absolute top-2 left-2 rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-white">New</span>
						{/if}
						{#if part.discount}
							<span class="absolute top-2 right-2 rounded-md bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">-{part.discount}%</span>
						{/if}
					</a>
					<div class="flex flex-1 flex-col p-3 sm:p-4">
						{#if part.brand}
							<span class="mb-1 w-fit rounded bg-navy-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">{part.brand}</span>
						{/if}
						<a href="/parts/{part.slug}" class="mb-1 text-sm font-bold leading-tight text-slate-900 group-hover:text-accent sm:text-base">
							{part.name}
						</a>
						{#if part.sku}
							<p class="mb-2 font-mono text-[10px] text-slate-400">SKU: {part.sku}</p>
						{/if}
						<div class="mt-auto flex items-center justify-between gap-2 pt-2">
							<span class="text-base font-extrabold text-accent sm:text-lg">
								{formatKES(getEffectivePrice(part.price, part.discount))}
							</span>
							<button
								type="button"
								disabled={part.stock <= 0 || cartStore.busyProductId === part.id}
								onclick={() => cartStore.add(part.id, 1)}
								class="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
							>
								{cartStore.busyProductId === part.id ? '…' : part.stock > 0 ? 'Add' : 'Out'}
							</button>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<div class="card flex flex-col items-center justify-center px-6 py-16 text-center">
			<h2 class="text-xl font-bold text-slate-900">No matching parts in {data.category.name}</h2>
			<p class="mt-2 text-sm text-slate-500">Try clearing filters or request a quote for custom sourcing.</p>
			<div class="mt-6 flex gap-3">
				<a href="/categories/{data.category.slug}" class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
					Reset Filters
				</a>
				<a href="/request-quote" class="btn-primary text-sm">Request a Quote</a>
			</div>
		</div>
	{/if}
</div>
