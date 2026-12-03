<script lang="ts">
	import { formatKES } from '#lib/utils/pricing.ts';

	interface SuggestedPart {
		name: string;
		slug: string;
		price: number;
		brand: string | null;
		stock: number;
	}

	interface ChatMessage {
		role: 'user' | 'assistant';
		content: string;
		parts?: SuggestedPart[];
	}

	let {
		businessName = 'SpareHub',
		businessSlug = 'sparehub',
		botName = 'Mech'
	}: { businessName?: string; businessSlug?: string; botName?: string } = $props();

	let open = $state(false);
	let input = $state('');
	let loading = $state(false);
	let messages = $state<ChatMessage[]>([]);

	const greeting = $derived(
		`Hi! I'm ${botName}, your ${businessName} parts assistant. Ask me about part compatibility, SKUs, or Nairobi delivery.`
	);

	const quickPrompts = [
		'Parts for Suzuki GN125',
		'Brake pads for Toyota Corolla',
		'Nairobi delivery rates'
	];

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) {
			open = false;
		}
	}

	async function sendMessage(text?: string) {
		const trimmed = (text ?? input).trim();
		if (!trimmed || loading) return;

		if (!text) input = '';
		const history = messages.map(({ role, content }) => ({ role, content }));
		messages = [...messages, { role: 'user', content: trimmed }];
		loading = true;

		try {
			const res = await fetch('/api/chat', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ message: trimmed, history, businessSlug })
			});
			const data = await res.json();
			if (!res.ok) {
				messages = [
					...messages,
					{ role: 'assistant', content: data.error || 'Could not reach assistant.' }
				];
				return;
			}
			messages = [
				...messages,
				{
					role: 'assistant',
					content: data.reply,
					parts: data.suggestedParts ?? []
				}
			];
		} catch {
			messages = [
				...messages,
				{ role: 'assistant', content: 'Network error. Please try again.' }
			];
		} finally {
			loading = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Floating Chat Launcher -->
<div class="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
	{#if open}
		<div
			role="dialog"
			aria-label="{botName} Parts Assistant"
			class="flex h-[30rem] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
		>
			<!-- Header -->
			<div class="flex items-center justify-between bg-navy-900 px-4 py-3 text-white">
				<div class="flex items-center gap-2.5">
					<span class="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-xs font-black">
						🔧
					</span>
					<div>
						<div class="text-sm font-bold leading-tight">{botName}</div>
						<div class="text-[11px] text-slate-300">{businessName} Parts Specialist</div>
					</div>
				</div>
				<button
					type="button"
					onclick={() => (open = false)}
					aria-label="Close chat"
					class="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
				>
					<svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			</div>

			<!-- Messages -->
			<div class="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 text-sm">
				<div class="flex flex-col items-start">
					<div class="max-w-[85%] rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-800">
						{greeting}
					</div>
				</div>

				{#each messages as msg}
					<div class="flex flex-col {msg.role === 'user' ? 'items-end' : 'items-start'}">
						<div
							class="max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 {msg.role === 'user'
								? 'bg-accent text-white'
								: 'border border-slate-200 bg-white text-slate-800'}"
						>
							{msg.content}
						</div>

						{#if msg.parts && msg.parts.length > 0}
							<div class="mt-2 flex w-[85%] flex-col gap-1.5">
								{#each msg.parts as p}
									<a
										href="/parts/{p.slug}"
										class="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs transition hover:border-accent"
									>
										<span class="truncate font-semibold text-slate-900">{p.name}</span>
										<span class="ml-2 shrink-0 font-bold text-accent">{formatKES(p.price)}</span>
									</a>
								{/each}
							</div>
						{/if}
					</div>
				{/each}

				{#if loading}
					<div class="inline-block rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-400">
						{botName} is checking catalog…
					</div>
				{/if}

				{#if messages.length === 0}
					<div class="flex flex-wrap gap-1.5 pt-2">
						{#each quickPrompts as prompt}
							<button
								type="button"
								onclick={() => sendMessage(prompt)}
								class="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-accent hover:text-accent"
							>
								{prompt}
							</button>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Input -->
			<form
				onsubmit={(e) => {
					e.preventDefault();
					sendMessage();
				}}
				class="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
			>
				<input
					type="text"
					bind:value={input}
					placeholder="Ask about a vehicle or part..."
					aria-label="Message {botName}"
					class="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-accent focus:ring-2 focus:ring-accent/20"
				/>
				<button
					type="submit"
					disabled={loading || !input.trim()}
					class="rounded-lg bg-accent px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-50"
				>
					Send
				</button>
			</form>
		</div>
	{:else}
		<button
			type="button"
			onclick={() => (open = true)}
			class="flex items-center gap-2 rounded-full bg-navy-900 px-4 py-3 text-sm font-bold text-white shadow-xl ring-2 ring-accent/40 transition hover:bg-accent"
		>
			<span>🔧</span>
			<span>Ask {botName}</span>
		</button>
	{/if}
</div>
