import { goto } from '$app/navigation';
import { page } from '$app/state';

class CartStore {
	count = $state(0);
	busyProductId = $state<number | null>(null);
	toast = $state<{ message: string; type: 'success' | 'error' } | null>(null);
	#toastTimer: ReturnType<typeof setTimeout> | null = null;

	setCount(nextCount: number) {
		this.count = Math.max(0, nextCount);
	}

	showToast(message: string, type: 'success' | 'error' = 'success') {
		this.toast = { message, type };
		if (this.#toastTimer) clearTimeout(this.#toastTimer);
		this.#toastTimer = setTimeout(() => {
			this.toast = null;
		}, 3200);
	}

	dismissToast() {
		if (this.#toastTimer) clearTimeout(this.#toastTimer);
		this.toast = null;
	}

	async sync() {
		try {
			const res = await fetch('/api/cart');
			if (!res.ok) return;
			const data = await res.json();
			if (typeof data.itemCount === 'number') {
				this.count = data.itemCount;
			}
		} catch {
			// Ignore transient sync errors
		}
	}

	async add(productId: number, quantity = 1, variantId: number | null = null): Promise<boolean> {
		this.busyProductId = productId;
		try {
			const res = await fetch('/api/cart/add', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ productId, quantity, variantId })
			});

			if (res.status === 401) {
				const redirectTo = encodeURIComponent(`${page.url.pathname}${page.url.search}`);
				await goto(`/login?redirectTo=${redirectTo}`);
				return false;
			}

			const data = await res.json();
			if (!res.ok) {
				this.showToast(data.error || 'Could not add item to cart.', 'error');
				return false;
			}

			if (typeof data.itemCount === 'number') {
				this.count = data.itemCount;
			}
			this.showToast(data.message || 'Added to cart!', 'success');
			return true;
		} catch {
			this.showToast('Network error adding item to cart.', 'error');
			return false;
		} finally {
			this.busyProductId = null;
		}
	}
}

export const cartStore = new CartStore();
