<script lang="ts">
	import { cartStore } from '#lib/stores/cart.svelte.ts';
	import { formatKES } from '#lib/utils/pricing.ts';

	let { data } = $props();
	let cartOverride = $state<typeof data.cart | null>(null);
	const cart = $derived(cartOverride ?? data.cart);
	let busyItemId = $state<number | null>(null);
	let errorMsg = $state('');

	$effect(() => {
		cartOverride = null;
		cartStore.setCount(data.cart.itemCount);
	});

	async function updateQuantity(itemId: number, nextQty: number) {
		busyItemId = itemId;
		errorMsg = '';
		try {
			const res = await fetch(`/api/cart/remove/${itemId}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ quantity: nextQty })
			});
			const payload = await res.json();
			if (!res.ok) {
				errorMsg = payload.error || 'Could not update quantity.';
				return;
			}
			cartOverride = payload;
			cartStore.setCount(payload.itemCount);
		} catch {
			errorMsg = 'Network error updating cart.';
		} finally {
			busyItemId = null;
		}
	}

	async function removeItem(itemId: number) {
		busyItemId = itemId;
		errorMsg = '';
		try {
			const res = await fetch(`/api/cart/remove/${itemId}`, {
				method: 'DELETE'
			});
			const payload = await res.json();
			if (!res.ok) {
				errorMsg = payload.error || 'Could not remove item.';
				return;
			}
			cartOverride = payload;
			cartStore.setCount(payload.itemCount);
		} catch {
			errorMsg = 'Network error removing item.';
		} finally {
			busyItemId = null;
		}
	}
</script>

<svelte:head>
	<title>Your Cart — {data.business.name}</title>
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
		<h1 class="text-3xl font-bold tracking-tight">Shopping Cart</h1>
		<p class="mt-1 text-slate-400">
			{cart.itemCount} item{cart.itemCount === 1 ? '' : 's'} ready for checkout
		</p>
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	{#if errorMsg}
		<div role="alert" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
			{errorMsg}
		</div>
	{/if}

	{#if cart.items.length === 0}
		<div class="card flex flex-col items-center justify-center px-6 py-16 text-center">
			<svg class="mb-4 h-16 w-16 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.2">
				<path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
			</svg>
			<h2 class="text-xl font-bold text-slate-900">Your cart is empty</h2>
			<p class="mt-2 max-w-md text-sm text-slate-500">
				Browse our catalog of genuine and aftermarket spare parts to get started.
			</p>
			<a href="/parts" class="btn-primary mt-6 text-sm">Browse Parts</a>
		</div>
	{:else}
		<div class="grid grid-cols-1 gap-8 lg:grid-cols-3">
			<!-- Cart items -->
			<div class="space-y-4 lg:col-span-2">
				{#each cart.items as item (item.id)}
					<div class="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
						<a href="/parts/{item.slug}" class="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
							{#if item.image}
								<img src={item.image} alt={item.name} class="h-full w-full object-cover" />
							{:else}
								<div class="flex h-full items-center justify-center text-slate-300">
									<svg class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
										<path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
									</svg>
								</div>
							{/if}
						</a>

						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								{#if item.brand}
									<span class="rounded bg-navy-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">{item.brand}</span>
								{/if}
								{#if item.variantLabel}
									<span class="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{item.variantLabel}</span>
								{/if}
							</div>
							<a href="/parts/{item.slug}" class="mt-1 block text-base font-bold text-slate-900 hover:text-accent">
								{item.name}
							</a>
							{#if item.sku}
								<p class="font-mono text-xs text-slate-400">SKU: {item.sku}</p>
							{/if}
							<p class="mt-1 text-sm font-semibold text-accent">{formatKES(item.unitPrice)} each</p>
						</div>

						<div class="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
							<div class="flex items-center rounded-lg border border-slate-300">
								<button
									type="button"
									disabled={busyItemId === item.id}
									onclick={() => updateQuantity(item.id, item.quantity - 1)}
									aria-label="Decrease quantity"
									class="px-3 py-1.5 text-sm font-bold text-slate-600 transition hover:text-accent disabled:opacity-40"
								>−</button>
								<span class="min-w-[2rem] text-center text-sm font-bold">{item.quantity}</span>
								<button
									type="button"
									disabled={busyItemId === item.id || item.quantity >= item.stock}
									onclick={() => updateQuantity(item.id, item.quantity + 1)}
									aria-label="Increase quantity"
									class="px-3 py-1.5 text-sm font-bold text-slate-600 transition hover:text-accent disabled:opacity-40"
								>+</button>
							</div>

							<div class="flex items-center gap-3">
								<span class="text-base font-extrabold text-slate-900">{formatKES(item.lineTotal)}</span>
								<button
									type="button"
									disabled={busyItemId === item.id}
									onclick={() => removeItem(item.id)}
									aria-label="Remove {item.name}"
									class="text-xs font-semibold text-red-600 hover:underline disabled:opacity-40"
								>
									Remove
								</button>
							</div>
						</div>
					</div>
				{/each}
			</div>

			<!-- Summary -->
			<div class="lg:col-span-1">
				<div class="card sticky top-24 p-6">
					<h2 class="text-lg font-bold text-slate-900">Order Summary</h2>
					<dl class="mt-4 space-y-3 border-t border-slate-200 pt-4 text-sm">
						<div class="flex justify-between">
							<dt class="text-slate-500">Items ({cart.itemCount})</dt>
							<dd class="font-semibold text-slate-900">{formatKES(cart.subtotal)}</dd>
						</div>
						<div class="flex justify-between">
							<dt class="text-slate-500">Delivery</dt>
							<dd class="text-slate-600">Calculated at checkout</dd>
						</div>
						<div class="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold">
							<dt>Subtotal</dt>
							<dd class="text-accent">{formatKES(cart.subtotal)}</dd>
						</div>
					</dl>

					<a href="/checkout" class="btn-primary mt-6 w-full justify-center py-3">
						Proceed to Checkout
					</a>
					<a href="/parts" class="mt-3 block text-center text-sm font-medium text-slate-500 hover:text-accent">
						Continue Shopping
					</a>
				</div>
			</div>
		</div>
	{/if}
</div>
