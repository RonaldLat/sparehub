<script lang="ts">
	import { cartStore } from '#lib/stores/cart.svelte.ts';
	import { formatKES, getEffectivePrice } from '#lib/utils/pricing.ts';
	import { formatTelHref } from '#lib/utils/business.ts';
	import { getCategoryIcon } from '#lib/utils/categoryIcons.ts';
	import { reveal } from '#lib/actions/reveal.ts';
	import type { ActiveBusiness } from '#lib/server/businessProfile.ts';

	interface CategorySummary {
		id: number;
		name: string;
		slug: string;
		productCount: number;
	}

	interface FeaturedPart {
		id: number;
		name: string;
		slug: string;
		price: number;
		image: string | null;
		stock: number;
		discount: number | null;
		isNew?: boolean | null;
		brand?: string | null;
		categoryName: string;
	}

	let {
		business,
		categories,
		featured
	}: {
		business: ActiveBusiness;
		categories: CategorySummary[];
		featured: FeaturedPart[];
	} = $props();

	let scrollY = $state(0);
	const heroScrollProgress = $derived(Math.min(1, Math.max(0, scrollY / 130)));

	const heroLines = $derived(
		business.heroHeading.split('\n').filter((line: string) => line.trim().length > 0)
	);

	const brandInitials = $derived(
		business.name
			.split(/\s+/)
			.map((w: string) => w[0])
			.join('')
			.slice(0, 2)
			.toUpperCase() || 'SH'
	);

	const heroStats = [
		{ icon: 'lucide:cog', value: '200+', label: 'Parts in Stock' },
		{ icon: 'lucide:shield-check', value: '12+', label: 'Trusted Brands' },
		{ icon: 'lucide:truck', value: 'Same-Day', label: 'Nairobi Delivery' },
		{ icon: 'lucide:clock-3', value: '24/7', label: 'Online Orders' }
	];

	const features = [
		{
			icon: 'lucide:shield-check',
			title: 'Genuine Parts',
			desc: 'OEM and certified aftermarket parts from trusted brands like Suzuki, Toyota, NGK, and Bosch.'
		},
		{
			icon: 'lucide:truck',
			title: 'Fast Delivery',
			desc: 'Same-day delivery across Nairobi and reliable countrywide dispatch within 2–3 business days.'
		},
		{
			icon: 'lucide:wrench',
			title: 'Expert Support',
			desc: 'Talk directly to experienced mechanics to confirm compatibility by model, chassis, or OEM code.'
		},
		{
			icon: 'lucide:badge-percent',
			title: 'Trade & Retail Pricing',
			desc: 'Transparent everyday pricing with volume discounts for garages, riders, and fleet operators.'
		}
	];

	const testimonials = [
		{
			initials: 'JM',
			name: 'James M.',
			role: 'Boda-boda Rider · Nairobi',
			text: 'Found genuine Suzuki parts at half the price I used to pay at Kirinyaga Road. Delivery was same-day!'
		},
		{
			initials: 'GW',
			name: 'Grace W.',
			role: 'Fleet Manager · Mombasa',
			text: 'We order filters and brake pads in bulk for our 15 tuk-tuks. Saves us time and money every month.'
		},
		{
			initials: 'PK',
			name: 'Peter K.',
			role: 'Auto Mechanic · Nakuru',
			text: 'The parts finder is brilliant — I just enter the model and get exactly what I need. No more guesswork.'
		}
	];
</script>

<svelte:window bind:scrollY />

<svelte:head>
	<title>{business.name} — {business.tagline}</title>
	<meta name="description" content={business.description} />
</svelte:head>

<!-- ═══ HERO ═══ -->
<section class="relative flex min-h-[100dvh] flex-col overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white">
	<div class="absolute inset-0 opacity-[0.04]" style="background-image: url('data:image/svg+xml,%3Csvg width=&quot;60&quot; height=&quot;60&quot; viewBox=&quot;0 0 60 60&quot; xmlns=&quot;http://www.w3.org/2000/svg&quot;%3E%3Cg fill=&quot;none&quot; fill-rule=&quot;evenodd&quot;%3E%3Cpath d=&quot;M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z&quot; fill=&quot;%23ffffff&quot;/%3E%3C/g%3E%3C/svg%3E');"></div>

	<div class="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-10 px-4 pt-16 pb-10 sm:px-6 sm:pt-24 sm:pb-14 lg:pt-28 lg:pb-16">
		<div class="my-auto max-w-3xl">
			<!-- Automotive Brand Wordmark Lockup -->
			<div class="mb-5 inline-flex max-w-full items-center gap-3.5 sm:gap-4">
				<span
					aria-hidden="true"
					style="transform: translate3d(0, {-heroScrollProgress * 26}px, 0) scale({1 - heroScrollProgress * 0.14}); opacity: {1 - heroScrollProgress * 0.85};"
					class="hero-brand-badge flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent-light via-accent to-accent-dark font-display text-xl font-bold tracking-wider text-white shadow-[0_6px_18px_rgba(234,88,12,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] will-change-transform sm:h-14 sm:w-14 sm:text-2xl"
				>
					{brandInitials}
				</span>
				<h1 class="brand-wordmark text-3xl font-bold uppercase leading-[1.05] tracking-wide sm:text-5xl lg:text-6xl">
					{business.name}
				</h1>
			</div>
			<p class="mt-2 text-xl font-extrabold leading-snug text-accent sm:text-2xl lg:text-3xl">
				{#if heroLines.length > 1}
					{heroLines[0]}
					<span class="text-amber">· {heroLines.slice(1).join(' ')}</span>
				{:else}
					{business.heroHeading}
				{/if}
			</p>
			<p class="mt-5 max-w-lg text-base leading-relaxed text-slate-300 sm:text-lg">
				{business.heroSubtext}
			</p>
			<div class="mt-8 flex flex-wrap items-center gap-4">
				<a href="/parts" class="btn-primary text-base">
					Browse Parts
					<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
				</a>
				{#if business.phone}
					<a
						href={formatTelHref(business.phone)}
						rel="external"
						data-sveltekit-preload-data="off"
						class="btn-ghost group text-base hover:border-accent-light"
						aria-label="Call {business.name} at {business.phone}"
					>
						<span class="flex h-6 w-6 items-center justify-center rounded-full bg-accent/20 text-accent-light transition group-hover:bg-accent group-hover:text-white">
							<iconify-icon icon="lucide:phone" width="14" height="14" aria-hidden="true"></iconify-icon>
						</span>
						<span class="tabular-nums">Call {business.phone}</span>
					</a>
				{/if}
			</div>

			{#if business.location || business.hours}
				<div class="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-slate-300 sm:text-sm">
					<iconify-icon icon="lucide:map-pin" width="15" height="15" class="shrink-0 text-accent-light" aria-hidden="true"></iconify-icon>
					<span>
						{business.location}{#if business.location && business.hours} · {/if}{business.hours}
					</span>
				</div>
			{/if}
		</div>

		<!-- Minimal Stat Strip anchored at hero bottom -->
		<div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
			{#each heroStats as stat}
				<div class="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 backdrop-blur-sm transition hover:border-accent/40 hover:bg-white/[0.06]">
					<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent-light transition group-hover:bg-accent/25">
						<iconify-icon icon={stat.icon} width="18" height="18" aria-hidden="true"></iconify-icon>
					</span>
					<div class="min-w-0">
						<div class="whitespace-nowrap text-lg font-extrabold tracking-tight text-white tabular-nums sm:text-xl">
							{stat.value}
						</div>
						<div class="truncate text-xs font-medium text-slate-400">
							{stat.label}
						</div>
					</div>
				</div>
			{/each}
		</div>
	</div>
</section>

<!-- ═══ CATEGORIES ═══ -->
<section class="relative overflow-hidden border-t border-slate-200/70 bg-gradient-to-br from-slate-50 via-white to-orange-50/45 py-16 sm:py-22">
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(234,88,12,0.08),transparent_68%)]"
	></div>
	<div class="relative mx-auto max-w-7xl px-4 sm:px-6">
		<div use:reveal class="mb-10 flex flex-col items-center text-center sm:mb-12">
			<span class="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
				Browse by System
			</span>
			<h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
				Parts for Every Vehicle
			</h2>
			<p class="mt-2.5 max-w-xl text-sm text-slate-500 sm:text-base">
				Engine, electrical, suspension &amp; everything in between
			</p>
		</div>

		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:gap-5">
			{#each categories as cat, i}
				<a
					href="/categories/{cat.slug}"
					use:reveal={{ delay: i * 45 }}
					class="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/85 bg-white/95 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-[0_14px_30px_-14px_rgba(234,88,12,0.18)] sm:p-5"
				>
					<span
						aria-hidden="true"
						class="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-accent to-amber opacity-0 transition-opacity duration-200 group-hover:opacity-100"
					></span>

					<div class="flex items-center justify-between gap-2">
						<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent/15 to-amber/10 text-accent ring-1 ring-accent/20 transition-all duration-200 group-hover:from-accent group-hover:to-accent-dark group-hover:text-white group-hover:ring-accent">
							<iconify-icon icon={getCategoryIcon(cat.slug)} width="22" height="22" aria-hidden="true"></iconify-icon>
						</span>
						<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-accent/60 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent">
							<iconify-icon icon="lucide:arrow-up-right" width="16" height="16" aria-hidden="true"></iconify-icon>
						</span>
					</div>

					<h3 class="mt-5 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-accent sm:text-base">
						{cat.name}
					</h3>
				</a>
			{/each}
		</div>

		<div use:reveal={{ delay: 180 }} class="mt-9 text-center sm:mt-11">
			<a
				href="/categories"
				class="inline-flex items-center gap-2 rounded-full border border-slate-300/90 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-accent hover:text-accent"
			>
				<span>View all categories</span>
				<iconify-icon icon="lucide:arrow-right" width="16" height="16" aria-hidden="true"></iconify-icon>
			</a>
		</div>
	</div>
</section>

<!-- ═══ FEATURED PARTS ═══ -->
{#if featured.length > 0}
<section class="border-t border-slate-200/70 bg-gradient-to-b from-white via-white to-slate-50/70 py-16 sm:py-22">
	<div class="mx-auto max-w-7xl px-4 sm:px-6">
		<div use:reveal class="mb-10 flex flex-col items-center text-center sm:mb-12">
			<span class="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
				Popular Inventory
			</span>
			<h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
				Featured Parts
			</h2>
			<p class="mt-2.5 text-sm text-slate-500 sm:text-base">Top picks from our catalog</p>
		</div>

		<div class="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
			{#each featured as part, i}
				<div
					use:reveal={{ delay: i * 55 }}
					class="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_30px_-14px_rgba(15,23,42,0.14)]"
				>
					<a href="/parts/{part.slug}" class="relative block aspect-[4/3] overflow-hidden border-b border-slate-100 bg-slate-50">
						{#if part.image}
							<img src={part.image} alt={part.name} class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
						{:else}
							<div class="flex h-full items-center justify-center text-slate-300">
								<iconify-icon icon="lucide:cog" width="44" height="44" aria-hidden="true"></iconify-icon>
							</div>
						{/if}
						{#if part.isNew}
							<span class="absolute top-2.5 left-2.5 rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-xs">
								New
							</span>
						{/if}
						{#if part.discount}
							<span class="absolute top-2.5 right-2.5 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs tabular-nums">
								-{part.discount}%
							</span>
						{/if}
					</a>

					<div class="flex flex-1 flex-col p-3 sm:p-4">
						<span class="text-[10px] font-semibold uppercase tracking-wider text-accent sm:text-[11px]">
							{part.categoryName}
						</span>
						<a
							href="/parts/{part.slug}"
							class="font-heading mt-1 line-clamp-2 text-[13px] font-bold leading-snug text-slate-900 transition-colors group-hover:text-accent sm:text-[15px]"
						>
							{part.name}
						</a>

						<div class="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
							<p class="text-sm font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-base">
								{formatKES(getEffectivePrice(part.price, part.discount))}
							</p>
							<button
								type="button"
								disabled={part.stock <= 0 || cartStore.busyProductId === part.id}
								onclick={() => cartStore.add(part.id, 1)}
								class="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-navy-900 px-2.5 text-xs font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:gap-1.5 sm:px-3"
							>
								<iconify-icon icon="lucide:shopping-bag" width="13" height="13" aria-hidden="true"></iconify-icon>
								<span>{cartStore.busyProductId === part.id ? 'Adding…' : part.stock > 0 ? 'Add' : 'Out'}</span>
							</button>
						</div>
					</div>
				</div>
			{/each}
		</div>

		<div use:reveal={{ delay: 160 }} class="mt-10 text-center sm:mt-12">
			<a
				href="/parts"
				class="inline-flex items-center gap-2 rounded-full border border-slate-300/90 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-accent hover:text-accent"
			>
				<span>View all products</span>
				<iconify-icon icon="lucide:arrow-right" width="16" height="16" aria-hidden="true"></iconify-icon>
			</a>
		</div>
	</div>
</section>
{/if}

<!-- ═══ WHY CHOOSE US ═══ -->
<section class="relative overflow-hidden border-y border-slate-200/70 bg-gradient-to-br from-slate-50 via-white to-amber-50/40 py-16 sm:py-22">
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.06),transparent_70%)]"
	></div>
	<div class="relative mx-auto max-w-7xl px-4 sm:px-6">
		<div use:reveal class="mb-10 flex flex-col items-center text-center sm:mb-12">
			<span class="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
				The Standard
			</span>
			<h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
				Why Choose {business.name}?
			</h2>
			<p class="mt-2.5 text-sm text-slate-500 sm:text-base">
				Trusted by mechanics and vehicle owners across Kenya.
			</p>
		</div>

		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
			{#each features as feat, i}
				<div
					use:reveal={{ delay: i * 65 }}
					class="group relative flex flex-col rounded-2xl border border-slate-200/85 bg-white/95 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-[0_14px_30px_-14px_rgba(234,88,12,0.16)]"
				>
					<div class="flex items-center justify-between">
						<span class="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent/15 to-amber/10 text-accent ring-1 ring-accent/20 transition-all duration-200 group-hover:from-accent group-hover:to-accent-dark group-hover:text-white group-hover:ring-accent">
							<iconify-icon icon={feat.icon} width="22" height="22" aria-hidden="true"></iconify-icon>
						</span>
						<span class="font-display text-xs font-semibold tracking-widest text-slate-300">
							0{i + 1}
						</span>
					</div>
					<h3 class="mt-5 text-base font-bold text-slate-900 sm:text-lg">{feat.title}</h3>
					<p class="mt-2 text-sm leading-relaxed text-slate-500">{feat.desc}</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<!-- ═══ CTA BANNER ═══ -->
<section class="bg-gradient-to-r from-navy-900 to-navy-800 text-white">
	<div use:reveal class="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-16 text-center sm:px-6 sm:py-20">
		<h2 class="text-2xl font-bold sm:text-3xl">Can't find your part?</h2>
		<p class="max-w-md text-slate-300">Tell us what you need — we'll source it from our network of suppliers and get back to you within 24 hours.</p>
		<div class="flex flex-wrap justify-center gap-3">
			<a href="/request-quote" class="btn-primary text-base">
				Request a Quote
				<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
			</a>
			{#if business.whatsapp}
				<a
					href="https://wa.me/{business.whatsapp}"
					target="_blank"
					rel="noopener noreferrer"
					class="btn-ghost text-base"
				>
					WhatsApp {business.phone}
				</a>
			{/if}
		</div>
	</div>
</section>

<!-- ═══ TESTIMONIALS ═══ -->
<section class="bg-gradient-to-b from-white via-slate-50/45 to-slate-100/65 py-16 sm:py-22">
	<div class="mx-auto max-w-7xl px-4 sm:px-6">
		<div use:reveal class="mb-10 flex flex-col items-center text-center sm:mb-12">
			<span class="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
				Customer Reviews
			</span>
			<h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
				What Our Customers Say
			</h2>
			<p class="mt-2.5 text-sm text-slate-500 sm:text-base">
				Trusted by riders, mechanics, and fleet managers across Kenya.
			</p>
		</div>

		<div class="grid grid-cols-1 gap-5 md:grid-cols-3">
			{#each testimonials as t, i}
				<div
					use:reveal={{ delay: i * 75 }}
					class="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-[0_14px_30px_-14px_rgba(15,23,42,0.12)] sm:p-7"
				>
					<div>
						<div class="flex items-center justify-between gap-2">
							<div class="flex gap-1 text-amber" aria-label="5 out of 5 stars">
								{#each Array(5) as _}
									<svg class="h-4 w-4 fill-current" viewBox="0 0 20 20" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
								{/each}
							</div>
							<iconify-icon icon="lucide:quote" width="20" height="20" class="text-slate-300" aria-hidden="true"></iconify-icon>
						</div>
						<p class="mt-5 text-[15px] leading-relaxed text-slate-700">
							“{t.text}”
						</p>
					</div>

					<div class="mt-6 flex items-center gap-3 border-t border-slate-200/75 pt-4">
						<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 font-display text-xs font-bold tracking-wider text-white">
							{t.initials}
						</span>
						<div class="min-w-0">
							<div class="text-sm font-bold text-slate-900">{t.name}</div>
							<div class="truncate text-xs text-slate-500">{t.role}</div>
						</div>
					</div>
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
</style>
