<script lang="ts">
	import { formatKES } from '#lib/utils/pricing.ts';

	let { data } = $props();

	const statusBadges: Record<string, string> = {
		pending: 'bg-amber/15 text-amber-800 border-amber/30',
		processing: 'bg-blue-50 text-blue-700 border-blue-200',
		shipped: 'bg-purple-50 text-purple-700 border-purple-200',
		delivered: 'bg-green-50 text-green-700 border-green-200',
		cancelled: 'bg-red-50 text-red-700 border-red-200'
	};

	function formatDate(d: Date | string | null) {
		if (!d) return '—';
		return new Date(d).toLocaleDateString('en-KE', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>My Orders — {data.business.name}</title>
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
		<h1 class="text-3xl font-bold tracking-tight">My Orders</h1>
		<p class="mt-1 text-slate-400">Track your spare parts orders and delivery status.</p>
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	{#if data.orders.length === 0}
		<div class="card px-6 py-16 text-center">
			<h2 class="text-xl font-bold text-slate-900">No orders yet</h2>
			<p class="mt-2 text-sm text-slate-500">When you place an order, it will appear here.</p>
			<a href="/parts" class="btn-primary mt-6 text-sm">Browse Parts</a>
		</div>
	{:else}
		<div class="space-y-5">
			{#each data.orders as ord}
				<div class="card overflow-hidden">
					<div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4">
						<div class="flex flex-wrap items-center gap-4 text-sm">
							<span class="font-extrabold text-slate-900">Order #{ord.id}</span>
							<span class="text-slate-500">Placed {formatDate(ord.createdAt)}</span>
							<span class="capitalize text-slate-600">{ord.fulfillmentType.replace('_', ' ')}</span>
						</div>
						<div class="flex items-center gap-3">
							<span class="rounded-full border px-3 py-0.5 text-xs font-bold uppercase {statusBadges[ord.status ?? 'pending'] ?? 'bg-slate-100 text-slate-700'}">
								{ord.status ?? 'pending'}
							</span>
							<span class="text-base font-extrabold text-accent">{formatKES(ord.total)}</span>
						</div>
					</div>

					<div class="p-5">
						{#if ord.deliveryAddress}
							<p class="mb-3 text-xs text-slate-500">
								<span class="font-semibold text-slate-700">Delivery address:</span> {ord.deliveryAddress}
							</p>
						{:else if ord.pickupLocation}
							<p class="mb-3 text-xs text-slate-500">
								<span class="font-semibold text-slate-700">Pickup:</span> {ord.pickupLocation}
							</p>
						{/if}

						<ul class="divide-y divide-slate-100 text-sm">
							{#each ord.items as item}
								<li class="flex flex-wrap items-center justify-between gap-2 py-2.5">
									<div>
										<a href="/parts/{item.productSlug}" class="font-semibold text-slate-900 hover:text-accent">
											{item.productName}
										</a>
										{#if item.sku}
											<span class="ml-2 font-mono text-xs text-slate-400">({item.sku})</span>
										{/if}
										{#if item.notes}
											<p class="text-xs text-slate-500">{item.notes}</p>
										{/if}
									</div>
									<div class="text-right">
										<span class="text-slate-500">{item.quantity} × {formatKES(item.price)}</span>
										<span class="ml-3 font-bold text-slate-900">{formatKES(item.quantity * item.price)}</span>
									</div>
								</li>
							{/each}
						</ul>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
