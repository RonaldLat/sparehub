<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatKES } from '#lib/utils/pricing.ts';

	let { data, form } = $props();
	let activeTab = $state<'orders' | 'parts'>('orders');
	let showCreateForm = $state(false);
</script>

<svelte:head>
	<title>Admin Dashboard — {data.business.name}</title>
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-10 sm:px-6">
		<div>
			<div class="flex items-center gap-2.5">
				<h1 class="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
				{#if !data.needsInitialAdmin}
					<span class="rounded-full bg-amber/20 px-2.5 py-0.5 text-xs font-bold uppercase text-amber">
						{data.userRole}
					</span>
				{/if}
			</div>
			<p class="mt-1 text-slate-400">Manage orders, spare parts inventory, and store settings.</p>
		</div>
		{#if data.isSuperAdmin}
			<div class="flex flex-wrap items-center gap-3">
				<a href="/admin/outreach" class="btn-primary py-2 text-sm">
					WhatsApp Outreach →
				</a>
				<a href="/admin/users" class="btn-ghost py-2 text-sm">
					Users & Roles
				</a>
				<a href="/admin/business" class="btn-ghost py-2 text-sm">
					Business Profiles →
				</a>
			</div>
		{/if}
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
	{#if form?.error}
		<div role="alert" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
			{form.error}
		</div>
	{/if}
	{#if form?.success}
		<div class="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
			{form.success}
		</div>
	{/if}

	{#if data.needsInitialAdmin}
		<div class="card mx-auto max-w-lg p-6 text-center sm:p-8">
			<span class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-2xl">🛡️</span>
			<h2 class="text-xl font-extrabold text-slate-900">Initial Admin Setup</h2>
			<p class="mt-2 text-sm leading-relaxed text-slate-600">
				No administrator account has been assigned yet. Claim initial admin access for
				<strong>{data.user?.email}</strong> to manage orders, inventory, business profiles, and user roles.
			</p>
			<form method="POST" action="?/claimInitialAdmin" use:enhance class="mt-6">
				<button type="submit" class="btn-primary w-full justify-center py-3 text-sm">
					Claim Initial Admin Access
				</button>
			</form>
			<p class="mt-4 text-xs text-slate-400">
				This one-time setup locks automatically as soon as an admin exists.
			</p>
		</div>
	{:else}

	<!-- Stats -->
	<div class="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
		<div class="card p-4">
			<div class="text-xs font-semibold uppercase text-slate-500">Total Parts</div>
			<div class="mt-1 text-2xl font-extrabold text-slate-900">{data.stats.totalParts}</div>
		</div>
		<div class="card p-4">
			<div class="text-xs font-semibold uppercase text-slate-500">Low Stock (≤5)</div>
			<div class="mt-1 text-2xl font-extrabold text-amber-600">{data.stats.lowStock}</div>
		</div>
		<div class="card p-4">
			<div class="text-xs font-semibold uppercase text-slate-500">Total Orders</div>
			<div class="mt-1 text-2xl font-extrabold text-slate-900">{data.stats.totalOrders}</div>
		</div>
		<div class="card p-4">
			<div class="text-xs font-semibold uppercase text-slate-500">Pending Orders</div>
			<div class="mt-1 text-2xl font-extrabold text-accent">{data.stats.pendingOrders}</div>
		</div>
		<div class="card col-span-2 p-4 lg:col-span-1">
			<div class="text-xs font-semibold uppercase text-slate-500">Revenue</div>
			<div class="mt-1 text-2xl font-extrabold text-green-700">{formatKES(data.stats.revenue)}</div>
		</div>
	</div>

	<!-- Tabs -->
	<div class="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
		<div class="flex gap-2">
			<button
				type="button"
				onclick={() => (activeTab = 'orders')}
				class="rounded-lg px-4 py-2 text-sm font-semibold transition {activeTab === 'orders' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'}"
			>
				Orders ({data.orders.length})
			</button>
			<button
				type="button"
				onclick={() => (activeTab = 'parts')}
				class="rounded-lg px-4 py-2 text-sm font-semibold transition {activeTab === 'parts' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'}"
			>
				Parts Inventory ({data.products.length})
			</button>
		</div>

		{#if activeTab === 'parts'}
			<button
				type="button"
				onclick={() => (showCreateForm = !showCreateForm)}
				class="btn-primary py-2 text-sm"
			>
				{showCreateForm ? 'Close Form' : '+ Add New Part'}
			</button>
		{/if}
	</div>

	{#if activeTab === 'orders'}
		<div class="card overflow-x-auto">
			<table class="w-full min-w-[700px] text-left text-sm">
				<thead class="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
					<tr>
						<th class="px-4 py-3">Order</th>
						<th class="px-4 py-3">Customer</th>
						<th class="px-4 py-3">Fulfillment</th>
						<th class="px-4 py-3">Total</th>
						<th class="px-4 py-3">Status</th>
						<th class="px-4 py-3 text-right">Update</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each data.orders as ord}
						<tr class="hover:bg-slate-50/70">
							<td class="px-4 py-3 font-bold text-slate-900">#{ord.id}</td>
							<td class="px-4 py-3">
								<div class="font-medium text-slate-900">{ord.customerName ?? 'Customer'}</div>
								<div class="text-xs text-slate-400">{ord.customerEmail ?? ''}</div>
							</td>
							<td class="px-4 py-3 text-xs text-slate-600">
								<span class="font-semibold capitalize">{ord.fulfillmentType.replace('_', ' ')}</span>
								{#if ord.deliveryAddress}
									<div class="max-w-xs truncate text-slate-400">{ord.deliveryAddress}</div>
								{/if}
							</td>
							<td class="px-4 py-3 font-bold text-accent">{formatKES(ord.total)}</td>
							<td class="px-4 py-3">
								<span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold uppercase text-slate-700">
									{ord.status}
								</span>
							</td>
							<td class="px-4 py-3 text-right">
								<form method="POST" action="?/updateOrderStatus" use:enhance class="inline-flex items-center gap-2">
									<input type="hidden" name="orderId" value={ord.id} />
									<select name="status" value={ord.status ?? 'pending'} class="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs">
										<option value="pending">Pending</option>
										<option value="processing">Processing</option>
										<option value="shipped">Shipped</option>
										<option value="delivered">Delivered</option>
										<option value="cancelled">Cancelled</option>
									</select>
									<button type="submit" class="rounded-lg bg-navy-900 px-3 py-1 text-xs font-semibold text-white hover:bg-accent">
										Save
									</button>
								</form>
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="6" class="px-4 py-10 text-center text-slate-500">No orders placed yet.</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		{#if showCreateForm}
			<div class="card mb-8 p-6">
				<h2 class="mb-4 text-lg font-bold text-slate-900">Add New Spare Part</h2>
				<form method="POST" action="?/createProduct" use:enhance class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<div class="sm:col-span-2">
						<label for="new-name" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Part Name *</label>
						<input id="new-name" name="name" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="e.g., Clutch Plate Kit" />
					</div>
					<div>
						<label for="new-cat" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Category *</label>
						<select id="new-cat" name="categoryId" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
							{#each data.categories as cat}
								<option value={cat.id}>{cat.name}</option>
							{/each}
						</select>
					</div>
					<div>
						<label for="new-price" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Price (KES) *</label>
						<input id="new-price" name="price" type="number" min="1" step="1" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
					</div>
					<div>
						<label for="new-stock" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Stock *</label>
						<input id="new-stock" name="stock" type="number" min="0" value="10" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
					</div>
					<div>
						<label for="new-brand" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Brand</label>
						<input id="new-brand" name="brand" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="e.g., Toyota, Suzuki" />
					</div>
					<div>
						<label for="new-sku" class="mb-1 block text-xs font-semibold uppercase text-slate-600">SKU</label>
						<input id="new-sku" name="sku" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
					</div>
					<div>
						<label for="new-oem" class="mb-1 block text-xs font-semibold uppercase text-slate-600">OEM Number</label>
						<input id="new-oem" name="oemNumber" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
					</div>
					<div>
						<label for="new-cond" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Condition</label>
						<select id="new-cond" name="condition" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
							<option value="new">New</option>
							<option value="refurbished">Refurbished</option>
							<option value="used">Used</option>
						</select>
					</div>
					<div class="sm:col-span-2">
						<label for="new-models" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Compatible Models (comma-separated)</label>
						<input id="new-models" name="compatibleModels" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Toyota Corolla, Toyota Vitz" />
					</div>
					<div>
						<label for="new-image" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Image Path / URL</label>
						<input id="new-image" name="image" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="/images/parts/..." />
					</div>
					<div class="sm:col-span-3">
						<label for="new-desc" class="mb-1 block text-xs font-semibold uppercase text-slate-600">Description *</label>
						<textarea id="new-desc" name="description" rows="2" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
					</div>
					<div class="sm:col-span-3 flex flex-wrap items-center gap-6">
						<label class="inline-flex items-center gap-2 text-sm">
							<input type="checkbox" name="isFeatured" class="rounded border-slate-300 text-accent" />
							Featured
						</label>
						<label class="inline-flex items-center gap-2 text-sm">
							<input type="checkbox" name="isNew" class="rounded border-slate-300 text-accent" />
							Mark as New
						</label>
						{#each data.vehicleTypes as vt}
							<label class="inline-flex items-center gap-1.5 text-xs text-slate-600">
								<input type="checkbox" name="vehicleTypeIds" value={vt.id} class="rounded border-slate-300 text-accent" />
								{vt.name}
							</label>
						{/each}
					</div>
					<div class="sm:col-span-3">
						<button type="submit" class="btn-primary text-sm">Create Part</button>
					</div>
				</form>
			</div>
		{/if}

		<div class="card overflow-x-auto">
			<table class="w-full min-w-[760px] text-left text-sm">
				<thead class="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
					<tr>
						<th class="px-4 py-3">Part</th>
						<th class="px-4 py-3">Category</th>
						<th class="px-4 py-3">Price (KES)</th>
						<th class="px-4 py-3">Stock</th>
						<th class="px-4 py-3">Discount %</th>
						<th class="px-4 py-3">Flags</th>
						<th class="px-4 py-3 text-right">Actions</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each data.products as part}
						<tr>
							<td class="px-4 py-3">
								<a href="/parts/{part.slug}" class="font-bold text-slate-900 hover:text-accent">{part.name}</a>
								<div class="font-mono text-xs text-slate-400">
									{part.brand ?? '—'}{part.sku ? ` · ${part.sku}` : ''}
								</div>
							</td>
							<td class="px-4 py-3 text-slate-600">{part.categoryName ?? '—'}</td>
							<td class="px-4 py-3" colspan="4">
								<form method="POST" action="?/updateProduct" use:enhance class="flex flex-wrap items-center gap-2">
									<input type="hidden" name="id" value={part.id} />
									<input
										name="price"
										type="number"
										min="1"
										value={part.price}
										aria-label="Price for {part.name}"
										class="w-24 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold"
									/>
									<input
										name="stock"
										type="number"
										min="0"
										value={part.stock}
										aria-label="Stock for {part.name}"
										class="w-20 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold"
									/>
									<input
										name="discount"
										type="number"
										min="0"
										max="90"
										value={part.discount ?? ''}
										placeholder="0%"
										aria-label="Discount for {part.name}"
										class="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs"
									/>
									<label class="inline-flex items-center gap-1 text-xs text-slate-600">
										<input type="checkbox" name="isFeatured" checked={Boolean(part.isFeatured)} class="rounded border-slate-300 text-accent" />
										Feat
									</label>
									<label class="inline-flex items-center gap-1 text-xs text-slate-600">
										<input type="checkbox" name="isNew" checked={Boolean(part.isNew)} class="rounded border-slate-300 text-accent" />
										New
									</label>
									<button type="submit" class="rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-accent">
										Save
									</button>
								</form>
							</td>
							<td class="px-4 py-3 text-right">
								<form method="POST" action="?/deleteProduct" use:enhance class="inline">
									<input type="hidden" name="id" value={part.id} />
									<button type="submit" class="text-xs font-semibold text-red-600 hover:underline">
										Delete
									</button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	{/if}
</div>
