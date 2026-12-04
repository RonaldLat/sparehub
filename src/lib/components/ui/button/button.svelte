<script lang="ts">
	import { Button as ButtonPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';

	export type ButtonVariant =
		| 'default'
		| 'accent'
		| 'whatsapp'
		| 'outline'
		| 'ghost'
		| 'destructive';
	export type ButtonSize = 'xs' | 'sm' | 'md' | 'icon';

	const VARIANT_CLASSES: Record<ButtonVariant, string> = {
		default: 'bg-navy-900 text-white hover:bg-navy-800 shadow-xs',
		accent: 'bg-accent text-white hover:bg-accent-dark shadow-xs',
		whatsapp: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs',
		outline: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400',
		ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900',
		destructive: 'bg-red-600 text-white hover:bg-red-700 shadow-xs'
	};

	const SIZE_CLASSES: Record<ButtonSize, string> = {
		xs: 'h-7 px-2.5 text-xs rounded-md',
		sm: 'h-8 px-3 text-xs rounded-lg',
		md: 'h-9 px-4 text-sm rounded-lg',
		icon: 'h-8 w-8 rounded-lg'
	};

	let {
		variant = 'default',
		size = 'md',
		class: className = '',
		children,
		...restProps
	}: {
		variant?: ButtonVariant;
		size?: ButtonSize;
		class?: string;
		children: Snippet;
		[key: string]: unknown;
	} = $props();
</script>

<ButtonPrimitive.Root
	data-slot="button"
	class="inline-flex shrink-0 items-center justify-center gap-1.5 font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer {VARIANT_CLASSES[variant]} {SIZE_CLASSES[size]} {className}"
	{...restProps}
>
	{@render children()}
</ButtonPrimitive.Root>
