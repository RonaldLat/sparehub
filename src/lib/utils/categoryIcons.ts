export const CATEGORY_ICONS: Record<string, string> = {
	engine: 'lucide:cog',
	electrical: 'lucide:zap',
	suspension: 'lucide:wrench',
	brakes: 'lucide:disc',
	body: 'lucide:car-front',
	transmission: 'lucide:link-2',
	filters: 'lucide:filter',
	lubricants: 'lucide:droplets'
};

export function getCategoryIcon(slug: string): string {
	return CATEGORY_ICONS[slug] ?? 'lucide:package';
}
