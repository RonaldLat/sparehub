<script lang="ts">
	import { goto } from '$app/navigation';
	import * as Pagination from '#lib/components/ui/pagination/index.ts';
	import { cartStore } from '#lib/stores/cart.svelte.ts';
	import { formatKES, getEffectivePrice } from '#lib/utils/pricing.ts';

	let { data } = $props();
	let search = $state('');
	let selectedCategory = $state('');
	let selectedBrand = $state('');
	let selectedVehicleType = $state('');

	$effect(() => {
		search = data.filters.search;
		selectedCategory = data.filters.category;
		selectedBrand = data.filters.brand;
		selectedVehicleType = data.filters.vehicleType;
	});

	function pageHref(targetPage: number) {
		const params = new URLSearchParams();
		if (data.filters.search) params.set('q', data.filters.search);
		if (data.filters.category) params.set('category', data.filters.category);
		if (data.filters.brand) params.set('brand', data.filters.brand);
		if (data.filters.vehicleType) params.set('vehicleType', data.filters.vehicleType);
		if (targetPage > 1) params.set('page', String(targetPage));
		const qs = params.toString();
		return qs ? `/parts?${qs}` : '/parts';
	}
</script>

<svelte:head>
	<title>Parts Catalog — SpareHub</title>
	<meta name="description" content="Browse our full catalog of genuine and aftermarket auto spare parts. Filter by category, vehicle type, brand, or search by name or SKU." />
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
		<h1 class="text-3xl font-bold tracking-tight sm:text-4xl">Parts Catalog</h1>
		<p class="mt-2 text-slate-400">
			Showing {data.products.length} of {data.pagination.total} spare part{data.pagination.total === 1 ? '' : 's'}.
		</p>
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	<!-- Filters -->
	<form method="GET" class="mb-8 flex flex-wrap items-end gap-3">
		<div class="min-w-[200px] flex-1">
			<label for="search" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Search</label>
			<input
				id="search"
				name="q"
				type="search"
				bind:value={search}
				placeholder="Name, SKU, OEM or vehicle model..."
				class="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm transition focus:border-accent focus:ring-2 focus:ring-accent/20"
			/>
		</div>
		<div>
			<label for="cat" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Category</label>
			<select id="cat" name="category" bind:value={selectedCategory} class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm">
				<option value="">All Categories</option>
				{#each data.categories as cat}
					<option value={cat.slug}>{cat.name}</option>
				{/each}
			</select>
		</div>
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
		{#if data.filters.search || data.filters.category || data.filters.brand || data.filters.vehicleType}
			<a href="/parts" class="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100">
				Clear
			</a>
		{/if}
	</form>

	<!-- Product Grid -->
	{#if data.products.length > 0}
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
			{#each data.products as part}
				<div class="card group flex flex-col overflow-hidden">
					<!-- Image -->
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
					<!-- Details -->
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
							<div>
								<span class="block text-base font-extrabold text-accent sm:text-lg">
									{formatKES(getEffectivePrice(part.price, part.discount))}
								</span>
								{#if part.stock > 0}
									<span class="text-[10px] font-semibold text-green-600">In Stock ({part.stock})</span>
								{:else}
									<span class="text-[10px] font-semibold text-red-500">Out of Stock</span>
								{/if}
							</div>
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
		{#if data.pagination.totalPages > 1}
			<div class="mt-10">
				<Pagination.Root
					count={data.pagination.total}
					perPage={data.pagination.pageSize}
					page={data.pagination.page}
					onPageChange={(nextPage) => goto(pageHref(nextPage))}
				>
					{#snippet children({ pages, currentPage, totalPages, setPage })}
						<Pagination.Content>
							<Pagination.Item>
								<Pagination.PrevButton
									disabled={currentPage <= 1}
									href={pageHref(Math.max(1, currentPage - 1))}
									onclick={(e) => {
										e.preventDefault();
										setPage(currentPage - 1);
									}}
								/>
							</Pagination.Item>

							{#each pages as p (p.key)}
								{#if p.type === 'ellipsis'}
									<Pagination.Item>
										<Pagination.Ellipsis />
									</Pagination.Item>
								{:else}
									<Pagination.Item>
										<Pagination.Link
											page={p.value}
											isActive={currentPage === p.value}
											href={pageHref(p.value)}
											onclick={(e) => {
												e.preventDefault();
												setPage(p.value);
											}}
										/>
									</Pagination.Item>
								{/if}
							{/each}

							<Pagination.Item>
								<Pagination.NextButton
									disabled={currentPage >= totalPages}
									href={pageHref(Math.min(totalPages, currentPage + 1))}
									onclick={(e) => {
										e.preventDefault();
										setPage(currentPage + 1);
									}}
								/>
							</Pagination.Item>
						</Pagination.Content>
					{/snippet}
				</Pagination.Root>
			</div>
		{/if}
	{:else}
		<div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-20 text-center">
			<svg class="mb-4 h-16 w-16 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
				<path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
			</svg>
			<h2 class="mb-2 text-xl font-semibold">No parts found</h2>
			<p class="text-slate-500">Try adjusting your search or filters.</p>
			<a href="/parts" class="btn-primary mt-6 text-sm">Clear Filters</a>
		</div>
	{/if}
</div>
