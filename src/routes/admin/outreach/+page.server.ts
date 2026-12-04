import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import { businessProfile } from '#lib/server/db/schema.ts';
import { and, asc, count, desc, eq, ilike, isNull, ne, or, sql, type SQL } from 'drizzle-orm';
import { isSuperAdmin } from '#lib/server/roles.ts';
import { ensureOutreachColumns } from '#lib/server/outreachColumns.ts';
import { invalidateBusinessCache } from '#lib/server/businessProfile.ts';
import {
	deriveBusinessEmail,
	deriveChatbotName,
	deriveWhatsappDigits,
	slugify
} from '#lib/utils/business.ts';

const PAGE_SIZE = 24;

export type SortKey =
	| 'pending_first'
	| 'reviews_desc'
	| 'reviews_asc'
	| 'sent_first'
	| 'rating_desc'
	| 'name_asc'
	| 'newest';

const VALID_SORTS = new Set<SortKey>([
	'pending_first',
	'reviews_desc',
	'reviews_asc',
	'sent_first',
	'rating_desc',
	'name_asc',
	'newest'
]);

function noWebsiteCondition(): SQL {
	return or(isNull(businessProfile.website), eq(sql`btrim(${businessProfile.website})`, ''))!;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login?redirectTo=/admin/outreach');
	}
	if (!isSuperAdmin(locals.role)) {
		throw redirect(302, '/admin');
	}

	await ensureOutreachColumns();

	const q = (url.searchParams.get('q') ?? '').trim();
	const sentFilter = url.searchParams.get('sent') ?? 'all';
	const siteFilter = url.searchParams.get('site') ?? 'no_website';
	const sortParam = url.searchParams.get('sort') ?? 'pending_first';
	const sort: SortKey = VALID_SORTS.has(sortParam as SortKey)
		? (sortParam as SortKey)
		: 'pending_first';
	const pageParam = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const requestedPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

	const conditions: SQL[] = [];

	if (siteFilter === 'no_website') {
		conditions.push(noWebsiteCondition());
	} else if (siteFilter === 'has_website') {
		conditions.push(
			and(
				sql`${businessProfile.website} IS NOT NULL`,
				sql`btrim(${businessProfile.website}) <> ''`
			)!
		);
	}

	if (sentFilter === 'unsent') {
		conditions.push(eq(businessProfile.outreachSent, false));
	} else if (sentFilter === 'sent') {
		conditions.push(eq(businessProfile.outreachSent, true));
	}

	if (q) {
		const pattern = `%${q}%`;
		conditions.push(
			or(
				ilike(businessProfile.name, pattern),
				ilike(businessProfile.location, pattern),
				ilike(businessProfile.phone, pattern),
				ilike(businessProfile.whatsapp, pattern),
				ilike(businessProfile.slug, pattern)
			)!
		);
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const [{ total }] = await db
		.select({ total: count() })
		.from(businessProfile)
		.where(whereClause);

	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const safePage = Math.min(requestedPage, totalPages);

	const reviewsExpr = sql`COALESCE(${businessProfile.reviewsCount}, 0)`;
	const ratingExpr = sql`COALESCE(${businessProfile.rating}, 0)`;

	let orderByCols;
	switch (sort) {
		case 'reviews_desc':
			orderByCols = [desc(reviewsExpr), asc(businessProfile.name)];
			break;
		case 'reviews_asc':
			orderByCols = [asc(reviewsExpr), asc(businessProfile.name)];
			break;
		case 'sent_first':
			orderByCols = [
				desc(businessProfile.outreachSent),
				desc(businessProfile.outreachSentAt),
				desc(reviewsExpr)
			];
			break;
		case 'rating_desc':
			orderByCols = [desc(ratingExpr), desc(reviewsExpr), asc(businessProfile.name)];
			break;
		case 'name_asc':
			orderByCols = [asc(businessProfile.name)];
			break;
		case 'newest':
			orderByCols = [desc(businessProfile.createdAt), desc(businessProfile.id)];
			break;
		case 'pending_first':
		default:
			orderByCols = [
				asc(businessProfile.outreachSent),
				desc(reviewsExpr),
				asc(businessProfile.name)
			];
			break;
	}

	const profiles = await db
		.select()
		.from(businessProfile)
		.where(whereClause)
		.orderBy(...orderByCols)
		.limit(PAGE_SIZE)
		.offset((safePage - 1) * PAGE_SIZE);

	const [{ totalNoWebsite }] = await db
		.select({ totalNoWebsite: count() })
		.from(businessProfile)
		.where(noWebsiteCondition());

	const [{ sentNoWebsite }] = await db
		.select({ sentNoWebsite: count() })
		.from(businessProfile)
		.where(and(noWebsiteCondition(), eq(businessProfile.outreachSent, true)));

	const [{ totalAll }] = await db.select({ totalAll: count() }).from(businessProfile);

	return {
		profiles,
		filters: {
			q,
			sent: sentFilter,
			site: siteFilter,
			sort
		},
		stats: {
			totalAll,
			totalNoWebsite,
			sentNoWebsite,
			pendingNoWebsite: Math.max(0, totalNoWebsite - sentNoWebsite)
		},
		pagination: {
			page: safePage,
			perPage: PAGE_SIZE,
			total,
			totalPages
		}
	};
};

export const actions: Actions = {
	markSent: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Admin access required.' });
		}

		await ensureOutreachColumns();

		const fd = await request.formData();
		const id = Number.parseInt(String(fd.get('id') ?? ''), 10);
		const sent = String(fd.get('sent') ?? 'true') === 'true';
		const optionRaw = String(fd.get('option') ?? '').trim();
		const option = optionRaw === 'A' || optionRaw === 'B' || optionRaw === 'custom' ? optionRaw : null;
		const messageRaw = String(fd.get('message') ?? '').trim();

		if (!Number.isInteger(id)) {
			return fail(400, { error: 'Invalid business profile ID.' });
		}

		const sentAt = sent ? new Date() : null;
		await db
			.update(businessProfile)
			.set({
				outreachSent: sent,
				outreachSentAt: sentAt,
				...(option ? { outreachOption: option } : {}),
				...(messageRaw ? { outreachMessage: messageRaw } : {}),
				updatedAt: new Date()
			})
			.where(eq(businessProfile.id, id));

		return {
			success: sent ? 'Marked outreach as sent.' : 'Reset outreach status to not sent.',
			updatedId: id,
			outreachSent: sent,
			outreachSentAt: sentAt?.toISOString() ?? null,
			outreachOption: option,
			outreachMessage: messageRaw || null
		};
	},

	saveMessage: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Admin access required.' });
		}

		await ensureOutreachColumns();

		const fd = await request.formData();
		const id = Number.parseInt(String(fd.get('id') ?? ''), 10);
		const message = String(fd.get('message') ?? '').trim();
		const optionRaw = String(fd.get('option') ?? 'custom').trim();
		const option = optionRaw === 'A' || optionRaw === 'B' || optionRaw === 'custom' ? optionRaw : 'custom';
		const markAsSent = String(fd.get('markAsSent') ?? 'false') === 'true';

		if (!Number.isInteger(id) || !message) {
			return fail(400, { error: 'Valid profile ID and message are required.' });
		}

		const now = new Date();
		await db
			.update(businessProfile)
			.set({
				outreachOption: option,
				outreachMessage: message,
				...(markAsSent ? { outreachSent: true, outreachSentAt: now } : {}),
				updatedAt: now
			})
			.where(eq(businessProfile.id, id));

		return {
			success: markAsSent ? 'Saved custom message & marked sent.' : 'Saved custom outreach draft.',
			updatedId: id,
			outreachSent: markAsSent,
			outreachSentAt: markAsSent ? now.toISOString() : null,
			outreachOption: option,
			outreachMessage: message
		};
	},

	createBusiness: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Admin access required.' });
		}

		await ensureOutreachColumns();

		const fd = await request.formData();
		const name = String(fd.get('name') ?? '').trim();
		const slugInput = String(fd.get('slug') ?? '').trim();
		const slug = slugify(slugInput || name);
		const phone = String(fd.get('phone') ?? '').trim() || null;
		const whatsappInput = String(fd.get('whatsapp') ?? '').trim();
		const whatsapp = whatsappInput || (phone ? deriveWhatsappDigits(phone) : null);
		const location = String(fd.get('location') ?? '').trim() || 'Nairobi';
		const website = String(fd.get('website') ?? '').trim() || null;
		const googleMapsUrl = String(fd.get('googleMapsUrl') ?? '').trim() || null;
		const reviewsRaw = Number.parseInt(String(fd.get('reviewsCount') ?? '0'), 10);
		const reviewsCount = Number.isFinite(reviewsRaw) && reviewsRaw >= 0 ? reviewsRaw : 0;
		const ratingRaw = Number.parseFloat(String(fd.get('rating') ?? ''));
		const rating = Number.isFinite(ratingRaw) && ratingRaw >= 0 && ratingRaw <= 5 ? ratingRaw : null;
		const hours = String(fd.get('hours') ?? '').trim() || 'Mon–Sat 8:00 AM–6:00 PM';
		const tagline = String(fd.get('tagline') ?? '').trim() || 'Quality Auto Spares — Delivered Fast';

		if (!name || !slug) {
			return fail(400, { error: 'Business name and valid slug are required.' });
		}
		if (!whatsapp) {
			return fail(400, { error: 'Phone or WhatsApp number is required.' });
		}

		const existing = await db
			.select({ id: businessProfile.id })
			.from(businessProfile)
			.where(eq(businessProfile.slug, slug))
			.limit(1);
		if (existing.length > 0) {
			return fail(400, { error: `The slug "/${slug}" is already in use.` });
		}

		await db.insert(businessProfile).values({
			name,
			slug,
			tagline,
			description: `${name} — Genuine and aftermarket spare parts in ${location}. Browse prices, check stock, and order fast.`,
			location,
			phone,
			whatsapp,
			email: deriveBusinessEmail(name),
			website,
			hours,
			chatbotName: deriveChatbotName(name),
			heroHeading: 'Quality Auto Parts\nDelivered Fast',
			heroSubtext: `Genuine and aftermarket spare parts from ${name} in ${location}. View parts, delivery options, and call directly.`,
			niche: 'Auto Spares',
			reviewsCount,
			rating,
			googleMapsUrl,
			outreachSent: false,
			isActive: false
		});

		invalidateBusinessCache();
		return { success: `Added "${name}" (/${slug}) to outreach queue.` };
	},

	updateBusiness: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Admin access required.' });
		}

		await ensureOutreachColumns();

		const fd = await request.formData();
		const id = Number.parseInt(String(fd.get('id') ?? ''), 10);
		const name = String(fd.get('name') ?? '').trim();
		const slugInput = String(fd.get('slug') ?? '').trim();
		const slug = slugify(slugInput || name);
		const phone = String(fd.get('phone') ?? '').trim() || null;
		const whatsappInput = String(fd.get('whatsapp') ?? '').trim();
		const whatsapp = whatsappInput || (phone ? deriveWhatsappDigits(phone) : null);
		const emailInput = String(fd.get('email') ?? '').trim();
		const email = emailInput || deriveBusinessEmail(name);
		const location = String(fd.get('location') ?? '').trim() || 'Nairobi';
		const website = String(fd.get('website') ?? '').trim() || null;
		const googleMapsUrl = String(fd.get('googleMapsUrl') ?? '').trim() || null;
		const reviewsRaw = Number.parseInt(String(fd.get('reviewsCount') ?? '0'), 10);
		const reviewsCount = Number.isFinite(reviewsRaw) && reviewsRaw >= 0 ? reviewsRaw : 0;
		const ratingRaw = Number.parseFloat(String(fd.get('rating') ?? ''));
		const rating = Number.isFinite(ratingRaw) && ratingRaw >= 0 && ratingRaw <= 5 ? ratingRaw : null;
		const hours = String(fd.get('hours') ?? '').trim() || null;
		const tagline = String(fd.get('tagline') ?? '').trim() || null;
		const chatbotInput = String(fd.get('chatbotName') ?? '').trim();
		const chatbotName = chatbotInput || deriveChatbotName(name);

		if (!Number.isInteger(id) || !name || !slug) {
			return fail(400, { error: 'Valid business ID, name, and slug are required.' });
		}

		const duplicate = await db
			.select({ id: businessProfile.id })
			.from(businessProfile)
			.where(and(eq(businessProfile.slug, slug), ne(businessProfile.id, id)))
			.limit(1);
		if (duplicate.length > 0) {
			return fail(400, { error: `The slug "/${slug}" is already used by another profile.` });
		}

		await db
			.update(businessProfile)
			.set({
				name,
				slug,
				phone,
				whatsapp,
				email,
				location,
				website,
				googleMapsUrl,
				reviewsCount,
				rating,
				hours,
				tagline,
				chatbotName,
				updatedAt: new Date()
			})
			.where(eq(businessProfile.id, id));

		invalidateBusinessCache();
		return { success: `Updated "${name}" (/${slug}).` };
	}
};
