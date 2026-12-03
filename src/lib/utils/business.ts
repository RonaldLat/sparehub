export function slugify(text: string): string {
	return text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

export function deriveChatbotName(businessName: string): string {
	const firstWord = businessName
		.trim()
		.split(/\s+/)
		.find((w) => w.length > 0);
	return firstWord || 'Mech';
}

export function deriveBusinessEmail(businessName: string): string {
	const domainBase = businessName
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '');
	return `hello@${domainBase || 'sparehub'}.co.ke`;
}

export function deriveWhatsappDigits(phone: string): string {
	const digits = phone.replace(/\D/g, '');
	if (!digits) return '';
	if (digits.startsWith('0') && digits.length >= 9) {
		return `254${digits.slice(1)}`;
	}
	return digits;
}

export function formatTelHref(phone: string): string {
	const cleaned = phone.replace(/[^\d+]/g, '');
	return cleaned ? `tel:${cleaned}` : '#';
}
