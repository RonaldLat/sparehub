import { db } from '#lib/server/db/index.ts';
import { businessProfile } from '#lib/server/db/schema.ts';
import { eq, asc } from 'drizzle-orm';
import { ensureOutreachColumns } from '#lib/server/outreachColumns.ts';
import {
	deriveBusinessEmail,
	deriveChatbotName,
	deriveWhatsappDigits
} from '#lib/utils/business.ts';

export { deriveChatbotName, deriveBusinessEmail, deriveWhatsappDigits };

export interface ActiveBusiness {
	id: number;
	slug: string;
	name: string;
	tagline: string;
	description: string;
	location: string;
	phone: string;
	whatsapp: string;
	email: string;
	website: string;
	hours: string;
	chatbotName: string;
	logoUrl: string | null;
	heroHeading: string;
	heroSubtext: string;
	isActive: boolean;
}

export const DEFAULT_BUSINESS: ActiveBusiness = {
	id: 0,
	slug: 'sparehub',
	name: 'SpareHub',
	tagline: 'Quality Auto Parts — Delivered Fast',
	description:
		'Your one-stop shop for genuine and aftermarket spare parts in Kenya. Motorcycles, three-wheelers & vehicles.',
	location: 'Nairobi, Kenya',
	phone: '+254 700 000 000',
	whatsapp: '254700000000',
	email: 'hello@sparehub.co.ke',
	website: 'sparehub.co.ke',
	hours: 'Mon–Sat 7:30 AM–6 PM',
	chatbotName: 'Mech',
	logoUrl: null,
	heroHeading: 'Quality Auto Parts\nDelivered Fast',
	heroSubtext:
		'Genuine and aftermarket spare parts for motorcycles, three-wheelers & vehicles. Same-day delivery in Nairobi.',
	isActive: true
};

const CACHE_TTL_MS = 60_000;
let cachedProfile: ActiveBusiness | null = null;
let cacheExpiresAt = 0;

function mapRow(row: typeof businessProfile.$inferSelect): ActiveBusiness {
	const phone = row.phone?.trim() || DEFAULT_BUSINESS.phone;
	const whatsapp =
		row.whatsapp?.trim() ||
		(row.phone ? deriveWhatsappDigits(row.phone) : DEFAULT_BUSINESS.whatsapp);
	const email = row.email?.trim() || deriveBusinessEmail(row.name);

	return {
		id: row.id,
		slug: row.slug,
		name: row.name,
		tagline: row.tagline ?? DEFAULT_BUSINESS.tagline,
		description: row.description ?? DEFAULT_BUSINESS.description,
		location: row.location ?? DEFAULT_BUSINESS.location,
		phone,
		whatsapp,
		email,
		website: row.website ?? DEFAULT_BUSINESS.website,
		hours: row.hours ?? DEFAULT_BUSINESS.hours,
		chatbotName: row.chatbotName?.trim() || deriveChatbotName(row.name),
		logoUrl: row.logoUrl ?? null,
		heroHeading: row.heroHeading ?? DEFAULT_BUSINESS.heroHeading,
		heroSubtext: row.heroSubtext ?? DEFAULT_BUSINESS.heroSubtext,
		isActive: row.isActive ?? false
	};
}

export function invalidateBusinessCache() {
	cachedProfile = null;
	cacheExpiresAt = 0;
}

export async function getActiveBusinessProfile(): Promise<ActiveBusiness> {
	const now = Date.now();
	if (cachedProfile && now < cacheExpiresAt) {
		return cachedProfile;
	}

	try {
		await ensureOutreachColumns();
		const [active] = await db
			.select()
			.from(businessProfile)
			.where(eq(businessProfile.isActive, true))
			.limit(1);

		if (active) {
			cachedProfile = mapRow(active);
			cacheExpiresAt = now + CACHE_TTL_MS;
			return cachedProfile;
		}

		const [first] = await db
			.select()
			.from(businessProfile)
			.orderBy(asc(businessProfile.id))
			.limit(1);

		if (first) {
			cachedProfile = mapRow(first);
			cacheExpiresAt = now + CACHE_TTL_MS;
			return cachedProfile;
		}
	} catch (err) {
		console.error('Failed to load active business profile, using fallback:', err);
	}

	return DEFAULT_BUSINESS;
}

export async function getBusinessBySlug(slug: string): Promise<ActiveBusiness | null> {
	await ensureOutreachColumns();
	const [row] = await db
		.select()
		.from(businessProfile)
		.where(eq(businessProfile.slug, slug))
		.limit(1);
	return row ? mapRow(row) : null;
}
