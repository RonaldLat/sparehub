<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Tabs from '#lib/components/ui/tabs/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import * as Pagination from '#lib/components/ui/pagination/index.ts';
	import {
		deriveBusinessEmail,
		deriveChatbotName,
		deriveWhatsappDigits,
		slugify
	} from '#lib/utils/business.ts';

	let { data, form } = $props();

	type Profile = (typeof data.profiles)[number];

	let viewMode = $state<'card' | 'list' | 'table'>('card');
	let searchInput = $state('');
	$effect(() => {
		searchInput = data.filters.q;
	});

	onMount(() => {
		try {
			const savedView = localStorage.getItem('business_view_mode');
			if (savedView === 'card' || savedView === 'list' || savedView === 'table') {
				viewMode = savedView;
			}
		} catch {
			// Ignore
		}
	});

	const SORT_OPTIONS = [
		{ value: 'active_first', label: 'Active & Newest' },
		{ value: 'newest', label: 'Recently Added' },
		{ value: 'reviews_desc', label: 'Most Reviews First' },
		{ value: 'reviews_asc', label: 'Fewest Reviews First' },
		{ value: 'rating_desc', label: 'Highest Rating' },
		{ value: 'name_asc', label: 'Business Name (A–Z)' }
	] as const;

	const activeSortLabel = $derived(
		SORT_OPTIONS.find((o) => o.value === data.filters.sort)?.label ?? 'Sort by'
	);

	function buildFilterUrl(overrides: {
		q?: string;
		status?: string;
		site?: string;
		outreach?: string;
		sort?: string;
		page?: number;
	}): string {
		const params = new URLSearchParams();
		const q = overrides.q !== undefined ? overrides.q : searchInput;
		const status = overrides.status !== undefined ? overrides.status : data.filters.status;
		const site = overrides.site !== undefined ? overrides.site : data.filters.site;
		const outreach = overrides.outreach !== undefined ? overrides.outreach : data.filters.outreach;
		const sort = overrides.sort !== undefined ? overrides.sort : data.filters.sort;
		const page = overrides.page !== undefined ? overrides.page : 1;

		if (q.trim()) params.set('q', q.trim());
		if (status && status !== 'all') params.set('status', status);
		if (site && site !== 'all') params.set('site', site);
		if (outreach && outreach !== 'all') params.set('outreach', outreach);
		if (sort && sort !== 'active_first') params.set('sort', sort);
		if (page > 1) params.set('page', String(page));

		const qs = params.toString();
		return qs ? `/admin/business?${qs}` : '/admin/business';
	}

	function applySearch(e?: Event) {
		e?.preventDefault();
		goto(buildFilterUrl({ q: searchInput, page: 1 }));
	}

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

	<!-- Search, Sort, Filters & View Switcher -->
	<div class="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
		<div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
			<form onsubmit={applySearch} class="flex w-full gap-2 lg:max-w-sm">
				<div class="relative flex-1">
					<iconify-icon
						icon="lucide:search"
						width="15"
						height="15"
						class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
						aria-hidden="true"
					></iconify-icon>
					<input
						type="search"
						bind:value={searchInput}
						placeholder="Search name, slug, location, phone..."
						aria-label="Search business profiles"
						class="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-accent focus:outline-none"
					/>
				</div>
				<Button type="submit" variant="default" size="sm" class="h-9 px-3.5">
					Search
				</Button>
				{#if data.filters.q}
					<a
						href={buildFilterUrl({ q: '', page: 1 })}
						class="inline-flex h-9 items-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
					>
						Clear
					</a>
				{/if}
			</form>

			<div class="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
				<div class="w-full sm:w-52">
					<Select.Root
						type="single"
						value={data.filters.sort}
						onValueChange={(nextSort) => {
							if (nextSort) goto(buildFilterUrl({ sort: nextSort, page: 1 }));
						}}
					>
						<Select.Trigger class="w-full">
							{activeSortLabel}
						</Select.Trigger>
						<Select.Content>
							{#each SORT_OPTIONS as opt}
								<Select.Item value={opt.value} label={opt.label}>
									{opt.label}
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>

				<Tabs.Root
					bind:value={viewMode}
					onValueChange={(v) => {
						if (v === 'card' || v === 'list' || v === 'table') {
							viewMode = v;
							try {
								localStorage.setItem('business_view_mode', v);
							} catch {
								// Ignore
							}
						}
					}}
				>
					<Tabs.List>
						<Tabs.Trigger value="card">
							<iconify-icon icon="lucide:layout-grid" width="14" height="14" aria-hidden="true"></iconify-icon>
							<span>Cards</span>
						</Tabs.Trigger>
						<Tabs.Trigger value="list">
							<iconify-icon icon="lucide:list" width="14" height="14" aria-hidden="true"></iconify-icon>
							<span>List</span>
						</Tabs.Trigger>
						<Tabs.Trigger value="table">
							<iconify-icon icon="lucide:table-2" width="14" height="14" aria-hidden="true"></iconify-icon>
							<span>Table</span>
						</Tabs.Trigger>
					</Tabs.List>
				</Tabs.Root>
			</div>
		</div>

		<div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
			<div class="flex flex-wrap items-center gap-1.5">
				<span class="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
					Storefront:
				</span>
				{#each [
					{ key: 'all', label: 'All' },
					{ key: 'active', label: 'Active' },
					{ key: 'standby', label: 'Standby' }
				] as st}
					<a
						href={buildFilterUrl({ status: st.key, page: 1 })}
						class="rounded-full px-3 py-1 text-xs font-semibold transition {data.filters.status === st.key
							? 'bg-navy-900 text-white'
							: 'bg-slate-100 text-slate-600 hover:bg-slate-200'}"
					>
						{st.label}
					</a>
				{/each}
			</div>

			<div class="flex flex-wrap items-center gap-1.5">
				<span class="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
					Website:
				</span>
				{#each [
					{ key: 'all', label: 'All' },
					{ key: 'no_website', label: 'No Website' },
					{ key: 'has_website', label: 'Has Website' }
				] as wt}
					<a
						href={buildFilterUrl({ site: wt.key, page: 1 })}
						class="rounded-full px-3 py-1 text-xs font-semibold transition {data.filters.site === wt.key
							? 'bg-accent text-white'
							: 'bg-slate-100 text-slate-600 hover:bg-slate-200'}"
					>
						{wt.label}
					</a>
				{/each}

				<span class="mx-1 text-slate-300">|</span>

				<span class="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
					Outreach:
				</span>
				{#each [
					{ key: 'all', label: 'All' },
					{ key: 'unsent', label: 'Not Sent' },
					{ key: 'sent', label: 'Sent' }
				] as ot}
					<a
						href={buildFilterUrl({ outreach: ot.key, page: 1 })}
						class="rounded-full px-3 py-1 text-xs font-semibold transition {data.filters.outreach === ot.key
							? 'bg-emerald-600 text-white'
							: 'bg-slate-100 text-slate-600 hover:bg-slate-200'}"
					>
						{ot.label}
					</a>
				{/each}
			</div>
		</div>
	</div>

	{#if data.profiles.length === 0}
		<div class="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
			<h2 class="text-lg font-bold text-slate-900">No matching business profiles</h2>
			<p class="mt-1 text-sm text-slate-500">Try clearing filters or create a new profile.</p>
			<div class="mt-5 flex justify-center gap-2.5">
				<Button variant="accent" onclick={openCreateModal}>+ New Business Profile</Button>
				<a
					href="/admin/business"
					class="inline-flex h-9 items-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
				>
					Reset Filters
				</a>
			</div>
		</div>

	<!-- CARD VIEW -->
	{:else if viewMode === 'card'}
		<div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
			{#each data.profiles as profile (profile.id)}
				{@const botLabel = profile.chatbotName || deriveChatbotName(profile.name)}
				<div class="card flex flex-col justify-between p-5 {profile.isActive ? 'border-accent ring-2 ring-accent/20' : ''}">
					<div>
						<!-- Card Header -->
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<div class="flex items-center gap-2">
									<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 font-display text-xs font-bold text-accent">
										{profile.name.slice(0, 2).toUpperCase()}
									</span>
									<h2 class="truncate text-lg font-extrabold text-slate-900">
										<button
											type="button"
											onclick={() => openEditModal(profile)}
											class="truncate text-left transition hover:text-accent hover:underline decoration-accent/40 cursor-pointer"
										>
											{profile.name}
										</button>
									</h2>
								</div>
								<a
									href="/{profile.slug}"
									target="_blank"
									rel="noopener noreferrer"
									class="mt-1.5 inline-flex items-center gap-1 font-mono text-xs font-medium text-accent hover:underline"
								>
									<span>/{profile.slug}</span>
									<iconify-icon icon="lucide:external-link" width="12" height="12" aria-hidden="true"></iconify-icon>
								</a>
							</div>

							<div class="flex flex-col items-end gap-1">
								{#if profile.isActive}
									<Badge variant="success">Active</Badge>
								{:else}
									<Badge variant="secondary">Standby</Badge>
								{/if}
								{#if profile.outreachSent}
									<Badge variant="outline" class="text-[10px]">Outreach Sent</Badge>
								{/if}
							</div>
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
								<dd class="truncate font-mono font-medium text-slate-700">{profile.phone || '—'}</dd>
							</div>
							<div class="flex items-center justify-between gap-2">
								<dt class="shrink-0 text-slate-400">Reviews</dt>
								<dd class="font-medium text-slate-700 tabular-nums">
									{#if profile.rating}★ {profile.rating.toFixed(1)} · {/if}{profile.reviewsCount ?? 0}
								</dd>
							</div>
							<div class="flex items-center justify-between gap-2">
								<dt class="shrink-0 text-slate-400">AI Assistant</dt>
								<dd class="inline-flex items-center gap-1 font-semibold text-navy-900">
									<iconify-icon icon="lucide:wrench" width="12" height="12" class="text-accent" aria-hidden="true"></iconify-icon>
									<span>{botLabel}</span>
								</dd>
							</div>
						</dl>
					</div>

					<!-- Card Actions -->
					<div class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
						<Button variant="outline" size="xs" onclick={() => openEditModal(profile)}>
							Edit Profile
						</Button>

						<div class="flex items-center gap-2">
							{#if !profile.isActive}
								<form method="POST" action="?/setActive" use:enhance>
									<input type="hidden" name="id" value={profile.id} />
									<Button type="submit" variant="accent" size="xs">Set Active</Button>
								</form>
								<form method="POST" action="?/deleteProfile" use:enhance>
									<input type="hidden" name="id" value={profile.id} />
									<Button type="submit" variant="outline" size="xs" class="border-red-200 text-red-600 hover:bg-red-50">
										Delete
									</Button>
								</form>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>

	<!-- LIST VIEW -->
	{:else if viewMode === 'list'}
		<div class="space-y-2.5">
			{#each data.profiles as profile (profile.id)}
				<div class="flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-2xs transition sm:flex-row sm:items-center sm:justify-between {profile.isActive ? 'border-accent ring-1 ring-accent/20' : 'border-slate-200/90'}">
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2">
							<button
								type="button"
								onclick={() => openEditModal(profile)}
								class="truncate text-left text-sm font-bold text-slate-900 transition hover:text-accent hover:underline sm:text-base cursor-pointer"
							>
								{profile.name}
							</button>
							{#if profile.isActive}
								<Badge variant="success">Active</Badge>
							{:else}
								<Badge variant="secondary">Standby</Badge>
							{/if}
							{#if !profile.website?.trim()}
								<Badge variant="accent">No Website</Badge>
							{/if}
							{#if profile.outreachSent}
								<Badge variant="success">Sent</Badge>
							{/if}
							<span class="text-xs font-semibold text-slate-500 tabular-nums">
								{#if profile.rating}★ {profile.rating.toFixed(1)} · {/if}{profile.reviewsCount ?? 0} rev
							</span>
						</div>

						<div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
							<span>{profile.location || '—'}</span>
							<span class="font-mono text-slate-700">{profile.phone || '—'}</span>
							<a
								href="/{profile.slug}"
								target="_blank"
								rel="noopener noreferrer"
								class="font-medium text-accent hover:underline"
							>
								/{profile.slug} ↗
							</a>
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-2">
						<Button variant="outline" size="sm" onclick={() => openEditModal(profile)}>
							Edit Profile
						</Button>
						{#if !profile.isActive}
							<form method="POST" action="?/setActive" use:enhance>
								<input type="hidden" name="id" value={profile.id} />
								<Button type="submit" variant="accent" size="sm">Set Active</Button>
							</form>
							<form method="POST" action="?/deleteProfile" use:enhance>
								<input type="hidden" name="id" value={profile.id} />
								<Button type="submit" variant="outline" size="sm" class="border-red-200 text-red-600 hover:bg-red-50">
									Delete
								</Button>
							</form>
						{/if}
					</div>
				</div>
			{/each}
		</div>

	<!-- TABLE VIEW -->
	{:else}
		<div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
			<div class="overflow-x-auto">
				<table class="min-w-full divide-y divide-slate-200 text-left text-sm">
					<thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
						<tr>
							<th class="px-4 py-3">Business</th>
							<th class="px-4 py-3">Contact</th>
							<th class="px-4 py-3">Reviews</th>
							<th class="px-4 py-3">Status</th>
							<th class="px-4 py-3 text-right">Actions</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-100">
						{#each data.profiles as profile (profile.id)}
							<tr class="transition hover:bg-slate-50/70">
								<td class="px-4 py-3 align-middle">
									<button
										type="button"
										onclick={() => openEditModal(profile)}
										class="text-left font-bold text-slate-900 transition hover:text-accent hover:underline cursor-pointer"
									>
										{profile.name}
									</button>
									<div class="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
										<span>{profile.location || '—'}</span>
										<span>·</span>
										<a
											href="/{profile.slug}"
											target="_blank"
											rel="noopener noreferrer"
											class="font-mono text-accent hover:underline"
										>
											/{profile.slug}
										</a>
									</div>
								</td>
								<td class="px-4 py-3 align-middle font-mono text-xs text-slate-700 whitespace-nowrap">
									{profile.phone || '—'}
								</td>
								<td class="px-4 py-3 align-middle text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
									{#if profile.rating}
										<span class="text-amber">★</span> {profile.rating.toFixed(1)} ·
									{/if}
									{profile.reviewsCount ?? 0}
								</td>
								<td class="px-4 py-3 align-middle whitespace-nowrap">
									<div class="flex flex-wrap items-center gap-1.5">
										{#if profile.isActive}
											<Badge variant="success">Active</Badge>
										{:else}
											<Badge variant="secondary">Standby</Badge>
										{/if}
										{#if !profile.website?.trim()}
											<Badge variant="accent">No Site</Badge>
										{/if}
									</div>
								</td>
								<td class="px-4 py-3 align-middle text-right whitespace-nowrap">
									<div class="inline-flex items-center gap-1.5">
										<Button variant="outline" size="xs" onclick={() => openEditModal(profile)}>
											Edit
										</Button>
										{#if !profile.isActive}
											<form method="POST" action="?/setActive" use:enhance class="inline">
												<input type="hidden" name="id" value={profile.id} />
												<Button type="submit" variant="accent" size="xs">Set Active</Button>
											</form>
											<form method="POST" action="?/deleteProfile" use:enhance class="inline">
												<input type="hidden" name="id" value={profile.id} />
												<Button type="submit" variant="outline" size="xs" class="border-red-200 text-red-600 hover:bg-red-50">
													Delete
												</Button>
											</form>
										{/if}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}

	{#if data.pagination.total > data.pagination.perPage}
		{@const startItem = (data.pagination.page - 1) * data.pagination.perPage + 1}
		{@const endItem = Math.min(data.pagination.page * data.pagination.perPage, data.pagination.total)}
		<div class="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
			<p class="text-xs text-slate-500 tabular-nums">
				Showing <span class="font-semibold text-slate-700">{startItem}–{endItem}</span> of
				<span class="font-semibold text-slate-700">{data.pagination.total}</span> business profile{data.pagination.total === 1 ? '' : 's'}
			</p>

			<Pagination.Root
				count={data.pagination.total}
				perPage={data.pagination.perPage}
				page={data.pagination.page}
				onPageChange={(nextPage) => goto(buildFilterUrl({ page: nextPage }))}
				class="w-auto sm:mx-0"
			>
				{#snippet children({ pages, currentPage, totalPages, setPage })}
					<Pagination.Content>
						<Pagination.Item>
							<Pagination.PrevButton
								disabled={currentPage <= 1}
								href={buildFilterUrl({ page: Math.max(1, currentPage - 1) })}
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
										href={buildFilterUrl({ page: p.value })}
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
								href={buildFilterUrl({ page: currentPage + 1 })}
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
