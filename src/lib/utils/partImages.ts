const PART_ASSET_BY_SLUG: Record<string, string> = {
	'accelerator-cable': '/images/parts/accelerator-cable.jpg',
	'cam-chain-88-links': '/images/parts/cam-chain-88-links.jpg',
	'piston-ring-set-std': '/images/parts/piston-ring-set-std.jpg',
	'cylinder-head-bolt': '/images/parts/cylinder-head-bolt.jpg',
	'block-bearing': '/images/parts/block-bearing.jpg',
	'main-wiring-harness': '/images/parts/main-wiring-harness.jpg',
	'spark-plug-iridium': '/images/parts/spark-plug-iridium.jpg',
	'headlight-bulb-h4': '/images/parts/headlight-bulb-h4.jpg',
	'rear-shock-absorber': '/images/parts/rear-shock-absorber.jpg',
	'bellow-dust-cover': '/images/parts/bellow-dust-cover.jpg',
	'brake-pad-set-front': '/images/parts/brake-pad-set-front.jpg',
	'clutch-cable-assembly': '/images/parts/clutch-cable-assembly.jpg',
	'side-mirror-universal': '/images/parts/side-mirror-universal.jpg',
	'ball-bearing-6302': '/images/parts/ball-bearing-6302.jpg',
	'drive-chain-428h': '/images/parts/drive-chain-428h.jpg',
	'air-filter-element-bs-iii': '/images/parts/air-filter-element-bs-iii.jpg',
	'oil-filter': '/images/parts/oil-filter.jpg',
	'fuel-filter-element': '/images/parts/fuel-filter-element.jpg',
	'brake-fluid-dot-4': '/images/parts/brake-fluid-dot-4.jpg',
	'engine-oil-20w-50-4l': '/images/parts/engine-oil-20w-50-4l.jpg'
};

const CATEGORY_ASSET_BY_SLUG: Record<string, string> = {
	engine: '/images/parts/engine.svg',
	electrical: '/images/parts/electrical.svg',
	suspension: '/images/parts/suspension.svg',
	brakes: '/images/parts/brakes.svg',
	body: '/images/parts/body.svg',
	transmission: '/images/parts/transmission.svg',
	filters: '/images/parts/filters.svg',
	lubricants: '/images/parts/lubricants.svg'
};

export function resolvePartImage(
	dbImage: string | null | undefined,
	slug: string,
	categorySlug?: string | null
): string | null {
	const trimmed = dbImage?.trim() ?? '';
	const isLegacySvg =
		trimmed.startsWith('/images/parts/') && trimmed.endsWith('.svg');

	if (trimmed.length > 0 && !isLegacySvg) {
		return trimmed;
	}
	if (PART_ASSET_BY_SLUG[slug]) {
		return PART_ASSET_BY_SLUG[slug];
	}
	if (trimmed.length > 0) {
		return trimmed;
	}
	if (categorySlug && CATEGORY_ASSET_BY_SLUG[categorySlug]) {
		return CATEGORY_ASSET_BY_SLUG[categorySlug];
	}
	return null;
}

export function getSeedPartImage(slug: string, categorySlug: string): string {
	return PART_ASSET_BY_SLUG[slug] ?? CATEGORY_ASSET_BY_SLUG[categorySlug] ?? '/images/parts/engine.svg';
}
