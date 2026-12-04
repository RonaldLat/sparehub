<script lang="ts">
	import { getCategoryIcon } from '#lib/utils/categoryIcons.ts';
	import { reveal } from '#lib/actions/reveal.ts';

	let { data } = $props();
</script>

<svelte:head>
	<title>Categories — SpareHub</title>
	<meta name="description" content="Browse auto spare parts by category — engine, electrical, suspension, brakes, body, transmission, filters, and lubricants." />
</svelte:head>

<div class="bg-navy-900 text-white">
	<div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
		<span class="text-xs font-semibold uppercase tracking-[0.16em] text-accent-light">
			Catalog Systems
		</span>
		<h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Part Categories</h1>
		<p class="mt-2 text-slate-400">Browse by category to find exactly what you need.</p>
	</div>
</div>

<section class="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-orange-50/45 py-10 sm:py-14">
	<div class="mx-auto max-w-7xl px-4 sm:px-6">
		<div class="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
			{#each data.categories as cat, i}
				<a
					href="/categories/{cat.slug}"
					use:reveal={{ delay: i * 45 }}
					class="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/85 bg-white/95 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-[0_14px_30px_-14px_rgba(234,88,12,0.18)] sm:p-6"
				>
					<span
						aria-hidden="true"
						class="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-accent to-amber opacity-0 transition-opacity duration-200 group-hover:opacity-100"
					></span>
					<div class="flex items-center justify-between gap-2">
						<span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent/15 to-amber/10 text-accent ring-1 ring-accent/20 transition-all duration-200 group-hover:from-accent group-hover:to-accent-dark group-hover:text-white group-hover:ring-accent">
							<iconify-icon icon={getCategoryIcon(cat.slug)} width="24" height="24" aria-hidden="true"></iconify-icon>
						</span>
						<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-accent/60 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent">
							<iconify-icon icon="lucide:arrow-up-right" width="16" height="16" aria-hidden="true"></iconify-icon>
						</span>
					</div>

					<h2 class="mt-5 text-base font-bold text-slate-900 transition-colors group-hover:text-accent sm:text-lg">
						{cat.name}
					</h2>
					{#if cat.description}
						<p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
							{cat.description}
						</p>
					{/if}
				</a>
			{/each}
		</div>
	</div>
</section>
