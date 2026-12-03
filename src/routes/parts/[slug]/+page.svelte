<script lang="ts">
	import { cartStore } from '#lib/stores/cart.svelte.ts';
	import { formatKES, getEffectivePrice } from '#lib/utils/pricing.ts';

	let { data } = $props();
	let quantity = $state(1);
	let selectedVariantId = $state<number | null>(null);

	$effect(() => {
		const defaultVariant =
			data.variants.find((v) => v.isDefault) ?? data.variants[0] ?? null;
		selectedVariantId = defaultVariant ? defaultVariant.id : null;
		quantity = 1;
	});

	const selectedVariant = $derived(
		data.variants.find((v) => v.id === selectedVariantId) ?? null
	);

	const basePrice = $derived(selectedVariant ? selectedVariant.price : data.part.price);
	const effectivePrice = $derived(getEffectivePrice(basePrice, data.part.discount));

	const models = $derived(
		data.part.compatibleModels
			? data.part.compatibleModels.split(',').map((m: string) => m.trim())
			: []
	);
</script>

<svelte:head>
	<title>{data.part.name} — {data.business.name}</title>
	<meta name="description" content={data.part.description} />
</svelte:head>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
	<!-- Breadcrumb -->
	<nav class="mb-6 flex items-center gap-2 text-sm text-slate-500">
		<a href="/" class="transition hover:text-accent">Home</a>
		<span>/</span>
		<a href="/parts" class="transition hover:text-accent">Parts</a>
		<span>/</span>
		{#if data.category}
			<a href="/categories/{data.category.slug}" class="transition hover:text-accent">{data.category.name}</a>
			<span>/</span>
		{/if}
		<span class="font-medium text-slate-900">{data.part.name}</span>
	</nav>

	<div class="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
		<!-- Image -->
		<div class="relative aspect-square overflow-hidden rounded-2xl bg-slate-100">
			{#if data.part.image}
				<img src={data.part.image} alt={data.part.name} class="h-full w-full object-cover" />
			{:else}
				<div class="flex h-full items-center justify-center">
					<svg class="h-24 w-24 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
						<path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
					</svg>
				</div>
			{/if}
			{#if data.part.isNew}
				<span class="absolute top-4 left-4 rounded-lg bg-accent px-3 py-1 text-xs font-bold uppercase text-white">New</span>
			{/if}
		</div>

		<!-- Details -->
		<div>
			<div class="mb-2 flex flex-wrap items-center gap-2">
				{#if data.part.brand}
					<span class="rounded-md bg-navy-900 px-3 py-1 text-xs font-bold uppercase text-white">{data.part.brand}</span>
				{/if}
				{#if data.category}
					<a href="/categories/{data.category.slug}" class="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-accent hover:text-accent">
						{data.category.name}
					</a>
				{/if}
				{#if data.part.isSpecialOrder}
					<span class="rounded-md bg-amber/15 px-3 py-1 text-xs font-semibold text-amber-800">Special Order</span>
				{/if}
			</div>

			<h1 class="mb-2 text-2xl font-bold tracking-tight sm:text-3xl">{data.part.name}</h1>

			<div class="mb-4 flex flex-wrap gap-4 font-mono text-xs text-slate-400">
				{#if data.part.sku}
					<span>SKU: {data.part.sku}</span>
				{/if}
				{#if data.part.oemNumber}
					<span>OEM: {data.part.oemNumber}</span>
				{/if}
			</div>

			<div class="mb-6 flex items-baseline gap-3">
				<span class="text-3xl font-extrabold text-accent">{formatKES(effectivePrice)}</span>
				{#if data.part.discount && data.part.discount > 0}
					<span class="text-base text-slate-400 line-through">{formatKES(basePrice)}</span>
					<span class="rounded bg-red-100 px-2 py-0.5 text-sm font-semibold text-red-600">-{data.part.discount}% OFF</span>
				{/if}
			</div>

			<p class="mb-6 leading-relaxed text-slate-600">{data.part.description}</p>

			<!-- Variants -->
			{#if data.variants.length > 0}
				<div class="mb-6">
					<h2 class="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
						Select {data.part.variantType && data.part.variantType !== 'single' ? data.part.variantType : 'Option'}
					</h2>
					<div class="flex flex-wrap gap-2">
						{#each data.variants as v}
							<button
								type="button"
								onclick={() => (selectedVariantId = v.id)}
								class="rounded-lg border px-3.5 py-2 text-sm font-semibold transition {selectedVariantId === v.id ? 'border-accent bg-accent/10 text-accent' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'}"
							>
								<span>{v.label}</span>
								<span class="ml-1.5 text-xs font-normal text-slate-500">
									({formatKES(getEffectivePrice(v.price, data.part.discount))})
								</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Stock & Condition -->
			<div class="mb-6 flex flex-wrap gap-4 text-sm">
				<div class="flex items-center gap-2">
					{#if data.part.stock > 0}
						<span class="h-2.5 w-2.5 rounded-full bg-green-500"></span>
						<span class="font-semibold text-green-700">In Stock ({data.part.stock})</span>
					{:else}
						<span class="h-2.5 w-2.5 rounded-full bg-red-500"></span>
						<span class="font-semibold text-red-600">Out of Stock</span>
					{/if}
				</div>
				<div class="text-slate-500">Condition: <span class="font-semibold capitalize text-slate-700">{data.part.condition ?? 'New'}</span></div>
				{#if data.part.leadTimeDays}
					<div class="text-slate-500">Dispatch: <span class="font-semibold text-slate-700">{data.part.leadTimeDays} day{data.part.leadTimeDays === 1 ? '' : 's'}</span></div>
				{/if}
			</div>

			<!-- Compatible Models -->
			{#if models.length > 0}
				<div class="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
					<h3 class="mb-2 text-sm font-bold">Compatible Models</h3>
					<div class="flex flex-wrap gap-2">
						{#each models as model}
							<span class="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700">{model}</span>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Vehicle Types -->
			{#if data.vehicleTypes.length > 0}
				<div class="mb-6">
					<h3 class="mb-2 text-sm font-bold text-slate-500">Vehicle Types</h3>
					<div class="flex flex-wrap gap-2">
						{#each data.vehicleTypes as vt}
							<a href="/parts?vehicleType={vt.slug}" class="rounded-full bg-navy-900/10 px-3 py-1 text-xs font-semibold text-navy-800 transition hover:bg-accent/15 hover:text-accent">
								{vt.name}
							</a>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Add to Cart -->
			<div class="flex items-center gap-4">
				<div class="flex items-center rounded-lg border border-slate-300">
					<button
						type="button"
						onclick={() => (quantity = Math.max(1, quantity - 1))}
						aria-label="Decrease quantity"
						class="px-3 py-2 text-lg font-bold text-slate-500 transition hover:text-accent"
					>−</button>
					<span class="min-w-[2.5rem] text-center font-bold">{quantity}</span>
					<button
						type="button"
						onclick={() => (quantity = Math.min(Math.max(1, data.part.stock), quantity + 1))}
						aria-label="Increase quantity"
						class="px-3 py-2 text-lg font-bold text-slate-500 transition hover:text-accent"
					>+</button>
				</div>
				<button
					type="button"
					onclick={() => cartStore.add(data.part.id, quantity, selectedVariantId)}
					class="btn-primary flex-1 justify-center py-3 disabled:cursor-not-allowed disabled:opacity-50"
					disabled={data.part.stock <= 0 || cartStore.busyProductId === data.part.id}
				>
					{#if data.part.stock <= 0}
						Out of Stock
					{:else if cartStore.busyProductId === data.part.id}
						Adding to Cart…
					{:else}
						Add to Cart — {formatKES(effectivePrice * quantity)}
					{/if}
				</button>
			</div>
		</div>
	</div>

	<!-- Related Parts -->
	{#if data.related.length > 0}
		<section class="mt-16">
			<h2 class="mb-6 text-2xl font-bold">Related Parts</h2>
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
				{#each data.related as part}
					<a href="/parts/{part.slug}" class="card group flex flex-col overflow-hidden">
						<div class="aspect-square w-full bg-slate-100">
							{#if part.image}
								<img src={part.image} alt={part.name} class="h-full w-full object-cover transition group-hover:scale-105" />
							{:else}
								<div class="flex h-full items-center justify-center text-slate-300">
									<svg class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
								</div>
							{/if}
						</div>
						<div class="p-3">
							{#if part.brand}
								<span class="mb-1 inline-block rounded bg-navy-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">{part.brand}</span>
							{/if}
							<h3 class="text-sm font-bold leading-tight group-hover:text-accent">{part.name}</h3>
							<p class="mt-1 text-sm font-extrabold text-accent">{formatKES(part.price)}</p>
						</div>
					</a>
				{/each}
			</div>
		</section>
	{/if}
</div>
