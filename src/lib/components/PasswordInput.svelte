<script lang="ts">
	let {
		id,
		name = 'password',
		value = $bindable(''),
		required = false,
		minlength,
		autocomplete = 'current-password',
		placeholder = '••••••••',
		class: className = ''
	}: {
		id: string;
		name?: string;
		value?: string;
		required?: boolean;
		minlength?: number;
		autocomplete?: AutoFill;
		placeholder?: string;
		class?: string;
	} = $props();

	let visible = $state(false);
</script>

<div class="relative">
	<input
		{id}
		{name}
		type={visible ? 'text' : 'password'}
		bind:value
		{required}
		{minlength}
		{autocomplete}
		{placeholder}
		class="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-11 pl-3.5 text-sm text-slate-900 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 {className}"
	/>
	<button
		type="button"
		onclick={() => (visible = !visible)}
		aria-label={visible ? 'Hide password' : 'Show password'}
		aria-pressed={visible}
		title={visible ? 'Hide password' : 'Show password'}
		class="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 cursor-pointer"
	>
		<iconify-icon
			icon={visible ? 'lucide:eye-off' : 'lucide:eye'}
			width="17"
			height="17"
			aria-hidden="true"
		></iconify-icon>
	</button>
</div>
