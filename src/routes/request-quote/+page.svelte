<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form } = $props();
	let submitting = $state(false);
</script>

<svelte:head>
	<title>Request a Quote — {data.business.name}</title>
	<meta name="description" content="Can't find a specific spare part? Request a custom quote and we'll source it for you within 24 hours." />
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
		<h1 class="text-3xl font-bold tracking-tight sm:text-4xl">Request a Special-Order Quote</h1>
		<p class="mt-2 max-w-2xl text-slate-300">
			Need a rare OEM part, bulk workshop pricing, or an unlisted item? Tell us your vehicle details and our sourcing team will respond within 24 hours.
		</p>
	</div>
</div>

<div class="mx-auto max-w-3xl px-4 py-10 sm:px-6">
	{#if form?.success}
		<div class="card border-green-200 bg-green-50/70 p-6 sm:p-8">
			<div class="mb-3 inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-xs font-bold uppercase text-green-800">
				Quote Reference: {form.reference}
			</div>
			<h2 class="text-2xl font-extrabold text-slate-900">Quote request prepared!</h2>
			<p class="mt-2 text-sm text-slate-600">
				Our parts sourcing desk has received your request for <strong>{form.values?.partName}</strong> ({form.values?.vehicleMakeModel}).
				For fastest turnaround, you can also send this summary directly to our WhatsApp counter:
			</p>

			<div class="mt-5 flex flex-wrap gap-3">
				<a
					href="https://wa.me/{data.business.whatsapp}?text={encodeURIComponent(form.whatsappSummary ?? '')}"
					target="_blank"
					rel="noopener noreferrer"
					class="btn-primary text-sm"
				>
					Send via WhatsApp
				</a>
				<a href="/parts" class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
					Back to Catalog
				</a>
			</div>
		</div>
	{:else}
		<div class="card p-6 sm:p-8">
			{#if form?.error}
				<div role="alert" class="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
					{form.error}
				</div>
			{/if}

			<form
				method="POST"
				use:enhance={() => {
					submitting = true;
					return async ({ update }) => {
						submitting = false;
						await update();
					};
				}}
				class="space-y-5"
			>
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div>
						<label for="customerName" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Your Name *
						</label>
						<input
							id="customerName"
							name="customerName"
							type="text"
							required
							value={form?.values?.customerName ?? data.prefill.name}
							placeholder="e.g., Peter Kamau"
							class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
						/>
					</div>
					<div>
						<label for="contact" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							WhatsApp Phone or Email *
						</label>
						<input
							id="contact"
							name="contact"
							type="text"
							required
							value={form?.values?.contact ?? data.prefill.email}
							placeholder="+254 7XX XXX XXX or email"
							class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
						/>
					</div>
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<div class="sm:col-span-2">
						<label for="vehicleMakeModel" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Vehicle Make & Model *
						</label>
						<input
							id="vehicleMakeModel"
							name="vehicleMakeModel"
							type="text"
							required
							value={form?.values?.vehicleMakeModel ?? ''}
							placeholder="e.g., Toyota Fielder NZE141, Suzuki GN125, Piaggio Ape"
							class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
						/>
					</div>
					<div>
						<label for="vehicleYear" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Year (Optional)
						</label>
						<input
							id="vehicleYear"
							name="vehicleYear"
							type="text"
							value={form?.values?.vehicleYear ?? ''}
							placeholder="e.g., 2016"
							class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
						/>
					</div>
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<div class="sm:col-span-2">
						<label for="partName" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Part Needed *
						</label>
						<input
							id="partName"
							name="partName"
							type="text"
							required
							value={form?.values?.partName ?? data.prefill.partName}
							placeholder="e.g., Alternator assembly, Clutch kit, Timing belt"
							class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
						/>
					</div>
					<div>
						<label for="quantity" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Quantity
						</label>
						<input
							id="quantity"
							name="quantity"
							type="number"
							min="1"
							max="500"
							value={form?.values?.quantity ?? 1}
							class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
						/>
					</div>
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<div>
						<label for="oemOrSku" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							OEM / Part Number
						</label>
						<input
							id="oemOrSku"
							name="oemOrSku"
							type="text"
							value={form?.values?.oemOrSku ?? ''}
							placeholder="Optional"
							class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
						/>
					</div>
					<div>
						<label for="conditionPreference" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Condition Preference
						</label>
						<select id="conditionPreference" name="conditionPreference" class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm">
							<option value="any">New or Refurbished</option>
							<option value="new">New (OEM / Aftermarket)</option>
							<option value="refurbished">Refurbished</option>
							<option value="used">Used / Ex-Japan</option>
						</select>
					</div>
					<div>
						<label for="urgency" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Urgency
						</label>
						<select id="urgency" name="urgency" class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm">
							<option value="same-day">Urgent (Today in Nairobi)</option>
							<option value="standard" selected>Standard (1–3 days)</option>
							<option value="flexible">Flexible / Bulk Quote</option>
						</select>
					</div>
				</div>

				<div>
					<label for="notes" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Additional Details / Chassis (VIN)
					</label>
					<textarea
						id="notes"
						name="notes"
						rows="3"
						placeholder="Engine code, chassis/VIN number, or delivery town..."
						class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
					>{form?.values?.notes ?? ''}</textarea>
				</div>

				<button type="submit" disabled={submitting} class="btn-primary w-full justify-center py-3 disabled:opacity-60">
					{submitting ? 'Submitting Request…' : 'Submit Quote Request'}
				</button>
			</form>
		</div>
	{/if}
</div>
