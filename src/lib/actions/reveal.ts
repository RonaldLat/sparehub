export interface RevealOptions {
	delay?: number;
}

export function reveal(node: HTMLElement, options: RevealOptions = {}) {
	if (typeof window === 'undefined') return;

	if (options.delay) {
		node.style.setProperty('--reveal-delay', `${options.delay}ms`);
	}

	const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (prefersReduced || !('IntersectionObserver' in window)) {
		return;
	}

	const rect = node.getBoundingClientRect();
	if (rect.top < window.innerHeight * 0.94) {
		return;
	}

	node.classList.add('reveal-item');

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					node.classList.add('is-visible');
					observer.unobserve(node);
				}
			}
		},
		{
			threshold: 0.08,
			rootMargin: '0px 0px -28px 0px'
		}
	);

	observer.observe(node);

	return {
		update(next: RevealOptions = {}) {
			if (next.delay !== undefined) {
				node.style.setProperty('--reveal-delay', `${next.delay}ms`);
			}
		},
		destroy() {
			observer.disconnect();
		}
	};
}
