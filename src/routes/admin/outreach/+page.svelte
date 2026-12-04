<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto, invalidateAll } from '$app/navigation';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import * as Tabs from '#lib/components/ui/tabs/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import * as Pagination from '#lib/components/ui/pagination/index.ts';
	import { deriveWhatsappDigits, slugify } from '#lib/utils/business.ts';
	import {
		buildDemoUrl,
		buildOutreachMessage,
		buildWhatsAppOutreachUrl,
		DEFAULT_SENDER_NAME,
		DEMO_BASE_URL,
		isAndroidUserAgent,
		isLikelyKenyanMobile,
		launchWhatsAppBusiness,
		type OutreachOption
	} from '#lib/utils/outreach.ts';

	let { data, form } = $props();

	type OutreachProfile = (typeof data.profiles)[number];

	let profiles = $state<OutreachProfile[]>([]);
	let stats = $state({
		totalAll: 0,
		totalNoWebsite: 0,
		sentNoWebsite: 0,
		pendingNoWebsite: 0
	});

	$effect(() => {
		profiles = data.profiles.map((p) => ({ ...p }));
		stats = { ...data.stats };
	});

	// Persistent UI controls
	let viewMode = $state<'card' | 'list' | 'table'>('card');
	let defaultOption = $state<OutreachOption>('A');
	let demoBaseUrl = $state(DEMO_BASE_URL);
	let senderName = $state(DEFAULT_SENDER_NAME);
	let showSettings = $state(false);
	let androidDevice = $state(false);

	// Per-row selected option override ('A' | 'B')
	let rowOptionOverrides = $state<Record<number, OutreachOption>>({});
	let expandedPreviews = $state<Record<number, boolean>>({});
	let busyIds = $state<Record<number, boolean>>({});
	let toastMsg = $state<string | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | null = null;

	// Search input controlled state (synced with URL)
	let searchInput = $state('');
	$effect(() => {
		searchInput = data.filters.q;
	});

	// Edit message dialog state
	let editDialogOpen = $state(false);
	let editingProfile = $state<OutreachProfile | null>(null);
	let editOptionMode = $state<'A' | 'B' | 'custom'>('A');
	let editMessageText = $state('');
	let savingEdit = $state(false);

	// Profile create/edit dialog state
	let profileDialogOpen = $state(false);
	let profileDialogMode = $state<'create' | 'edit'>('create');
	let profileEditingId = $state<number | null>(null);
	let newName = $state('');
	let newSlug = $state('');
	let newSlugDirty = $state(false);
	let newPhone = $state('');
	let newWhatsapp = $state('');
	let newWhatsappDirty = $state(false);
	let newLocation = $state('Nairobi');
	let newEmail = $state('');
	let newHours = $state('Mon–Sat 8:00 AM–6:00 PM');
	let newTagline = $state('Quality Auto Spares — Delivered Fast');
	let newChatbotName = $state('');
	let newReviewsCount = $state('0');
	let newRating = $state('');
	let newWebsite = $state('');
	let newMapsUrl = $state('');
	let savingProfile = $state(false);

	const liveNewSlug = $derived(slugify(newSlug || newName) || 'shop-slug');

	onMount(() => {
		androidDevice = isAndroidUserAgent();
		try {
			const savedView = localStorage.getItem('outreach_view_mode');
			if (savedView === 'card' || savedView === 'list' || savedView === 'table') {
				viewMode = savedView;
			}
			const savedOpt = localStorage.getItem('outreach_default_option');
			if (savedOpt === 'A' || savedOpt === 'B') {
				defaultOption = savedOpt;
			}
			const savedBase = localStorage.getItem('outreach_demo_base_url');
			if (savedBase) demoBaseUrl = savedBase;
			const savedSender = localStorage.getItem('outreach_sender_name');
			if (savedSender) senderName = savedSender;
		} catch {
			// Ignore storage failures
		}
	});

	function persistSetting(key: string, val: string) {
		try {
			localStorage.setItem(key, val);
		} catch {
			// Ignore
		}
	}

	function showToast(msg: string) {
		toastMsg = msg;
		if (toastTimer) clearTimeout(toastTimer);
		toastTimer = setTimeout(() => {
			toastMsg = null;
		}, 3000);
	}

	const SORT_OPTIONS = [
		{ value: 'pending_first', label: 'Not Sent First (Top Reviews)' },
		{ value: 'reviews_desc', label: 'Most Reviews First' },
		{ value: 'reviews_asc', label: 'Fewest Reviews First' },
		{ value: 'sent_first', label: 'Sent First (Latest)' },
		{ value: 'rating_desc', label: 'Highest Rating' },
		{ value: 'name_asc', label: 'Business Name (A–Z)' },
		{ value: 'newest', label: 'Recently Added' }
	] as const;

	const activeSortLabel = $derived(
		SORT_OPTIONS.find((o) => o.value === data.filters.sort)?.label ?? 'Sort by'
	);

	const sentProgressPercent = $derived(
		stats.totalNoWebsite > 0
			? Math.round((stats.sentNoWebsite / stats.totalNoWebsite) * 100)
			: 0
	);

	function buildFilterUrl(overrides: {
		q?: string;
		sent?: string;
		site?: string;
		sort?: string;
		page?: number;
	}): string {
		const params = new URLSearchParams();
		const q = overrides.q !== undefined ? overrides.q : searchInput;
		const sent = overrides.sent !== undefined ? overrides.sent : data.filters.sent;
		const site = overrides.site !== undefined ? overrides.site : data.filters.site;
		const sort = overrides.sort !== undefined ? overrides.sort : data.filters.sort;
		const page = overrides.page !== undefined ? overrides.page : 1;

		if (q.trim()) params.set('q', q.trim());
		if (sent && sent !== 'all') params.set('sent', sent);
		if (site && site !== 'no_website') params.set('site', site);
		if (sort && sort !== 'pending_first') params.set('sort', sort);
		if (page > 1) params.set('page', String(page));

		const qs = params.toString();
		return qs ? `/admin/outreach?${qs}` : '/admin/outreach';
	}

	function applySearch(e?: Event) {
		e?.preventDefault();
		goto(buildFilterUrl({ q: searchInput, page: 1 }));
	}

	function getSelectedOptionFor(p: OutreachProfile): OutreachOption {
		if (rowOptionOverrides[p.id]) return rowOptionOverrides[p.id];
		if (p.outreachOption === 'A' || p.outreachOption === 'B') return p.outreachOption;
		return defaultOption;
	}

	function getActiveMessage(p: OutreachProfile): {
		text: string;
		optionTag: 'A' | 'B' | 'custom';
		isCustom: boolean;
	} {
		const hasCustomSaved =
			Boolean(p.outreachMessage?.trim()) &&
			!rowOptionOverrides[p.id] &&
			p.outreachOption === 'custom';

		if (hasCustomSaved && p.outreachMessage) {
			return { text: p.outreachMessage, optionTag: 'custom', isCustom: true };
		}

		const opt = getSelectedOptionFor(p);
		// If profile has a stored custom draft for that same option and no global override requested:
		if (p.outreachMessage?.trim() && p.outreachOption === opt && !rowOptionOverrides[p.id]) {
			return { text: p.outreachMessage, optionTag: opt, isCustom: true };
		}

		return {
			text: buildOutreachMessage({
				businessName: p.name,
				slug: p.slug,
				option: opt,
				baseUrl: demoBaseUrl,
				senderName
			}),
			optionTag: opt,
			isCustom: false
		};
	}

	function setRowOption(profileId: number, opt: OutreachOption) {
		rowOptionOverrides = { ...rowOptionOverrides, [profileId]: opt };
	}

	async function persistSentState(
		p: OutreachProfile,
		sent: boolean,
		optionTag: 'A' | 'B' | 'custom',
		message?: string
	) {
		busyIds = { ...busyIds, [p.id]: true };
		const wasSent = p.outreachSent;
		const isNoWebsite = !p.website?.trim();
		const nowIso = new Date().toISOString();

		// Optimistic local state update so UI is instant
		profiles = profiles.map((item) =>
			item.id === p.id
				? {
						...item,
						outreachSent: sent,
						outreachSentAt: sent ? (new Date(nowIso) as unknown as Date) : null,
						outreachOption: optionTag,
						...(message ? { outreachMessage: message } : {})
					}
				: item
		);

		if (isNoWebsite && wasSent !== sent) {
			const delta = sent ? 1 : -1;
			stats = {
				...stats,
				sentNoWebsite: Math.max(0, stats.sentNoWebsite + delta),
				pendingNoWebsite: Math.max(0, stats.pendingNoWebsite - delta)
			};
		}

		try {
			const fd = new FormData();
			fd.set('id', String(p.id));
			fd.set('sent', String(sent));
			fd.set('option', optionTag);
			if (message) fd.set('message', message);

			const res = await fetch('?/markSent', {
				method: 'POST',
				body: fd
			});
			if (!res.ok) {
				throw new Error('Failed to update outreach status');
			}
			showToast(sent ? `Marked ${p.name} as sent` : `Reset ${p.name} to not sent`);
		} catch {
			// Revert cleanly by reloading server state
			await invalidateAll();
			showToast('Could not save status — refreshed data.');
		} finally {
			busyIds = { ...busyIds, [p.id]: false };
		}
	}

	async function handleSendWhatsApp(p: OutreachProfile) {
		const targetPhone = p.whatsapp || p.phone || '';
		const { text, optionTag } = getActiveMessage(p);

		const launched = launchWhatsAppBusiness(targetPhone, text);
		if (!launched) {
			showToast(`No valid WhatsApp number for ${p.name}.`);
			return;
		}

		await persistSentState(p, true, optionTag, text);
	}

	function openEditDialog(p: OutreachProfile) {
		editingProfile = p;
		const current = getActiveMessage(p);
		editOptionMode = current.isCustom ? 'custom' : current.optionTag;
		editMessageText = current.text;
		editDialogOpen = true;
	}

	function resetEditorToTemplate(opt: OutreachOption) {
		if (!editingProfile) return;
		editOptionMode = opt;
		editMessageText = buildOutreachMessage({
			businessName: editingProfile.name,
			slug: editingProfile.slug,
			option: opt,
			baseUrl: demoBaseUrl,
			senderName
		});
	}

	async function saveEditedMessage(andSend: boolean) {
		if (!editingProfile) return;
		const target = editingProfile;
		const trimmed = editMessageText.trim();
		if (!trimmed) {
			showToast('Message cannot be empty.');
			return;
		}

		savingEdit = true;
		const finalOpt: 'A' | 'B' | 'custom' = editOptionMode;

		if (andSend) {
			const phone = target.whatsapp || target.phone || '';
			if (!launchWhatsAppBusiness(phone, trimmed)) {
				savingEdit = false;
				showToast(`No valid phone/WhatsApp number for ${target.name}.`);
				return;
			}
		}

		try {
			const fd = new FormData();
			fd.set('id', String(target.id));
			fd.set('message', trimmed);
			fd.set('option', finalOpt);
			fd.set('markAsSent', String(andSend));

			const res = await fetch('?/saveMessage', {
				method: 'POST',
				body: fd
			});
			if (!res.ok) throw new Error('Save failed');

			const isNoWebsite = !target.website?.trim();
			const wasSent = target.outreachSent;
			profiles = profiles.map((item) =>
				item.id === target.id
					? {
							...item,
							outreachMessage: trimmed,
							outreachOption: finalOpt,
							...(andSend
								? {
										outreachSent: true,
										outreachSentAt: new Date()
									}
								: {})
						}
					: item
			);

			if (andSend && isNoWebsite && !wasSent) {
				stats = {
					...stats,
					sentNoWebsite: stats.sentNoWebsite + 1,
					pendingNoWebsite: Math.max(0, stats.pendingNoWebsite - 1)
				};
			}

			editDialogOpen = false;
			showToast(
				andSend
					? `Opened WhatsApp Business & marked ${target.name} sent.`
					: `Saved custom draft for ${target.name}.`
			);
		} catch {
			showToast('Could not save draft. Please try again.');
		} finally {
			savingEdit = false;
		}
	}

	function formatShortDate(val: Date | string | null): string {
		if (!val) return '';
		const d = typeof val === 'string' ? new Date(val) : val;
		if (Number.isNaN(d.getTime())) return '';
		return d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
	}

	function openCreateDialog() {
		profileDialogMode = 'create';
		profileEditingId = null;
		newName = '';
		newSlug = '';
		newSlugDirty = false;
		newPhone = '';
		newWhatsapp = '';
		newWhatsappDirty = false;
		newLocation = 'Nairobi';
		newEmail = '';
		newHours = 'Mon–Sat 8:00 AM–6:00 PM';
		newTagline = 'Quality Auto Spares — Delivered Fast';
		newChatbotName = '';
		newReviewsCount = '0';
		newRating = '';
		newWebsite = '';
		newMapsUrl = '';
		profileDialogOpen = true;
	}

	function openEditProfileDialog(p: OutreachProfile) {
		profileDialogMode = 'edit';
		profileEditingId = p.id;
		newName = p.name;
		newSlug = p.slug;
		newSlugDirty = true;
		newPhone = p.phone ?? '';
		newWhatsapp = p.whatsapp ?? (p.phone ? deriveWhatsappDigits(p.phone) : '');
		newWhatsappDirty = true;
		newLocation = p.location ?? 'Nairobi';
		newEmail = p.email ?? '';
		newHours = p.hours ?? 'Mon–Sat 8:00 AM–6:00 PM';
		newTagline = p.tagline ?? 'Quality Auto Spares — Delivered Fast';
		newChatbotName = p.chatbotName ?? '';
		newReviewsCount = String(p.reviewsCount ?? 0);
		newRating = p.rating !== null && p.rating !== undefined ? String(p.rating) : '';
		newWebsite = p.website ?? '';
		newMapsUrl = p.googleMapsUrl ?? '';
		profileDialogOpen = true;
	}
</script>

<svelte:head>
	<title>WhatsApp Cold Outreach — Admin — {data.business.name}</title>
</svelte:head>

<!-- Header -->
<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<div class="flex flex-wrap items-center gap-2">
					<span class="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
						WhatsApp Business Workflow
					</span>
					{#if androidDevice}
						<span class="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
							Android W4B Intent Active
						</span>
					{/if}
				</div>
				<h1 class="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
					Cold Outreach Queue
				</h1>
				<p class="mt-1 text-sm text-slate-400">
					Send personalized spare-parts store demos to Kenyan businesses without a website.
				</p>
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				<Button variant="accent" size="md" onclick={openCreateDialog}>
					<iconify-icon icon="lucide:plus" width="16" height="16" aria-hidden="true"></iconify-icon>
					<span>Add Business</span>
				</Button>
				<a
					href="/admin/business"
					class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/25 px-3.5 text-xs font-semibold text-white transition hover:bg-white/10 sm:text-sm"
				>
					Profiles
				</a>
				<a
					href="/admin"
					class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/25 px-3.5 text-xs font-semibold text-white transition hover:bg-white/10 sm:text-sm"
				>
					← Admin
				</a>
			</div>
		</div>

		<!-- KPI Summary Strip -->
		<div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
			<div class="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
				<div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
					No-Website Leads
				</div>
				<div class="mt-1 text-xl font-extrabold tabular-nums text-white sm:text-2xl">
					{stats.totalNoWebsite}
				</div>
			</div>
			<div class="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
				<div class="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
					Not Sent Yet
				</div>
				<div class="mt-1 text-xl font-extrabold tabular-nums text-amber-300 sm:text-2xl">
					{stats.pendingNoWebsite}
				</div>
			</div>
			<div class="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
				<div class="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
					Outreach Sent
				</div>
				<div class="mt-1 text-xl font-extrabold tabular-nums text-emerald-300 sm:text-2xl">
					{stats.sentNoWebsite}
				</div>
			</div>
			<div class="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
				<div class="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
					<span>Progress</span>
					<span class="tabular-nums text-white">{sentProgressPercent}%</span>
				</div>
				<div class="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
					<div
						class="h-full rounded-full bg-gradient-to-r from-accent to-emerald-400 transition-all duration-300"
						style="width: {sentProgressPercent}%"
					></div>
				</div>
			</div>
		</div>
	</div>
</div>

<div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
	{#if form?.error}
		<div role="alert" class="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
			{form.error}
		</div>
	{/if}
	{#if form?.success}
		<div class="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
			{form.success}
		</div>
	{/if}

	<!-- Global Default Template Bar -->
	<div class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
		<div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
			<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
				<div>
					<div class="text-xs font-bold uppercase tracking-wider text-slate-500">
						Default Pitch Angle
					</div>
					<p class="text-xs text-slate-400">
						Applies to all cards unless customized per shop.
					</p>
				</div>

				<Tabs.Root
					bind:value={defaultOption}
					onValueChange={(v) => {
						if (v === 'A' || v === 'B') {
							defaultOption = v;
							persistSetting('outreach_default_option', v);
						}
					}}
				>
					<Tabs.List>
						<Tabs.Trigger value="A">Option A · Pain Point</Tabs.Trigger>
						<Tabs.Trigger value="B">Option B · Value</Tabs.Trigger>
					</Tabs.List>
				</Tabs.Root>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<span class="truncate rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] text-slate-600">
					Demo URL: {demoBaseUrl.replace(/\/+$/, '')}/&lt;slug&gt;
				</span>
				<Button
					variant="outline"
					size="sm"
					onclick={() => (showSettings = !showSettings)}
				>
					<iconify-icon icon="lucide:sliders-horizontal" width="14" height="14" aria-hidden="true"></iconify-icon>
					<span>{showSettings ? 'Hide Settings' : 'Template Settings'}</span>
				</Button>
			</div>
		</div>

		{#if showSettings}
			<div class="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
				<div>
					<label for="demoBaseUrl" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Demo Base URL
					</label>
					<input
						id="demoBaseUrl"
						type="url"
						value={demoBaseUrl}
						oninput={(e) => {
							demoBaseUrl = (e.currentTarget as HTMLInputElement).value;
							persistSetting('outreach_demo_base_url', demoBaseUrl);
						}}
						placeholder="https://sparehub-ke.netlify.app"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
					/>
				</div>
				<div>
					<label for="senderName" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Sender Name
					</label>
					<input
						id="senderName"
						type="text"
						value={senderName}
						oninput={(e) => {
							senderName = (e.currentTarget as HTMLInputElement).value;
							persistSetting('outreach_sender_name', senderName);
						}}
						placeholder="Ronald"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
					/>
				</div>
				<div class="sm:col-span-2">
					<div class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 whitespace-pre-line">
						<span class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-accent">
							Live Sample ({defaultOption === 'A' ? 'Option A: Pain Point' : 'Option B: Value'})
						</span>
						{buildOutreachMessage({
							businessName: profiles[0]?.name || 'Accord Spares Ltd',
							slug: profiles[0]?.slug || 'accord-spares-ltd',
							option: defaultOption,
							baseUrl: demoBaseUrl,
							senderName
						})}
					</div>
				</div>
			</div>
		{/if}
	</div>

	<!-- Filters, Search, Sort & View Switcher -->
	<div class="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
		<div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
			<!-- Search Form -->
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
						placeholder="Search name, Nairobi, phone..."
						aria-label="Search businesses"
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

			<!-- Sort + View Mode -->
			<div class="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
				<div class="w-full sm:w-56">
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
							persistSetting('outreach_view_mode', v);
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

		<!-- Filter Pills Row -->
		<div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
			<div class="flex flex-wrap items-center gap-1.5">
				<span class="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
					Status:
				</span>
				{#each [
					{ key: 'all', label: 'All' },
					{ key: 'unsent', label: 'Not Sent' },
					{ key: 'sent', label: 'Sent' }
				] as tab}
					<a
						href={buildFilterUrl({ sent: tab.key, page: 1 })}
						class="rounded-full px-3 py-1 text-xs font-semibold transition {data.filters.sent === tab.key
							? 'bg-navy-900 text-white'
							: 'bg-slate-100 text-slate-600 hover:bg-slate-200'}"
					>
						{tab.label}
					</a>
				{/each}
			</div>

			<div class="flex flex-wrap items-center gap-1.5">
				<span class="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
					Website:
				</span>
				{#each [
					{ key: 'no_website', label: 'No Website' },
					{ key: 'all', label: 'All Businesses' },
					{ key: 'has_website', label: 'Has Website' }
				] as siteTab}
					<a
						href={buildFilterUrl({ site: siteTab.key, page: 1 })}
						class="rounded-full px-3 py-1 text-xs font-semibold transition {data.filters.site === siteTab.key
							? 'bg-accent text-white'
							: 'bg-slate-100 text-slate-600 hover:bg-slate-200'}"
					>
						{siteTab.label}
					</a>
				{/each}
			</div>
		</div>
	</div>

	<!-- Empty State -->
	{#if profiles.length === 0}
		<div class="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
			<iconify-icon icon="lucide:inbox" width="40" height="40" class="text-slate-300" aria-hidden="true"></iconify-icon>
			<h2 class="mt-3 text-lg font-bold text-slate-900">No matching businesses found</h2>
			<p class="mt-1 text-sm text-slate-500">
				Run <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">pnpm outreach:import</code> to import Auto Spares leads or add a business manually.
			</p>
			<div class="mt-5 flex flex-wrap justify-center gap-2.5">
				<Button variant="accent" onclick={openCreateDialog}>+ Add Business</Button>
				<a
					href="/admin/outreach"
					class="inline-flex h-9 items-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
				>
					Reset Filters
				</a>
			</div>
		</div>

	<!-- CARD VIEW -->
	{:else if viewMode === 'card'}
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
			{#each profiles as p (p.id)}
				{@const msgState = getActiveMessage(p)}
				{@const waPhone = p.whatsapp || p.phone || ''}
				{@const mobileFlag = waPhone ? isLikelyKenyanMobile(waPhone) : true}
				{@const waPreviewUrl = buildWhatsAppOutreachUrl(waPhone, msgState.text, androidDevice)}
				{@const isBusy = Boolean(busyIds[p.id])}

				<div
					class="flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-2xs transition hover:shadow-md sm:p-5 {p.outreachSent
						? 'border-emerald-200/90 bg-emerald-50/15'
						: 'border-slate-200/90'}"
				>
					<div>
						<!-- Top Badges -->
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex flex-wrap items-center gap-1.5">
								{#if p.outreachSent}
									<Badge variant="success">
										<iconify-icon icon="lucide:check-circle-2" width="12" height="12" aria-hidden="true"></iconify-icon>
										<span>Sent{p.outreachOption ? ` · ${p.outreachOption === 'custom' ? 'Custom' : `Opt ${p.outreachOption}`}` : ''}</span>
										{#if p.outreachSentAt}
											<span class="opacity-75">({formatShortDate(p.outreachSentAt)})</span>
										{/if}
									</Badge>
								{:else}
									<Badge variant="warning">
										<iconify-icon icon="lucide:clock" width="12" height="12" aria-hidden="true"></iconify-icon>
										<span>Not Sent</span>
									</Badge>
								{/if}

								{#if !p.website?.trim()}
									<Badge variant="accent">No Website</Badge>
								{:else}
									<Badge variant="outline">Has Site</Badge>
								{/if}

								{#if msgState.isCustom}
									<Badge variant="secondary">Edited</Badge>
								{/if}
							</div>

							<span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
								{#if p.rating}
									<iconify-icon icon="lucide:star" width="11" height="11" class="text-amber" aria-hidden="true"></iconify-icon>
									<span>{p.rating.toFixed(1)}</span>
									<span class="text-slate-300">·</span>
								{/if}
								<span>{p.reviewsCount ?? 0} rev</span>
							</span>
						</div>

						<!-- Title & Meta -->
						<div class="mt-3">
							<h2 class="text-base font-bold leading-snug text-slate-900">
								<button
									type="button"
									onclick={() => openEditProfileDialog(p)}
									title="Edit profile details"
									class="text-left transition hover:text-accent hover:underline decoration-accent/40 underline-offset-2 cursor-pointer"
								>
									{p.name}
								</button>
							</h2>
							<div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
								<span class="inline-flex items-center gap-1">
									<iconify-icon icon="lucide:map-pin" width="12" height="12" class="text-accent" aria-hidden="true"></iconify-icon>
									{p.location || 'Nairobi'}
								</span>
								<span class="inline-flex items-center gap-1 font-mono text-slate-700">
									<iconify-icon icon="lucide:phone" width="12" height="12" class="text-emerald-600" aria-hidden="true"></iconify-icon>
									{p.phone || (waPhone ? `+${waPhone}` : 'No phone')}
								</span>
								{#if waPhone && !mobileFlag}
									<Badge variant="outline" class="text-[10px]">Landline</Badge>
								{/if}
							</div>

							<div class="mt-2 flex flex-wrap items-center gap-3 text-xs">
								<a
									href="/{p.slug}"
									target="_blank"
									rel="noopener noreferrer"
									class="inline-flex items-center gap-1 font-medium text-accent hover:underline"
								>
									<iconify-icon icon="lucide:external-link" width="12" height="12" aria-hidden="true"></iconify-icon>
									<span>/{p.slug}</span>
								</a>
								{#if p.googleMapsUrl}
									<a
										href={p.googleMapsUrl}
										target="_blank"
										rel="noopener noreferrer"
										class="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800 hover:underline"
									>
										<iconify-icon icon="lucide:map" width="12" height="12" aria-hidden="true"></iconify-icon>
										<span>Google Maps</span>
									</a>
								{/if}
							</div>
						</div>

						<!-- Selected Message Preview -->
						<div class="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
							<div class="mb-1.5 flex items-center justify-between gap-2">
								<div class="flex items-center gap-1">
									<button
										type="button"
										onclick={() => setRowOption(p.id, 'A')}
										class="rounded-md px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer {msgState.optionTag === 'A'
											? 'bg-navy-900 text-white'
											: 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'}"
									>
										Option A
									</button>
									<button
										type="button"
										onclick={() => setRowOption(p.id, 'B')}
										class="rounded-md px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer {msgState.optionTag === 'B'
											? 'bg-navy-900 text-white'
											: 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'}"
									>
										Option B
									</button>
								</div>

								<button
									type="button"
									onclick={() =>
										(expandedPreviews = {
											...expandedPreviews,
											[p.id]: !expandedPreviews[p.id]
										})}
									class="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
								>
									{expandedPreviews[p.id] ? 'Collapse' : 'Read full'}
								</button>
							</div>

							<p
								class="text-xs leading-relaxed text-slate-600 whitespace-pre-line {expandedPreviews[p.id]
									? ''
									: 'line-clamp-3'}"
							>
								{msgState.text}
							</p>
						</div>
					</div>

					<!-- Actions -->
					<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
						<Button
							variant="whatsapp"
							size="sm"
							disabled={!waPhone || isBusy}
							onclick={() => handleSendWhatsApp(p)}
							class="flex-1"
						>
							<iconify-icon icon="lucide:message-circle" width="15" height="15" aria-hidden="true"></iconify-icon>
							<span>
								{p.outreachSent
									? 'Resend WhatsApp'
									: msgState.optionTag === 'custom'
										? 'Send Custom'
										: `Send Option ${msgState.optionTag}`}
							</span>
						</Button>

						<Button
							variant="outline"
							size="sm"
							onclick={() => openEditDialog(p)}
							title="Edit outreach message before sending"
						>
							<iconify-icon icon="lucide:pencil" width="13" height="13" aria-hidden="true"></iconify-icon>
							<span>Edit</span>
						</Button>

						<Button
							variant="ghost"
							size="sm"
							disabled={isBusy}
							onclick={() =>
								persistSentState(p, !p.outreachSent, msgState.optionTag, msgState.text)}
							title={p.outreachSent ? 'Reset to Not Sent' : 'Mark as Sent manually'}
						>
							<iconify-icon
								icon={p.outreachSent ? 'lucide:rotate-ccw' : 'lucide:check'}
								width="14"
								height="14"
								aria-hidden="true"
							></iconify-icon>
							<span class="sr-only sm:not-sr-only">
								{p.outreachSent ? 'Undo' : 'Mark Sent'}
							</span>
						</Button>

						{#if waPhone}
							<a
								href={waPreviewUrl.fallbackHref}
								target="_blank"
								rel="noopener noreferrer"
								aria-label="Open web link for {p.name}"
								class="sr-only"
							>
								wa.me
							</a>
						{/if}
					</div>
				</div>
			{/each}
		</div>

	<!-- LIST VIEW -->
	{:else if viewMode === 'list'}
		<div class="space-y-2.5">
			{#each profiles as p (p.id)}
				{@const msgState = getActiveMessage(p)}
				{@const waPhone = p.whatsapp || p.phone || ''}
				{@const isBusy = Boolean(busyIds[p.id])}

				<div
					class="flex flex-col gap-3 rounded-xl border bg-white p-3.5 shadow-2xs transition sm:flex-row sm:items-center sm:justify-between sm:p-4 {p.outreachSent
						? 'border-emerald-200/90 bg-emerald-50/15'
						: 'border-slate-200/90'}"
				>
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2">
							<h2 class="truncate text-sm font-bold text-slate-900 sm:text-base">
								<button
									type="button"
									onclick={() => openEditProfileDialog(p)}
									title="Edit profile details"
									class="truncate text-left transition hover:text-accent hover:underline decoration-accent/40 underline-offset-2 cursor-pointer"
								>
									{p.name}
								</button>
							</h2>
							{#if p.outreachSent}
								<Badge variant="success">Sent</Badge>
							{:else}
								<Badge variant="warning">Not Sent</Badge>
							{/if}
							{#if !p.website?.trim()}
								<Badge variant="accent">No Website</Badge>
							{/if}
							<span class="text-xs font-semibold text-slate-500 tabular-nums">
								{#if p.rating}★ {p.rating.toFixed(1)} · {/if}{p.reviewsCount ?? 0} reviews
							</span>
						</div>

						<div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
							<span>{p.location || 'Nairobi'}</span>
							<span class="font-mono text-slate-700">{p.phone || waPhone}</span>
							<a
								href="/{p.slug}"
								target="_blank"
								rel="noopener noreferrer"
								class="font-medium text-accent hover:underline"
							>
								/{p.slug} ↗
							</a>
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-2">
						<div class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
							<button
								type="button"
								onclick={() => setRowOption(p.id, 'A')}
								class="rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer {msgState.optionTag === 'A'
									? 'bg-navy-900 text-white'
									: 'text-slate-600'}"
							>
								A
							</button>
							<button
								type="button"
								onclick={() => setRowOption(p.id, 'B')}
								class="rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer {msgState.optionTag === 'B'
									? 'bg-navy-900 text-white'
									: 'text-slate-600'}"
							>
								B
							</button>
						</div>

						<Button variant="outline" size="sm" onclick={() => openEditDialog(p)}>
							<iconify-icon icon="lucide:pencil" width="13" height="13" aria-hidden="true"></iconify-icon>
							<span>Edit</span>
						</Button>

						<Button
							variant="whatsapp"
							size="sm"
							disabled={!waPhone || isBusy}
							onclick={() => handleSendWhatsApp(p)}
						>
							<iconify-icon icon="lucide:message-circle" width="14" height="14" aria-hidden="true"></iconify-icon>
							<span>{p.outreachSent ? 'Resend' : `Send ${msgState.optionTag === 'custom' ? 'Custom' : msgState.optionTag}`}</span>
						</Button>

						<Button
							variant="ghost"
							size="icon"
							disabled={isBusy}
							onclick={() =>
								persistSentState(p, !p.outreachSent, msgState.optionTag, msgState.text)}
							title={p.outreachSent ? 'Mark not sent' : 'Mark sent'}
						>
							<iconify-icon
								icon={p.outreachSent ? 'lucide:rotate-ccw' : 'lucide:check'}
								width="15"
								height="15"
								aria-hidden="true"
							></iconify-icon>
						</Button>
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
							<th class="px-4 py-3">Outreach</th>
							<th class="px-4 py-3">Pitch</th>
							<th class="px-4 py-3 text-right">Actions</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-slate-100">
						{#each profiles as p (p.id)}
							{@const msgState = getActiveMessage(p)}
							{@const waPhone = p.whatsapp || p.phone || ''}
							{@const isBusy = Boolean(busyIds[p.id])}

							<tr class="transition hover:bg-slate-50/70">
								<td class="px-4 py-3 align-middle">
									<button
										type="button"
										onclick={() => openEditProfileDialog(p)}
										title="Edit profile details"
										class="text-left font-bold text-slate-900 transition hover:text-accent hover:underline decoration-accent/40 underline-offset-2 cursor-pointer"
									>
										{p.name}
									</button>
									<div class="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
										<span>{p.location || 'Nairobi'}</span>
										<span>·</span>
										<a
											href="/{p.slug}"
											target="_blank"
											rel="noopener noreferrer"
											class="font-mono text-accent hover:underline"
										>
											/{p.slug}
										</a>
									</div>
								</td>
								<td class="px-4 py-3 align-middle font-mono text-xs text-slate-700 whitespace-nowrap">
									{p.phone || waPhone || '—'}
								</td>
								<td class="px-4 py-3 align-middle text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
									{#if p.rating}
										<span class="text-amber">★</span> {p.rating.toFixed(1)} ·
									{/if}
									{p.reviewsCount ?? 0}
								</td>
								<td class="px-4 py-3 align-middle whitespace-nowrap">
									{#if p.outreachSent}
										<Badge variant="success">Sent</Badge>
									{:else}
										<Badge variant="warning">Not Sent</Badge>
									{/if}
								</td>
								<td class="px-4 py-3 align-middle whitespace-nowrap">
									<div class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
										<button
											type="button"
											onclick={() => setRowOption(p.id, 'A')}
											class="rounded-md px-2 py-0.5 text-[11px] font-semibold cursor-pointer {msgState.optionTag === 'A'
												? 'bg-navy-900 text-white'
												: 'text-slate-600'}"
										>
											A
										</button>
										<button
											type="button"
											onclick={() => setRowOption(p.id, 'B')}
											class="rounded-md px-2 py-0.5 text-[11px] font-semibold cursor-pointer {msgState.optionTag === 'B'
												? 'bg-navy-900 text-white'
												: 'text-slate-600'}"
										>
											B
										</button>
									</div>
								</td>
								<td class="px-4 py-3 align-middle text-right whitespace-nowrap">
									<div class="inline-flex items-center gap-1.5">
										<Button variant="outline" size="xs" onclick={() => openEditDialog(p)}>
											Edit
										</Button>
										<Button
											variant="whatsapp"
											size="xs"
											disabled={!waPhone || isBusy}
											onclick={() => handleSendWhatsApp(p)}
										>
											Send {msgState.optionTag === 'custom' ? 'Custom' : msgState.optionTag}
										</Button>
										<Button
											variant="ghost"
											size="xs"
											disabled={isBusy}
											onclick={() =>
												persistSentState(p, !p.outreachSent, msgState.optionTag, msgState.text)}
										>
											{p.outreachSent ? 'Undo' : 'Mark'}
										</Button>
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}

	<!-- Pagination -->
	{#if data.pagination.total > data.pagination.perPage}
		{@const startItem = (data.pagination.page - 1) * data.pagination.perPage + 1}
		{@const endItem = Math.min(
			data.pagination.page * data.pagination.perPage,
			data.pagination.total
		)}
		<div class="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
			<p class="text-xs text-slate-500 tabular-nums">
				Showing <span class="font-semibold text-slate-700">{startItem}–{endItem}</span> of
				<span class="font-semibold text-slate-700">{data.pagination.total}</span> businesses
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

<!-- Edit Outreach Message Dialog (bits-ui) -->
<Dialog.Root bind:open={editDialogOpen}>
	<Dialog.Content class="max-w-xl">
		{#if editingProfile}
			<Dialog.Header>
				<Dialog.Title>Customize Outreach Message</Dialog.Title>
				<Dialog.Description>
					Personalize the WhatsApp pitch for <strong>{editingProfile.name}</strong> ({editingProfile.phone || editingProfile.whatsapp || 'No phone'}).
					Demo link: <span class="font-mono text-accent">{buildDemoUrl(editingProfile.slug, demoBaseUrl)}</span>
				</Dialog.Description>
			</Dialog.Header>

			<div class="mb-3 flex flex-wrap items-center gap-2">
				<Button
					variant={editOptionMode === 'A' ? 'default' : 'outline'}
					size="xs"
					onclick={() => resetEditorToTemplate('A')}
				>
					Use Option A (Pain point)
				</Button>
				<Button
					variant={editOptionMode === 'B' ? 'default' : 'outline'}
					size="xs"
					onclick={() => resetEditorToTemplate('B')}
				>
					Use Option B (Value)
				</Button>
			</div>

			<div>
				<label for="editMessageTextarea" class="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
					WhatsApp Message Text
				</label>
				<textarea
					id="editMessageTextarea"
					rows={7}
					bind:value={editMessageText}
					oninput={() => (editOptionMode = 'custom')}
					class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
				></textarea>
				<div class="mt-1.5 flex justify-between text-[11px] text-slate-400">
					<span>Supports line breaks directly in WhatsApp</span>
					<span class="tabular-nums">{editMessageText.length} chars</span>
				</div>
			</div>

			<div class="mt-5 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
				<Button
					variant="outline"
					disabled={savingEdit}
					onclick={() => (editDialogOpen = false)}
				>
					Cancel
				</Button>
				<Button
					variant="default"
					disabled={savingEdit}
					onclick={() => saveEditedMessage(false)}
				>
					Save Draft
				</Button>
				<Button
					variant="whatsapp"
					disabled={savingEdit || !(editingProfile.whatsapp || editingProfile.phone)}
					onclick={() => saveEditedMessage(true)}
				>
					<iconify-icon icon="lucide:message-circle" width="15" height="15" aria-hidden="true"></iconify-icon>
					<span>Save &amp; Send via WhatsApp</span>
				</Button>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<!-- Create / Edit Business Profile Dialog (bits-ui) -->
<Dialog.Root bind:open={profileDialogOpen}>
	<Dialog.Content class="max-w-lg">
		<Dialog.Header>
			<Dialog.Title>
				{profileDialogMode === 'edit' ? 'Edit Business Profile' : 'Add Business Manually'}
			</Dialog.Title>
			<Dialog.Description>
				{profileDialogMode === 'edit'
					? 'Update business details, demo URL slug, or contact numbers.'
					: 'Create a business profile for cold WhatsApp outreach and instant storefront demo preview.'}
			</Dialog.Description>
		</Dialog.Header>

		<form
			method="POST"
			action={profileDialogMode === 'edit' ? '?/updateBusiness' : '?/createBusiness'}
			use:enhance={() => {
				savingProfile = true;
				return async ({ result, update }) => {
					savingProfile = false;
					if (result.type === 'success') {
						profileDialogOpen = false;
					}
					await update();
				};
			}}
			class="space-y-4"
		>
			{#if profileDialogMode === 'edit' && profileEditingId}
				<input type="hidden" name="id" value={profileEditingId} />
			{/if}

			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
				<div class="sm:col-span-2">
					<label for="newBizName" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Business Name *
					</label>
					<input
						id="newBizName"
						name="name"
						required
						value={newName}
						oninput={(e) => {
							newName = (e.currentTarget as HTMLInputElement).value;
							if (!newSlugDirty) newSlug = slugify(newName);
						}}
						placeholder="e.g. Accord Spares Ltd"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
					/>
				</div>

				<div class="sm:col-span-2">
					<label for="newBizSlug" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Demo URL Slug *
					</label>
					<input
						id="newBizSlug"
						name="slug"
						required
						value={newSlug}
						oninput={(e) => {
							newSlugDirty = true;
							newSlug = (e.currentTarget as HTMLInputElement).value;
						}}
						placeholder="accord-spares-ltd"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-accent focus:outline-none"
					/>
					<p class="mt-1 truncate font-mono text-[11px] text-slate-400">
						{buildDemoUrl(liveNewSlug, demoBaseUrl)}
					</p>
				</div>

				<div>
					<label for="newBizPhone" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Phone *
					</label>
					<input
						id="newBizPhone"
						name="phone"
						required
						value={newPhone}
						oninput={(e) => {
							newPhone = (e.currentTarget as HTMLInputElement).value;
							if (!newWhatsappDirty) newWhatsapp = deriveWhatsappDigits(newPhone);
						}}
						placeholder="+254 733 601493"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
					/>
				</div>

				<div>
					<label for="newBizWa" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						WhatsApp Digits
					</label>
					<input
						id="newBizWa"
						name="whatsapp"
						value={newWhatsapp}
						oninput={(e) => {
							newWhatsappDirty = true;
							newWhatsapp = (e.currentTarget as HTMLInputElement).value;
						}}
						placeholder="254733601493"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-accent focus:outline-none"
					/>
				</div>

				<div>
					<label for="newBizLoc" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Location / Town
					</label>
					<input
						id="newBizLoc"
						name="location"
						bind:value={newLocation}
						placeholder="Nairobi"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
					/>
				</div>

				<div class="grid grid-cols-2 gap-2">
					<div>
						<label for="newBizRev" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Reviews
						</label>
						<input
							id="newBizRev"
							name="reviewsCount"
							type="number"
							min="0"
							bind:value={newReviewsCount}
							class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
						/>
					</div>
					<div>
						<label for="newBizRating" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Rating
						</label>
						<input
							id="newBizRating"
							name="rating"
							type="number"
							min="0"
							max="5"
							step="0.1"
							bind:value={newRating}
							placeholder="4.7"
							class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
						/>
					</div>
				</div>

				{#if profileDialogMode === 'edit'}
					<div>
						<label for="editBizHours" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Hours
						</label>
						<input
							id="editBizHours"
							name="hours"
							bind:value={newHours}
							class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
						/>
					</div>
					<div>
						<label for="editBizBot" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							AI Assistant Name
						</label>
						<input
							id="editBizBot"
							name="chatbotName"
							bind:value={newChatbotName}
							placeholder="Auto-derived if blank"
							class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
						/>
					</div>
					<div class="sm:col-span-2">
						<label for="editBizEmail" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Email
						</label>
						<input
							id="editBizEmail"
							name="email"
							type="email"
							bind:value={newEmail}
							placeholder="Auto-derived if blank"
							class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
						/>
					</div>
					<div class="sm:col-span-2">
						<label for="editBizTagline" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
							Tagline
						</label>
						<input
							id="editBizTagline"
							name="tagline"
							bind:value={newTagline}
							class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
						/>
					</div>
				{/if}

				<div class="sm:col-span-2">
					<label for="newBizWebsite" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Website (leave blank if no website)
					</label>
					<input
						id="newBizWebsite"
						name="website"
						type="url"
						bind:value={newWebsite}
						placeholder="Leave empty for no-website outreach leads"
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
					/>
				</div>

				<div class="sm:col-span-2">
					<label for="newBizMaps" class="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
						Google Maps URL (optional)
					</label>
					<input
						id="newBizMaps"
						name="googleMapsUrl"
						type="url"
						bind:value={newMapsUrl}
						placeholder="https://www.google.com/maps/..."
						class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:outline-none"
					/>
				</div>
			</div>

			<div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
				<Button type="button" variant="outline" onclick={() => (profileDialogOpen = false)}>
					Cancel
				</Button>
				<Button type="submit" variant="accent" disabled={savingProfile}>
					{savingProfile
						? 'Saving…'
						: profileDialogMode === 'edit'
							? 'Save Changes'
							: 'Create Business'}
				</Button>
			</div>
		</form>
	</Dialog.Content>
</Dialog.Root>

{#if toastMsg}
	<div class="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-navy-800 bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl sm:text-sm">
		{toastMsg}
	</div>
{/if}
