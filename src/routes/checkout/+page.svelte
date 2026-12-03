<script lang="ts">
	import { goto } from '$app/navigation';
	import { cartStore } from '#lib/stores/cart.svelte.ts';
	import { formatKES, getFulfillmentFee, type FulfillmentMethod } from '#lib/utils/pricing.ts';

	let { data } = $props();

	let fulfillmentType = $state<FulfillmentMethod>('local_delivery');
	let deliveryAddress = $state('');
	let pickupLocation = $state('SpareHub Main Counter — Kirinyaga Road, Nairobi');
	let deliveryDate = $state('');
	let notes = $state('');
	let submitting = $state(false);
	let errorMsg = $state('');

	const deliveryFee = $derived(getFulfillmentFee(fulfillmentType, data.cart.subtotal));
	const total = $derived(data.cart.subtotal + deliveryFee);

	async function handleCheckout(event: SubmitEvent) {
		event.preventDefault();
		errorMsg = '';

		if (fulfillmentType !== 'pickup' && !deliveryAddress.trim()) {
			errorMsg = 'Please enter a delivery address.';
			return;
		}

		submitting = true;
		try {
			const res = await fetch('/api/orders', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					fulfillmentType,
					deliveryAddress,
					pickupLocation,
					deliveryDate: deliveryDate || null,
					notes
				})
			});

			const payload = await res.json();
			if (!res.ok) {
				errorMsg = payload.error || 'Could not place order.';
				return;
			}

			cartStore.setCount(0);
			cartStore.showToast(`Order #${payload.order.id} placed!`, 'success');
			await goto('/orders');
		} catch {
			errorMsg = 'Network error placing order. Please try again.';
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Checkout — {data.business.name}</title>
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
		<h1 class="text-3xl font-bold tracking-tight">Checkout</h1>
		<p class="mt-1 text-slate-400">Choose your delivery or pickup preference.</p>
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	{#if errorMsg}
		<div role="alert" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
			{errorMsg}
		</div>
	{/if}

	<form onsubmit={handleCheckout} class="grid grid-cols-1 gap-8 lg:grid-cols-3">
		<div class="space-y-6 lg:col-span-2">
			<!-- Fulfillment Method -->
			<div class="card p-6">
				<h2 class="mb-4 text-lg font-bold text-slate-900">1. Fulfillment Method</h2>
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<label class="cursor-pointer rounded-xl border p-4 transition {fulfillmentType === 'local_delivery' ? 'border-accent bg-accent/5 ring-2 ring-accent/20' : 'border-slate-200 hover:border-slate-300'}">
						<input type="radio" name="fulfillment" value="local_delivery" bind:group={fulfillmentType} class="sr-only" />
						<span class="block text-sm font-bold text-slate-900">Nairobi Delivery</span>
						<span class="mt-1 block text-xs text-slate-500">Same-day rider dispatch</span>
						<span class="mt-2 block text-xs font-bold text-accent">
							{data.cart.subtotal >= 5000 ? 'Free' : 'KES 300'}
						</span>
					</label>

					<label class="cursor-pointer rounded-xl border p-4 transition {fulfillmentType === 'shipping' ? 'border-accent bg-accent/5 ring-2 ring-accent/20' : 'border-slate-200 hover:border-slate-300'}">
						<input type="radio" name="fulfillment" value="shipping" bind:group={fulfillmentType} class="sr-only" />
						<span class="block text-sm font-bold text-slate-900">Countrywide Shipping</span>
						<span class="mt-1 block text-xs text-slate-500">Courier / parcel (2–3 days)</span>
						<span class="mt-2 block text-xs font-bold text-accent">
							{data.cart.subtotal >= 10000 ? 'Free' : 'KES 500'}
						</span>
					</label>

					<label class="cursor-pointer rounded-xl border p-4 transition {fulfillmentType === 'pickup' ? 'border-accent bg-accent/5 ring-2 ring-accent/20' : 'border-slate-200 hover:border-slate-300'}">
						<input type="radio" name="fulfillment" value="pickup" bind:group={fulfillmentType} class="sr-only" />
						<span class="block text-sm font-bold text-slate-900">Counter Pickup</span>
						<span class="mt-1 block text-xs text-slate-500">Collect from our shop</span>
						<span class="mt-2 block text-xs font-bold text-green-700">Free</span>
					</label>
				</div>
			</div>

			<!-- Address / Pickup details -->
			<div class="card p-6">
				<h2 class="mb-4 text-lg font-bold text-slate-900">2. Delivery & Contact Details</h2>
				<div class="space-y-4">
					{#if fulfillmentType === 'pickup'}
						<div>
							<label for="pickupLocation" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
								Pickup Location
							</label>
							<select
								id="pickupLocation"
								bind:value={pickupLocation}
								class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
							>
								<option value="SpareHub Main Counter — Kirinyaga Road, Nairobi">SpareHub Main Counter — Kirinyaga Road, Nairobi</option>
								<option value="SpareHub Industrial Area Depot — Enterprise Rd">SpareHub Industrial Area Depot — Enterprise Rd</option>
							</select>
						</div>
					{:else}
						<div>
							<label for="deliveryAddress" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
								Delivery Address / Landmark
							</label>
							<textarea
								id="deliveryAddress"
								required
								rows="3"
								bind:value={deliveryAddress}
								placeholder="e.g., Westlands, Muthithi Road, Building Name, Contact Phone..."
								class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-accent focus:ring-2 focus:ring-accent/20"
							></textarea>
						</div>
					{/if}

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="deliveryDate" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
								Preferred Date (Optional)
							</label>
							<input
								id="deliveryDate"
								type="date"
								bind:value={deliveryDate}
								class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
							/>
						</div>
						<div>
							<label for="notes" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
								Vehicle / Order Notes (Optional)
							</label>
							<input
								id="notes"
								type="text"
								bind:value={notes}
								placeholder="e.g., Call on arrival, Toyota Corolla 2015"
								class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
							/>
						</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Order Summary -->
		<div class="lg:col-span-1">
			<div class="card sticky top-24 p-6">
				<h2 class="text-lg font-bold text-slate-900">Order Summary</h2>
				<ul class="mt-4 divide-y divide-slate-100 text-sm">
					{#each data.cart.items as item}
						<li class="flex justify-between gap-2 py-2.5">
							<span class="text-slate-700">
								{item.name}
								{#if item.variantLabel}
									<span class="text-xs text-slate-400">({item.variantLabel})</span>
								{/if}
								<span class="text-slate-400">× {item.quantity}</span>
							</span>
							<span class="shrink-0 font-semibold text-slate-900">{formatKES(item.lineTotal)}</span>
						</li>
					{/each}
				</ul>

				<dl class="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
					<div class="flex justify-between">
						<dt class="text-slate-500">Subtotal</dt>
						<dd class="font-semibold">{formatKES(data.cart.subtotal)}</dd>
					</div>
					<div class="flex justify-between">
						<dt class="text-slate-500">Delivery Fee</dt>
						<dd class="font-semibold">{deliveryFee === 0 ? 'Free' : formatKES(deliveryFee)}</dd>
					</div>
					<div class="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold">
						<dt>Total</dt>
						<dd class="text-accent">{formatKES(total)}</dd>
					</div>
				</dl>

				<button type="submit" disabled={submitting} class="btn-primary mt-6 w-full justify-center py-3 disabled:opacity-60">
					{submitting ? 'Placing Order…' : 'Place Order'}
				</button>
			</div>
		</div>
	</form>
</div>
