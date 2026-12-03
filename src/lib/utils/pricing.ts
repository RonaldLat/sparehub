export type FulfillmentMethod = 'pickup' | 'local_delivery' | 'shipping';

export function getEffectivePrice(basePrice: number, discount?: number | null): number {
	if (!discount || discount <= 0) return basePrice;
	const clamped = Math.min(Math.max(discount, 0), 100);
	return Math.round(basePrice * (1 - clamped / 100));
}

export function getFulfillmentFee(fulfillmentType: FulfillmentMethod, subtotal: number): number {
	if (subtotal <= 0) return 0;
	if (fulfillmentType === 'pickup') return 0;
	if (fulfillmentType === 'local_delivery') {
		return subtotal >= 5000 ? 0 : 300;
	}
	return subtotal >= 10000 ? 0 : 500;
}

export function formatKES(price: number): string {
	return `KES ${Math.round(price).toLocaleString()}`;
}
