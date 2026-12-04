<script lang="ts">
	import './layout.css';
	import { onNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { cartStore } from '#lib/stores/cart.svelte.ts';
	import Chat from '#lib/components/Chat.svelte';

	let { children, data } = $props();
	let mobileOpen = $state(false);
	let scrollY = $state(0);

	const isHeroPage = $derived(page.route.id === '/' || page.route.id === '/[slug]');
	const showNav = $derived(!isHeroPage || scrollY > 100 || mobileOpen);

	$effect(() => {
		cartStore.setCount(data.cartCount ?? 0);
	});

	onNavigate((navigation) => {
		mobileOpen = false;
		if (!document.startViewTransition) return;
		if (navigation.from?.url.href === navigation.to?.url.href) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});

	const initials = $derived(
		data.business.name
			.split(/\s+/)
			.map((w: string) => w[0])
			.join('')
			.slice(0, 2)
			.toUpperCase() || 'SH'
	);

	const navLinks = [
		{ href: '/', label: 'Home' },
		{ href: '/parts', label: 'Parts' },
		{ href: '/categories', label: 'Categories' },
		{ href: '/request-quote', label: 'Request Quote' }
	];

	function isNavActive(href: string, pathname: string): boolean {
		if (href === '/') return pathname === '/';
		return pathname === href || pathname.startsWith(`${href}/`);
	}
</script>

<svelte:window bind:scrollY />

<svelte:head>
	<title>{data.business.name} — Quality Auto Parts</title>
</svelte:head>

<!-- Route loading progress bar -->
{#if navigating.to}
	<div
		aria-hidden="true"
		class="pointer-events-none fixed top-0 right-0 left-0 z-[60] h-0.5 overflow-hidden bg-navy-950/30"
	>
		<div class="nav-progress-bar h-full w-1/3 bg-gradient-to-r from-accent via-amber to-accent-light"></div>
	</div>
{/if}

<!-- Header -->
<header
	style="view-transition-name: site-header;"
	inert={isHeroPage && !showNav}
	class="{isHeroPage ? 'fixed top-0 right-0 left-0' : 'sticky top-0'} z-50 bg-navy-900/95 text-white shadow-lg backdrop-blur-md transition-all duration-300 ease-out {showNav
		? 'translate-y-0 opacity-100'
		: 'pointer-events-none -translate-y-full opacity-0'}"
>
	<div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
		<!-- Logo (badge-only on mobile for long names, full name on sm+) -->
		<a
			href="/"
			aria-label={data.business.name}
			class="flex min-w-0 items-center gap-2.5 text-lg font-bold tracking-tight transition hover:opacity-95 sm:text-xl"
		>
			<span
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent font-display text-sm font-bold tracking-wider text-white transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] {isHeroPage
					? showNav
						? 'translate-y-0 scale-100 opacity-100 delay-75'
						: 'translate-y-6 scale-90 opacity-0'
					: 'translate-y-0 scale-100 opacity-100'}"
			>
				{initials}
			</span>
			<span
				class="font-heading hidden max-w-[14rem] truncate transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inline lg:max-w-xs {isHeroPage
					? showNav
						? 'translate-y-0 opacity-100 delay-100'
						: 'translate-y-4 opacity-0'
					: 'translate-y-0 opacity-100'}"
			>
				{data.business.name}
			</span>
		</a>

		<!-- Desktop Nav -->
		<nav class="hidden items-center gap-1 md:flex">
			{#each navLinks as link}
				{@const active = isNavActive(link.href, page.url.pathname)}
				<a
					href={link.href}
					aria-current={active ? 'page' : undefined}
					class="relative rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 {active
						? 'bg-white/10 text-white'
						: 'text-slate-300 hover:bg-white/10 hover:text-white'}"
				>
					{link.label}
					<span
						class="absolute right-3 bottom-1 left-3 h-0.5 rounded-full bg-accent transition-transform duration-200 origin-center {active
							? 'scale-x-100'
							: 'scale-x-0'}"
					></span>
				</a>
			{/each}
		</nav>

		<!-- Right side -->
		<div class="flex items-center gap-2 sm:gap-3">
			<a href="/cart" class="relative rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white" aria-label="Cart">
				<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
					<path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
				</svg>
				{#if cartStore.count > 0}
					<span class="absolute -top-0.5 -right-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-extrabold text-white">
						{cartStore.count}
					</span>
				{/if}
			</a>

			{#if data.user}
				<a
					href="/orders"
					class="hidden rounded-lg px-3 py-2 text-sm font-medium transition sm:block {isNavActive('/orders', page.url.pathname)
						? 'bg-white/10 text-white'
						: 'text-slate-300 hover:bg-white/10 hover:text-white'}"
				>
					My Orders
				</a>
				{#if data.isAdmin}
					<a
						href="/admin"
						class="hidden rounded-lg px-3 py-2 text-sm font-medium transition sm:block {isNavActive('/admin', page.url.pathname)
							? 'bg-amber-400/15 text-amber-200'
							: 'text-amber-300 hover:bg-white/10 hover:text-white'}"
					>
						Admin
					</a>
				{/if}
				<form method="POST" action="/logout" class="hidden sm:block">
					<button type="submit" class="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10">
						Sign Out
					</button>
				</form>
			{:else}
				<a href="/login" class="hidden rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark sm:block">
					Sign In
				</a>
			{/if}

			<!-- Mobile burger -->
			<button onclick={() => (mobileOpen = !mobileOpen)} class="rounded-lg p-2 text-slate-300 transition hover:b-white/10 md:hidden" aria-label="Toggle menu">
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
		<nav class="border-t border-white/10 px-4 pt-3 pb-4 md:hidden">
			<div class="mb-2 border-b border-white/10 px-4 pb-3">
				<div class="text-sm font-extrabold text-white">{data.business.name}</div>
				<div class="text-xs text-slate-400">{data.business.location}</div>
			</div>
			{#each navLinks as link}
				{@const active = isNavActive(link.href, page.url.pathname)}
				<a
					href={link.href}
					onclick={() => (mobileOpen = false)}
					class="block rounded-lg px-4 py-3 text-sm font-medium transition {active
						? 'bg-white/10 text-white'
						: 'text-slate-300 hover:bg-white/10 hover:text-white'}"
				>
					{link.label}
				</a>
			{/each}
			{#if data.user}
				<a href="/orders" onclick={() => (mobileOpen = false)} class="block rounded-lg px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white">
					My Orders
				</a>
				{#if data.isAdmin}
					<a href="/admin" onclick={() => (mobileOpen = false)} class="block rounded-lg px-4 py-3 text-sm font-medium text-amber-300 transition hover:bg-white/10 hover:text-white">
						Admin Dashboard
					</a>
				{/if}
				<form method="POST" action="/logout" class="mt-2">
					<button type="submit" class="w-full rounded-lg border border-white/20 px-4 py-2.5 text-center text-sm font-semibold text-white">
						Sign Out
					</button>
				</form>
			{:else}
				<a href="/login" onclick={() => (mobileOpen = false)} class="mt-2 block rounded-lg bg-accent px-4 py-3 text-center text-sm font-semibold text-white">
					Sign In
				</a>
			{/if}
		</nav>
	{/if}
</header>

<!-- Toast notification -->
{#if cartStore.toast}
	<div class="fixed top-20 right-4 z-50 max-w-sm">
		<div
			role="status"
			class="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl {cartStore.toast.type === 'error' ? 'bg-red-600' : 'bg-navy-900 border border-accent/40'}"
		>
			<span>{cartStore.toast.message}</span>
			{#if cartStore.toast.type === 'success'}
				<a href="/cart" class="rounded bg-accent px-2 py-0.5 text-xs font-bold text-white hover:bg-accent-dark">
					View Cart
				</a>
			{/if}
			<button type="button" onclick={() => cartStore.dismissToast()} aria-label="Dismiss" class="text-white/70 hover:text-white">
				✕
			</button>
		</div>
	</div>
{/if}

<!-- Main content -->
<main class="min-h-screen">
	{@render children()}
</main>

<!-- Floating AI Mechanic Chat -->
<div style="view-transition-name: site-chat;">
	<Chat
		businessName={data.business.name}
		businessSlug={data.business.slug}
		botName={data.business.chatbotName}
	/>
</div>

<!-- Footer -->
<footer class="bg-navy-900 text-slate-400">
	<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6">
		<div class="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
			<!-- Brand -->
			<div>
				<a href="/" class="font-heading mb-4 flex items-center gap-2 text-lg font-bold text-white">
					<span class="flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-display text-xs font-bold tracking-wider text-white">
						{initials}
					</span>
					{data.business.name}
				</a>
				<p class="text-sm leading-relaxed">
					{data.business.description}
				</p>
			</div>

			<!-- Quick Links -->
			<div>
				<h3 class="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Quick Links</h3>
				<ul class="space-y-2 text-sm">
					<li><a href="/parts" class="transition hover:text-white">Browse Parts</a></li>
					<li><a href="/categories" class="transition hover:text-white">Categories</a></li>
					<li><a href="/request-quote" class="transition hover:text-white">Request a Quote</a></li>
					<li><a href="/cart" class="transition hover:text-white">Shopping Cart</a></li>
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
					<li>📍 {data.business.location}</li>
					<li>📞 {data.business.phone}</li>
					<li>✉️ {data.business.email}</li>
					<li>🕐 {data.business.hours}</li>
				</ul>
			</div>
		</div>

		<div class="mt-10 border-t border-white/10 pt-6 text-center text-xs text-slate-500">
			© {new Date().getFullYear()} {data.business.name}. All rights reserved.
		</div>
	</div>
</footer>
