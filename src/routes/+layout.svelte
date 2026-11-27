<script lang="ts">
	import './layout.css';

	let { children, data } = $props();
	let mobileOpen = $state(false);

	const navLinks = [
		{ href: '/', label: 'Home' },
		{ href: '/parts', label: 'Parts' },
		{ href: '/categories', label: 'Categories' }
	];
</script>

<svelte:head>
	<title>SpareHub — Quality Auto Parts</title>
</svelte:head>

<!-- Header -->
<header class="sticky top-0 z-50 bg-navy-900 text-white shadow-lg">
	<div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
		<!-- Logo -->
		<a href="/" class="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
			<span class="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white text-sm font-black">SH</span>
			<span>Spare<span class="text-accent">Hub</span></span>
		</a>

		<!-- Desktop Nav -->
		<nav class="hidden items-center gap-1 md:flex">
			{#each navLinks as link}
				<a href={link.href} class="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white">
					{link.label}
				</a>
			{/each}
		</nav>

		<!-- Right side -->
		<div class="flex items-center gap-3">
			<a href="/cart" class="relative rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white" aria-label="Cart">
				<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
					<path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
				</svg>
			</a>
			{#if data.user}
				<a href="/orders" class="hidden rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white sm:block">
					My Orders
				</a>
			{:else}
				<a href="/demo/better-auth/login" class="hidden rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark sm:block">
					Sign In
				</a>
			{/if}

			<!-- Mobile burger -->
			<button onclick={() => mobileOpen = !mobileOpen} class="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 md:hidden" aria-label="Toggle menu">
				{#if mobileOpen}
					<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
				{:else}
					<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
				{/if}
			</button>
		</div>
	</div>

	<!-- Mobile menu -->
	{#if mobileOpen}
		<nav class="border-t border-white/10 px-4 pb-4 md:hidden">
			{#each navLinks as link}
				<a href={link.href} onclick={() => mobileOpen = false} class="block rounded-lg px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white">
					{link.label}
				</a>
			{/each}
			{#if !data.user}
				<a href="/demo/better-auth/login" class="mt-2 block rounded-lg bg-accent px-4 py-3 text-center text-sm font-semibold text-white">
					Sign In
				</a>
			{/if}
		</nav>
	{/if}
</header>

<!-- Main content -->
<main class="min-h-screen">
	{@render children()}
</main>

<!-- Footer -->
<footer class="bg-navy-900 text-slate-400">
	<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6">
		<div class="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
			<!-- Brand -->
			<div>
				<a href="/" class="mb-4 flex items-center gap-2 text-lg font-extrabold text-white">
					<span class="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white text-xs font-black">SH</span>
					SpareHub
				</a>
				<p class="text-sm leading-relaxed">
					Your one-stop shop for genuine and aftermarket spare parts in Kenya. Motorcycles, three-wheelers & vehicles.
				</p>
			</div>

			<!-- Quick Links -->
			<div>
				<h3 class="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Quick Links</h3>
				<ul class="space-y-2 text-sm">
					<li><a href="/parts" class="transition hover:text-white">Browse Parts</a></li>
					<li><a href="/categories" class="transition hover:text-white">Categories</a></li>
					<li><a href="/request-quote" class="transition hover:text-white">Request a Quote</a></li>
				</ul>
			</div>

			<!-- Categories -->
			<div>
				<h3 class="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Categories</h3>
				<ul class="space-y-2 text-sm">
					<li><a href="/categories/engine" class="transition hover:text-white">Engine Parts</a></li>
					<li><a href="/categories/brakes" class="transition hover:text-white">Brakes & Clutch</a></li>
					<li><a href="/categories/filters" class="transition hover:text-white">Filters</a></li>
					<li><a href="/categories/electrical" class="transition hover:text-white">Electrical</a></li>
				</ul>
			</div>

			<!-- Contact -->
			<div>
				<h3 class="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Contact</h3>
				<ul class="space-y-2 text-sm">
					<li>📍 Nairobi, Kenya</li>
					<li>📞 +254 700 000 000</li>
					<li>✉️ hello@sparehub.co.ke</li>
					<li>🕐 Mon–Sat 7:30 AM–6 PM</li>
				</ul>
			</div>
		</div>

		<div class="mt-10 border-t border-white/10 pt-6 text-center text-xs text-slate-500">
			© {new Date().getFullYear()} SpareHub. All rights reserved.
		</div>
	</div>
</footer>
