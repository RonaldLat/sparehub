<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as Pagination from '#lib/components/ui/pagination/index.ts';
	import {
		deriveBusinessEmail,
		deriveChatbotName,
		deriveWhatsappDigits,
		slugify
	} from '#lib/utils/business.ts';

	let { data, form } = $props();

	type Profile = (typeof data.profiles)[number];

	let modalMode = $state<'create' | 'edit' | null>(null);
	let editingId = $state<number | null>(null);

	// Shared form fields for whichever modal is open (create or edit)
	let formName = $state('');
	let formSlug = $state('');
	let formChatbotName = $state('');
	let formEmail = $state('');
	let formPhone = $state('');
	let formWhatsapp = $state('');

	let slugDirty = $state(false);
	let botDirty = $state(false);
	let emailDirty = $state(false);
	let whatsappDirty = $state(false);

	let formTagline = $state('');
	let formDescription = $state('');
	let formLocation = $state('');
	let formHours = $state('');
	let formHeroHeading = $state('');
	let formHeroSubtext = $state('');
	let formIsActive = $state(false);
	let submitting = $state(false);

	const liveSlugPreview = $derived(slugify(formSlug || formName) || 'your-store-slug');
	const liveChatbotPreview = $derived(
		formChatbotName.trim() || deriveChatbotName(formName)
	);

	function handleNameInput(nextName: string) {
		formName = nextName;
		if (!slugDirty) {
			formSlug = slugify(nextName);
		}
		if (!botDirty) {
			formChatbotName = deriveChatbotName(nextName);
		}
		if (!emailDirty) {
			formEmail = nextName.trim() ? deriveBusinessEmail(nextName) : '';
		}
	}

	function handleSlugInput(nextSlug: string) {
		slugDirty = true;
		formSlug = nextSlug;
	}

	function handleChatbotInput(nextBot: string) {
		botDirty = true;
		formChatbotName = nextBot;
	}

	function handleEmailInput(nextEmail: string) {
		emailDirty = true;
		formEmail = nextEmail;
	}

	function handlePhoneInput(nextPhone: string) {
		formPhone = nextPhone;
		if (!whatsappDirty) {
			formWhatsapp = deriveWhatsappDigits(nextPhone);
		}
	}

	function handleWhatsappInput(nextWa: string) {
		whatsappDirty = true;
		formWhatsapp = nextWa;
	}

	function openCreateModal() {
		modalMode = 'create';
		editingId = null;
		formName = '';
		formSlug = '';
		formChatbotName = '';
		formEmail = '';
		formPhone = '';
		formWhatsapp = '';
		slugDirty = false;
		botDirty = false;
		emailDirty = false;
		whatsappDirty = false;
		formTagline = '';
		formDescription = '';
		formLocation = '';
		formHours = '';
		formHeroHeading = '';
		formHeroSubtext = '';
		formIsActive = false;
	}

	function openEditModal(profile: Profile) {
		modalMode = 'edit';
		editingId = profile.id;
		formName = profile.name;
		formSlug = profile.slug;
		formChatbotName = profile.chatbotName ?? deriveChatbotName(profile.name);
		formEmail = profile.email ?? deriveBusinessEmail(profile.name);
		formPhone = profile.phone ?? '';
		formWhatsapp =
			profile.whatsapp || (profile.phone ? deriveWhatsappDigits(profile.phone) : '');
		slugDirty = profile.slug !== slugify(profile.name);
		botDirty =
			Boolean(profile.chatbotName) &&
			profile.chatbotName !== deriveChatbotName(profile.name);
		emailDirty =
			Boolean(profile.email) &&
			profile.email !== deriveBusinessEmail(profile.name);
		whatsappDirty =
			Boolean(profile.whatsapp) &&
			Boolean(profile.phone) &&
			profile.whatsapp !== deriveWhatsappDigits(profile.phone ?? '');
		formTagline = profile.tagline ?? '';
		formDescription = profile.description ?? '';
		formLocation = profile.location ?? '';
		formHours = profile.hours ?? '';
		formHeroHeading = profile.heroHeading ?? '';
		formHeroSubtext = profile.heroSubtext ?? '';
		formIsActive = Boolean(profile.isActive);
	}

	function closeModal() {
		modalMode = null;
		editingId = null;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && modalMode) {
			closeModal();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
	<title>Business Profiles — Admin — {data.business.name}</title>
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-10 sm:px-6">
		<div>
			<h1 class="text-3xl font-bold tracking-tight">Business Profiles</h1>
			<p class="mt-1 text-slate-400">Manage multi-tenant storefronts, live URL slugs, and AI assistants.</p>
		</div>
		<div class="flex flex-wrap items-center gap-3">
			<button type="button" onclick={openCreateModal} class="btn-primary py-2.5 text-sm">
				+ New Business Profile
			</button>
			<a href="/admin/outreach" class="btn-ghost py-2.5 text-sm">Cold Outreach →</a>
			<a href="/admin" class="btn-ghost py-2.5 text-sm">← Back to Admin</a>
		</div>
	</div>

	{#if data.pagination.total > 0}
		{@const startItem = (data.pagination.page - 1) * data.pagination.perPage + 1}
		{@const endItem = Math.min(data.pagination.page * data.pagination.perPage, data.pagination.total)}
		<div class="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
			<p class="text-xs text-slate-500">
				Showing <span class="font-semibold text-slate-700">{startItem}–{endItem}</span> of
				<span class="font-semibold text-slate-700">{data.pagination.total}</span> business profile{data.pagination.total === 1 ? '' : 's'}
			</p>

			<Pagination.Root
				count={data.pagination.total}
				perPage={data.pagination.perPage}
				page={data.pagination.page}
				onPageChange={(nextPage) =>
					goto(nextPage > 1 ? `/admin/business?page=${nextPage}` : '/admin/business')
				}
				class="w-auto sm:mx-0"
			>
				{#snippet children({ pages, currentPage, totalPages, setPage })}
					<Pagination.Content>
						<Pagination.Item>
							<Pagination.PrevButton
								disabled={currentPage <= 1}
								href={currentPage > 2 ? `/admin/business?page=${currentPage - 1}` : '/admin/business'}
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
										href={p.value > 1 ? `/admin/business?page=${p.value}` : '/admin/business'}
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
								href={`/admin/business?page=${currentPage + 1}`}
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

	<!-- Profiles Grid -->
	<div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
		{#each data.profiles as profile (profile.id)}
			{@const botLabel = profile.chatbotName || deriveChatbotName(profile.name)}
			<div class="card flex flex-col justify-between p-5 {profile.isActive ? 'border-accent ring-2 ring-accent/20' : ''}">
				<div>
					<!-- Card Header -->
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<div class="flex items-center gap-2">
								<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-xs font-black text-accent">
									{profile.name.slice(0, 2).toUpperCase()}
								</span>
								<h2 class="truncate text-lg font-extrabold text-slate-900">{profile.name}</h2>
							</div>
							<a
								href="/{profile.slug}"
								target="_blank"
								rel="noopener noreferrer"
								class="mt-1.5 inline-flex items-center gap-1 font-mono text-xs font-medium text-accent hover:underline"
							>
								<span>/{profile.slug}</span>
								<svg class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
									<path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
								</svg>
							</a>
						</div>

						{#if profile.isActive}
							<span class="shrink-0 rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-green-800">
								Active
							</span>
						{:else}
							<span class="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-500">
								Standby
							</span>
						{/if}
					</div>

					{#if profile.tagline}
						<p class="mt-3 line-clamp-1 text-xs font-medium text-slate-600">{profile.tagline}</p>
					{/if}

					<!-- Compact Summary Info -->
					<dl class="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
						<div class="flex items-start justify-between gap-2">
							<dt class="shrink-0 text-slate-400">Location</dt>
							<dd class="truncate text-right font-medium text-slate-700">{profile.location || '—'}</dd>
						</div>
						<div class="flex items-center justify-between gap-2">
							<dt class="shrink-0 text-slate-400">Phone</dt>
							<dd class="truncate font-medium text-slate-700">{profile.phone || '—'}</dd>
						</div>
						<div class="flex items-center justify-between gap-2">
							<dt class="shrink-0 text-slate-400">Email</dt>
							<dd class="truncate font-medium text-slate-700">{profile.email || deriveBusinessEmail(profile.name)}</dd>
						</div>
						<div class="flex items-center justify-between gap-2">
							<dt class="shrink-0 text-slate-400">AI Assistant</dt>
							<dd class="font-semibold text-navy-900">🔧 {botLabel}</dd>
						</div>
					</dl>
				</div>

				<!-- Card Actions -->
				<div class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
					<button
						type="button"
						onclick={() => openEditModal(profile)}
						class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-navy-900 hover:text-navy-900"
					>
						Edit Profile
					</button>

					<div class="flex items-center gap-2">
						{#if !profile.isActive}
							<form method="POST" action="?/setActive" use:enhance>
								<input type="hidden" name="id" value={profile.id} />
								<button type="submit" class="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-dark">
									Set Active
								</button>
							</form>
							<form method="POST" action="?/deleteProfile" use:enhance>
								<input type="hidden" name="id" value={profile.id} />
								<button type="submit" class="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50">
									Delete
								</button>
							</form>
						{/if}
					</div>
				</div>
			</div>
		{/each}
	</div>

	{#if data.pagination.total > 0}
		{@const startItem = (data.pagination.page - 1) * data.pagination.perPage + 1}
		{@const endItem = Math.min(data.pagination.page * data.pagination.perPage, data.pagination.total)}
		<div class="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
			<p class="text-xs text-slate-500">
				Showing <span class="font-semibold text-slate-700">{startItem}–{endItem}</span> of
				<span class="font-semibold text-slate-700">{data.pagination.total}</span> business profile{data.pagination.total === 1 ? '' : 's'}
			</p>

			<Pagination.Root
				count={data.pagination.total}
				perPage={data.pagination.perPage}
				page={data.pagination.page}
				onPageChange={(nextPage) =>
					goto(nextPage > 1 ? `/admin/business?page=${nextPage}` : '/admin/business')
				}
				class="w-auto sm:mx-0"
			>
				{#snippet children({ pages, currentPage, totalPages, setPage })}
					<Pagination.Content>
						<Pagination.Item>
							<Pagination.PrevButton
								disabled={currentPage <= 1}
								href={currentPage > 2 ? `/admin/business?page=${currentPage - 1}` : '/admin/business'}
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
										href={p.value > 1 ? `/admin/business?page=${p.value}` : '/admin/business'}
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
								href={`/admin/business?page=${currentPage + 1}`}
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
</div>

<!-- Create / Edit Modal (only opens when needed) -->
{#if modalMode}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-xs">
		<button
			type="button"
			aria-label="Close modal"
			onclick={closeModal}
			class="fixed inset-0 cursor-default"
		></button>

		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="profile-modal-title"
			class="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
		>
			<div class="mb-5 flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
				<div>
					<h2 id="profile-modal-title" class="text-xl font-extrabold text-slate-900">
						{modalMode === 'create' ? 'Create New Business Profile' : `Edit ${formName || 'Business Profile'}`}
					</h2>
					<p class="mt-0.5 text-xs text-slate-500">
						Storefront URL and AI assistant name update live as you type, and can be customized anytime.
					</p>
				</div>
				<button
					type="button"
					onclick={closeModal}
					aria-label="Close"
					class="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
				>
					<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			</div>

			<form
				method="POST"
				action={modalMode === 'create' ? '?/createProfile' : '?/updateProfile'}
				use:enhance={() => {
					submitting = true;
					return async ({ result, update }) => {
						submitting = false;
						const wasCreate = modalMode === 'create';
						await update();
						if (result.type === 'success') {
							closeModal();
							if (wasCreate && data.pagination.page > 1) {
								await goto('/admin/business');
							}
						}
					};
				}}
				class="grid grid-cols-1 gap-4 sm:grid-cols-2"
			>
				{#if modalMode === 'edit' && editingId !== null}
					<input type="hidden" name="id" value={editingId} />
				{/if}

				<div>
					<label for="biz-name" class="mb-1 block text-xs font-semibold uppercase text-slate-600">
						Store Name *
					</label>
					<input
						id="biz-name"
						name="name"
						required
						value={formName}
						oninput={(e) => handleNameInput(e.currentTarget.value)}
						placeholder="e.g., Accord Spares Ltd"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:ring-2 focus:ring-accent/20"
					/>
				</div>

				<div>
					<div class="mb-1 flex items-center justify-between">
						<label for="biz-slug" class="text-xs font-semibold uppercase text-slate-600">
							URL Slug *
						</label>
						{#if slugDirty}
							<button
								type="button"
								onclick={() => {
									slugDirty = false;
									formSlug = slugify(formName);
								}}
								class="text-[11px] font-semibold text-accent hover:underline"
							>
								Sync from name
							</button>
						{/if}
					</div>
					<input
						id="biz-slug"
						name="slug"
						required
						value={formSlug}
						oninput={(e) => handleSlugInput(e.currentTarget.value)}
						placeholder="accord-spares-ltd"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-accent focus:ring-2 focus:ring-accent/20"
					/>
					<p class="mt-1 truncate text-[11px] text-slate-500">
						Live URL: <span class="font-mono font-semibold text-navy-900">{page.url.origin}/{liveSlugPreview}</span>
					</p>
				</div>

				<div>
					<div class="mb-1 flex items-center justify-between">
						<label for="biz-bot" class="text-xs font-semibold uppercase text-slate-600">
							AI Chatbot Name
						</label>
						{#if botDirty}
							<button
								type="button"
								onclick={() => {
									botDirty = false;
									formChatbotName = deriveChatbotName(formName);
								}}
								class="text-[11px] font-semibold text-accent hover:underline"
							>
								Derive from name
							</button>
						{:else}
							<span class="text-[11px] text-slate-400">Auto-derived</span>
						{/if}
					</div>
					<input
						id="biz-bot"
						name="chatbotName"
						value={formChatbotName}
						oninput={(e) => handleChatbotInput(e.currentTarget.value)}
						placeholder={deriveChatbotName(formName)}
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					/>
					<p class="mt-1 text-[11px] text-slate-400">
						Chat button will show: <strong>Ask {liveChatbotPreview}</strong>
					</p>
				</div>

				<div>
					<label for="biz-tagline" class="mb-1 block text-xs font-semibold uppercase text-slate-600">
						Tagline
					</label>
					<input
						id="biz-tagline"
						name="tagline"
						bind:value={formTagline}
						placeholder="Quality Auto Parts — Delivered Fast"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>

				<div>
					<label for="biz-location" class="mb-1 block text-xs font-semibold uppercase text-slate-600">
						Location
					</label>
					<input
						id="biz-location"
						name="location"
						bind:value={formLocation}
						placeholder="Nairobi, Kenya"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>

				<div>
					<label for="biz-phone" class="mb-1 block text-xs font-semibold uppercase text-slate-600">
						Phone
					</label>
					<input
						id="biz-phone"
						name="phone"
						value={formPhone}
						oninput={(e) => handlePhoneInput(e.currentTarget.value)}
						placeholder="+254 700 000 000"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>

				<div>
					<div class="mb-1 flex items-center justify-between">
						<label for="biz-wa" class="text-xs font-semibold uppercase text-slate-600">
							WhatsApp (digits)
						</label>
						{#if whatsappDirty}
							<button
								type="button"
								onclick={() => {
									whatsappDirty = false;
									formWhatsapp = deriveWhatsappDigits(formPhone);
								}}
								class="text-[11px] font-semibold text-accent hover:underline"
							>
								Sync from phone
							</button>
						{:else}
							<span class="text-[11px] text-slate-400">From phone</span>
						{/if}
					</div>
					<input
						id="biz-wa"
						name="whatsapp"
						value={formWhatsapp}
						oninput={(e) => handleWhatsappInput(e.currentTarget.value)}
						placeholder="254700000000"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
					/>
				</div>

				<div>
					<div class="mb-1 flex items-center justify-between">
						<label for="biz-email" class="text-xs font-semibold uppercase text-slate-600">
							Email
						</label>
						{#if emailDirty}
							<button
								type="button"
								onclick={() => {
									emailDirty = false;
									formEmail = formName.trim() ? deriveBusinessEmail(formName) : '';
								}}
								class="text-[11px] font-semibold text-accent hover:underline"
							>
								Derive from name
							</button>
						{:else}
							<span class="text-[11px] text-slate-400">Auto-derived</span>
						{/if}
					</div>
					<input
						id="biz-email"
						name="email"
						type="email"
						value={formEmail}
						oninput={(e) => handleEmailInput(e.currentTarget.value)}
						placeholder={formName.trim() ? deriveBusinessEmail(formName) : 'hello@sparehub.co.ke'}
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>

				<div>
					<label for="biz-hours" class="mb-1 block text-xs font-semibold uppercase text-slate-600">
						Opening Hours
					</label>
					<input
						id="biz-hours"
						name="hours"
						bind:value={formHours}
						placeholder="Mon–Sat 7:30 AM–6 PM"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>

				<div>
					<label for="biz-hero" class="mb-1 block text-xs font-semibold uppercase text-slate-600">
						Hero Heading
					</label>
					<textarea
						id="biz-hero"
						name="heroHeading"
						rows="2"
						bind:value={formHeroHeading}
						placeholder={"Quality Auto Parts\nDelivered Fast"}
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					></textarea>
				</div>

				<div class="sm:col-span-2">
					<label for="biz-subtext" class="mb-1 block text-xs font-semibold uppercase text-slate-600">
						Hero Subtext
					</label>
					<input
						id="biz-subtext"
						name="heroSubtext"
						bind:value={formHeroSubtext}
						placeholder="Genuine and aftermarket spare parts for motorcycles, three-wheelers & vehicles."
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					/>
				</div>

				<div class="sm:col-span-2">
					<label for="biz-desc" class="mb-1 block text-xs font-semibold uppercase text-slate-600">
						Store Description
					</label>
					<textarea
						id="biz-desc"
						name="description"
						rows="2"
						bind:value={formDescription}
						placeholder="Short description shown in footer and SEO metadata."
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
					></textarea>
				</div>

				{#if modalMode === 'create'}
					<div class="sm:col-span-2">
						<label class="inline-flex items-center gap-2 text-sm text-slate-700">
							<input type="checkbox" name="isActive" bind:checked={formIsActive} class="rounded border-slate-300 text-accent" />
							Set as active storefront immediately
						</label>
					</div>
				{/if}

				<div class="mt-2 flex items-center justify-end gap-3 border-t border-slate-200 pt-4 sm:col-span-2">
					<button
						type="button"
						onclick={closeModal}
						class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
					>
						Cancel
					</button>
					<button type="submit" disabled={submitting} class="btn-primary py-2 text-sm disabled:opacity-60">
						{submitting
							? 'Saving…'
							: modalMode === 'create'
								? 'Create Profile'
								: 'Save Changes'}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
