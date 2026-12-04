<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	export type BadgeVariant =
		| 'default'
		| 'secondary'
		| 'success'
		| 'warning'
		| 'accent'
		| 'outline'
		| 'danger';

	const VARIANT_CLASSES: Record<BadgeVariant, string> = {
		default: 'border-transparent bg-navy-900 text-white',
		secondary: 'border-slate-200 bg-slate-100 text-slate-700',
		success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
		warning: 'border-amber-200 bg-amber-50 text-amber-800',
		accent: 'border-orange-200 bg-orange-50 text-accent-dark',
		outline: 'border-slate-300 bg-white text-slate-600',
		danger: 'border-red-200 bg-red-50 text-red-700'
	};

	let {
		variant = 'secondary',
		class: className = '',
		children,
		...restProps
	}: {
		variant?: BadgeVariant;
		class?: string;
		children: Snippet;
	} & HTMLAttributes<HTMLSpanElement> = $props();
</script>

<span
	data-slot="badge"
	class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-tight tracking-wide whitespace-nowrap {VARIANT_CLASSES[variant]} {className}"
	{...restProps}
>
	{@render children()}
</span>
