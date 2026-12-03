<script lang="ts">
	import { cartStore } from '#lib/stores/cart.svelte.ts';
	import { formatKES, getEffectivePrice } from '#lib/utils/pricing.ts';
	import { formatTelHref } from '#lib/utils/business.ts';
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

	const categoryImages: Record<string, string> = {
		engine: '⚙️',
		electrical: '⚡',
		suspension: '🔩',
		brakes: '🛑',
		body: '🚗',
		transmission: '⛓️',
		filters: '🌀',
		lubricants: '🛢️'
	};

	const heroStats = [
		{ icon: 'lucide:cog', value: '200+', label: 'Parts in Stock' },
		{ icon: 'lucide:shield-check', value: '12+', label: 'Trusted Brands' },
		{ icon: 'lucide:truck', value: 'Same-Day', label: 'Nairobi Delivery' },
		{ icon: 'lucide:clock-3', value: '24/7', label: 'Online Orders' }
	];

	const features = [
		{ icon: '✅', title: 'Genuine Parts', desc: 'OEM and certified aftermarket parts from trusted brands like Suzuki, Toyota, NGK, and Bosch.' },
		{ icon: '🚚', title: 'Fast Delivery', desc: 'Same-day delivery in Nairobi. Countrywide shipping within 2–3 business days.' },
		{ icon: '🧑‍🔧', title: 'Expert Support', desc: 'Our team of mechanics can help you find the right part for your vehicle. Chat or call.' },
		{ icon: '💰', title: 'Best Prices', desc: 'Competitive wholesale and retail pricing. Bulk discounts available for workshops.' }
	];

	const testimonials = [
		{ name: 'James M.', role: 'Boda-boda Rider, Nairobi', text: 'Found genuine Suzuki parts at half the price I used to pay at Kirinyaga Road. Delivery was same-day!' },
		{ name: 'Grace W.', role: 'Fleet Manager, Mombasa', text: 'We order filters and brake pads in bulk for our 15 tuk-tuks. Saves us time and money every month.' },
		{ name: 'Peter K.', role: 'Auto Mechanic, Nakuru', text: 'The parts finder is brilliant — I just enter the model and get exactly what I need. No more guesswork.' }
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
<section class="bg-surface-alt py-14 sm:py-20">
	<div class="mx-auto max-w-7xl px-4 sm:px-6">
		<div class="mb-10 text-center">
			<h2 class="text-3xl font-black tracking-tight sm:text-4xl">Parts for Every Vehicle</h2>
			<p class="mt-2 text-slate-500">Engine, electrical, suspension & everything in between</p>
		</div>

		<div class="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide sm:grid sm:grid-cols-4 lg:grid-cols-8 sm:overflow-visible sm:pb-0">
			{#each categories as cat}
				<a
					href="/categories/{cat.slug}"
					class="group flex-shrink-0 snap-start w-36 sm:w-auto"
				>
					<div class="relative aspect-square overflow-hidden rounded-2xl bg-slate-200 transition-transform group-hover:scale-[1.02]">
						<div class="flex h-full items-center justify-center text-5xl sm:text-4xl lg:text-5xl transition-transform group-hover:scale-110">
							{categoryImages[cat.slug] ?? '📦'}
						</div>
						<div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-3 pt-8">
							<span class="block text-sm font-bold text-white leading-tight">{cat.name}</span>
							<span class="text-xs text-white/70 font-medium">Explore →</span>
						</div>
					</div>
				</a>
			{/each}
		</div>

		<div class="mt-8 text-center">
			<a href="/categories" class="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-accent hover:text-accent">
				View all categories →
			</a>
		</div>
	</div>
</section>

<!-- ═══ FEATURED PARTS ═══ -->
{#if featured.length > 0}
<section class="bg-white py-14 sm:py-20">
	<div class="mx-auto max-w-7xl px-4 sm:px-6">
		<div class="mb-10 text-center">
			<h2 class="text-3xl font-black tracking-tight sm:text-4xl">Featured Parts</h2>
			<p class="mt-2 text-slate-500">Top picks from our catalog</p>
		</div>

		<div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
			{#each featured as part}
				<div class="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:shadow-lg">
					<a href="/parts/{part.slug}" class="block aspect-[4/3] overflow-hidden bg-slate-100">
						{#if part.image}
							<img src={part.image} alt={part.name} class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
						{:else}
							<div class="flex h-full items-center justify-center">
								<svg class="h-16 w-16 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
									<path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
									<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
								</svg>
							</div>
						{/if}
					</a>
					<div class="flex items-end justify-between gap-3 px-4 py-4">
						<div class="min-w-0">
							<span class="text-[11px] font-bold uppercase tracking-wider text-accent">{part.categoryName}</span>
							<a href="/parts/{part.slug}" class="mt-0.5 block truncate text-[15px] font-bold leading-snug text-slate-900 group-hover:text-accent transition">
								{part.name}
							</a>
							<p class="mt-1.5 text-base font-extrabold text-slate-900">
								{formatKES(getEffectivePrice(part.price, part.discount))}
							</p>
						</div>
						<button
							type="button"
							disabled={part.stock <= 0 || cartStore.busyProductId === part.id}
							onclick={() => cartStore.add(part.id, 1)}
							class="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-navy-900 px-3 text-xs font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
						>
							<svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" /></svg>
							{cartStore.busyProductId === part.id ? 'Adding…' : part.stock > 0 ? 'Add' : 'Out'}
						</button>
					</div>
				</div>
			{/each}
		</div>

		<div class="mt-10 text-center">
			<a href="/parts" class="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-accent hover:text-accent">
				View all products →
			</a>
		</div>
	</div>
</section>
{/if}

<!-- ═══ WHY CHOOSE US ═══ -->
<section class="bg-surface-alt py-14 sm:py-20">
	<div class="mx-auto max-w-7xl px-4 sm:px-6">
		<div class="mb-10 text-center">
			<h2 class="text-3xl font-bold tracking-tight sm:text-4xl">Why Choose {business.name}?</h2>
			<p class="mt-3 text-slate-500">Trusted by mechanics and vehicle owners across Kenya.</p>
		</div>
		<div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
			{#each features as feat}
				<div class="card px-6 py-8 text-center">
					<span class="mb-4 inline-block text-4xl">{feat.icon}</span>
					<h3 class="mb-2 text-lg font-bold">{feat.title}</h3>
					<p class="text-sm leading-relaxed text-slate-500">{feat.desc}</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<!-- ═══ CTA BANNER ═══ -->
<section class="bg-gradient-to-r from-navy-900 to-navy-800 text-white">
	<div class="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-16 text-center sm:px-6 sm:py-20">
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
<section class="bg-white py-14 sm:py-20">
	<div class="mx-auto max-w-7xl px-4 sm:px-6">
		<div class="mb-10 text-center">
			<h2 class="text-3xl font-bold tracking-tight sm:text-4xl">What Our Customers Say</h2>
			<p class="mt-3 text-slate-500">Trusted by riders, mechanics, and fleet managers across Kenya.</p>
		</div>
		<div class="grid grid-cols-1 gap-6 sm:grid-cols-3">
			{#each testimonials as t}
				<div class="card px-6 py-8">
					<div class="mb-4 flex gap-1 text-amber">
						{#each Array(5) as _}
							<svg class="h-4 w-4 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
						{/each}
					</div>
					<p class="mb-4 text-sm leading-relaxed text-slate-600">"{t.text}"</p>
					<div>
						<div class="text-sm font-bold">{t.name}</div>
						<div class="text-xs text-slate-500">{t.role}</div>
					</div>
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.scrollbar-hide::-webkit-scrollbar { display: none; }
	.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
</style>
