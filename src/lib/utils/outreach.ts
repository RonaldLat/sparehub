import { deriveWhatsappDigits } from './business.ts';

export const DEMO_BASE_URL = 'https://sparehub-ke.netlify.app';
export const DEFAULT_SENDER_NAME = 'Ronald';

export type OutreachOption = 'A' | 'B';

export function toPossessive(businessName: string): string {
	const trimmed = businessName.trim();
	if (!trimmed) return "your shop's";
	return trimmed.endsWith('s') || trimmed.endsWith('S') ? `${trimmed}'` : `${trimmed}'s`;
}

export function buildDemoUrl(slug: string, baseUrl = DEMO_BASE_URL): string {
	const cleanBase = (baseUrl.trim() || DEMO_BASE_URL).replace(/\/+$/, '');
	const cleanSlug = slug.trim().replace(/^\/+/, '');
	return `${cleanBase}/${cleanSlug}`;
}

export function buildOutreachMessage(params: {
	businessName: string;
	slug: string;
	option: OutreachOption;
	baseUrl?: string;
	senderName?: string;
}): string {
	const sender = params.senderName?.trim() || DEFAULT_SENDER_NAME;
	const possessive = toPossessive(params.businessName);
	const demoUrl = buildDemoUrl(params.slug, params.baseUrl);

	const intro = `Hi, I'm ${sender}, a developer in Nairobi. ${possessive} Google listing doesn't have a website, so I made a quick demo with your prices, delivery and a one-tap call button: ${demoUrl} (the reviews, products and prices are for demo only).`;

	if (params.option === 'A') {
		return `${intro}\n\nInstead of sending manual price lists or answering repeated stock questions over WhatsApp, would a website like this help your customers order faster?`;
	}

	return `${intro}\n\nWould a website like this be useful to capture direct customer orders right from your Google listing?`;
}

export function isLikelyKenyanMobile(phoneOrWhatsapp: string): boolean {
	const digits = deriveWhatsappDigits(phoneOrWhatsapp);
	return digits.startsWith('2547') || digits.startsWith('2541');
}

export function buildWhatsAppOutreachUrl(
	phoneOrWhatsapp: string,
	message: string,
	isAndroidDevice = false
): { href: string; fallbackHref: string; digits: string } {
	const digits = deriveWhatsappDigits(phoneOrWhatsapp);
	if (!digits) {
		return { href: '#', fallbackHref: '#', digits: '' };
	}

	const encoded = encodeURIComponent(message);
	const fallbackHref = `https://wa.me/${digits}?text=${encoded}`;

	if (isAndroidDevice) {
		const href = `intent://send/?phone=${digits}&text=${encoded}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;S.browser_fallback_url=${encodeURIComponent(fallbackHref)};end`;
		return { href, fallbackHref, digits };
	}

	return { href: fallbackHref, fallbackHref, digits };
}

export function isAndroidUserAgent(): boolean {
	return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
}

export function launchWhatsAppBusiness(phoneOrWhatsapp: string, message: string): boolean {
	const android = isAndroidUserAgent();
	const { href, fallbackHref, digits } = buildWhatsAppOutreachUrl(
		phoneOrWhatsapp,
		message,
		android
	);
	if (!digits || typeof window === 'undefined') return false;

	if (android) {
		window.location.href = href;
	} else {
		window.open(fallbackHref, '_blank', 'noopener,noreferrer');
	}
	return true;
}
