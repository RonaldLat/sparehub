<script lang="ts">
	const categories = [
		{ slug: 'engine', name: 'Engine', icon: '⚙️', desc: 'Pistons, gaskets, timing chains' },
		{ slug: 'electrical', name: 'Electrical', icon: '⚡', desc: 'Wiring, spark plugs, bulbs' },
		{ slug: 'suspension', name: 'Suspension', icon: '🔩', desc: 'Shocks, springs, steering' },
		{ slug: 'brakes', name: 'Brakes', icon: '🛑', desc: 'Pads, discs, cables, clutch' },
		{ slug: 'body', name: 'Body & Frame', icon: '🚗', desc: 'Mirrors, panels, bumpers' },
		{ slug: 'transmission', name: 'Transmission', icon: '⛓️', desc: 'Bearings, chains, gears' },
		{ slug: 'filters', name: 'Filters', icon: '🌀', desc: 'Air, oil, fuel, cabin' },
		{ slug: 'lubricants', name: 'Lubricants', icon: '🛢️', desc: 'Engine oils, brake fluids' }
	];

	const features = [
		{ icon: '✅', title: 'Genuine Parts', desc: 'OEM and certified aftermarket parts from trusted brands like Suzuki, Toyota, NGK, and Bosch.' },
		{ icon: '🚚', title: 'Fast Delivery', desc: 'Same-day delivery in Nairobi. Countrywide shipping within 2–3 business days.' },
		{ icon: '🧑‍🔧', title: 'Expert Support', desc: 'Our team of mechanics can help you find the right part for your vehicle. Chat or call.' },
		{ icon: '💰', title: 'Best Prices', desc: 'Competitive wholesale and retail pricing. Bulk discounts available for workshops.' }
	];

	const testimonials = [
		{ name: 'James M.', role: 'Boda-boda Rider, Nairobi', text: 'Found genuine Suzuki parts at half the price I used to pay at Kirinyaga Road. Delivery was same-day!' },
		{ name: 'Grace W.', role: 'Fleet Manager, Mombasa', text: 'We order filters and brake pads in bulk for our 15 tuk-tuks. SpareHub saves us time and money every month.' },
		{ name: 'Peter K.', role: 'Auto Mechanic, Nakuru', text: 'The parts finder is brilliant — I just enter the model and get exactly what I need. No more guesswork.' }
	];
</script>

<svelte:head>
	<title>SpareHub — Quality Auto Parts Delivered Fast</title>
	<meta name="description" content="Genuine and aftermarket spare parts for motorcycles, three-wheelers and vehicles in Kenya. Same-day delivery in Nairobi." />
</svelte:head>

<!-- ═══ HERO ═══ -->
<section class="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white">
	<!-- Decorative grid pattern -->
	<div class="absolute inset-0 opacity-[0.04]" style="background-image: url('data:image/svg+xml,%3Csvg width=&quot;60&quot; height=&quot;60&quot; viewBox=&quot;0 0 60 60&quot; xmlns=&quot;http://www.w3.org/2000/svg&quot;%3E%3Cg fill=&quot;none&quot; fill-rule=&quot;evenodd&quot;%3E%3Cpath d=&quot;M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z&quot; fill=&quot;%23ffffff&quot;/%3E%3C/g%3E%3C/svg%3E');"></div>

	<div class="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:py-36">
		<div class="max-w-2xl">
			<div class="mb-6 inline-flex items-center gap-2 rounded-full bg-accent/15 px-4 py-1.5 text-sm font-semibold text-accent-light">
				<span class="h-2 w-2 rounded-full bg-accent animate-pulse"></span>
				Now delivering across Kenya
			</div>
			<h1 class="text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
				Quality Auto Parts
				<br />
				<span class="text-accent">Delivered Fast</span>
			</h1>
			<p class="mt-6 max-w-lg text-lg leading-relaxed text-slate-300 sm:text-xl">
				Genuine and aftermarket spare parts for motorcycles, three-wheelers & vehicles. Same-day delivery in Nairobi.
			</p>
			<div class="mt-8 flex flex-wrap gap-4">
				<a href="/parts" class="btn-primary text-base">
					Browse Parts
					<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
				</a>
				<a href="/categories" class="btn-ghost text-base">
					Find Your Part
				</a>
			</div>
		</div>

		<!-- Stats strip -->
		<div class="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-8">
			{#each [
				{ value: '200+', label: 'Parts in Stock' },
				{ value: '12+', label: 'Trusted Brands' },
				{ value: 'Same-Day', label: 'Nairobi Delivery' },
				{ value: '24/7', label: 'Online Orders' }
			] as stat}
				<div class="rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-center backdrop-blur-sm">
					<div class="text-2xl font-extrabold text-accent sm:text-3xl">{stat.value}</div>
					<div class="mt-1 text-xs font-medium text-slate-400 sm:text-sm">{stat.label}</div>
				</div>
			{/each}
		</div>
	</div>
</section>

<!-- ═══ CATEGORIES ═══ -->
<section class="section bg-white">
	<div class="mx-auto max-w-7xl">
		<div class="mb-10 text-center">
			<h2 class="text-3xl font-bold tracking-tight sm:text-4xl">Shop by Category</h2>
			<p class="mt-3 text-slate-500">Find the right part fast — browse our organized catalog.</p>
		</div>
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:gap-4">
			{#each categories as cat}
				<a href="/categories/{cat.slug}" class="card group flex flex-col items-center px-4 py-6 text-center sm:px-6 sm:py-8">
					<span class="mb-3 text-3xl transition-transform group-hover:scale-110 sm:text-4xl">{cat.icon}</span>
					<h3 class="text-sm font-bold sm:text-base">{cat.name}</h3>
					<p class="mt-1 text-xs text-slate-500 sm:text-sm">{cat.desc}</p>
				</a>
			{/each}
		</div>
	</div>
</section>

<!-- ═══ WHY CHOOSE US ═══ -->
<section class="section bg-surface-alt">
	<div class="mx-auto max-w-7xl">
		<div class="mb-10 text-center">
			<h2 class="text-3xl font-bold tracking-tight sm:text-4xl">Why Choose SpareHub?</h2>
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
		<a href="/request-quote" class="btn-primary text-base">
			Request a Quote
			<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
		</a>
	</div>
</section>

<!-- ═══ TESTIMONIALS ═══ -->
<section class="section bg-white">
	<div class="mx-auto max-w-7xl">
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
