<script lang="ts" module>
	export type PageItem =
		| { type: 'page'; value: number; key: string }
		| { type: 'ellipsis'; key: string };

	export function buildPaginationItems(
		totalPages: number,
		currentPage: number,
		siblingCount = 1
	): PageItem[] {
		const totalPageNumbers = siblingCount * 2 + 5;
		if (totalPages <= totalPageNumbers) {
			return Array.from({ length: totalPages }, (_, i) => ({
				type: 'page',
				value: i + 1,
				key: `p-${i + 1}`
			}));
		}

		const leftSibling = Math.max(currentPage - siblingCount, 1);
		const rightSibling = Math.min(currentPage + siblingCount, totalPages);
		const showLeftDots = leftSibling > 2;
		const showRightDots = rightSibling < totalPages - 1;

		const items: PageItem[] = [{ type: 'page', value: 1, key: 'p-1' }];

		if (showLeftDots) {
			items.push({ type: 'ellipsis', key: 'e-left' });
		} else {
			for (let p = 2; p < leftSibling; p++) {
				items.push({ type: 'page', value: p, key: `p-${p}` });
			}
		}

		const start = Math.max(leftSibling, 2);
		const end = Math.min(rightSibling, totalPages - 1);
		for (let p = start; p <= end; p++) {
			items.push({ type: 'page', value: p, key: `p-${p}` });
		}

		if (showRightDots) {
			items.push({ type: 'ellipsis', key: 'e-right' });
		} else {
			for (let p = rightSibling + 1; p < totalPages; p++) {
				items.push({ type: 'page', value: p, key: `p-${p}` });
			}
		}

		items.push({ type: 'page', value: totalPages, key: `p-${totalPages}` });
		return items;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		count,
		perPage = 10,
		page = $bindable(1),
		siblingCount = 1,
		class: className = '',
		onPageChange,
		children
	}: {
		count: number;
		perPage?: number;
		page?: number;
		siblingCount?: number;
		class?: string;
		onPageChange?: (nextPage: number) => void;
		children: Snippet<[{ pages: PageItem[]; currentPage: number; totalPages: number; setPage: (p: number) => void }]>;
	} = $props();

	const totalPages = $derived(Math.max(1, Math.ceil(count / Math.max(1, perPage))));
	const currentPage = $derived(Math.min(Math.max(1, page), totalPages));
	const pages = $derived(buildPaginationItems(totalPages, currentPage, siblingCount));

	function setPage(nextPage: number) {
		const clamped = Math.min(Math.max(1, nextPage), totalPages);
		if (clamped === currentPage) return;
		page = clamped;
		onPageChange?.(clamped);
	}
</script>

<nav
	aria-label="pagination"
	data-slot="pagination"
	class="mx-auto flex w-full justify-center {className}"
>
	{@render children({ pages, currentPage, totalPages, setPage })}
</nav>
