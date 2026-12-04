import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import { businessProfile } from '#lib/server/db/schema.ts';
import { and, asc, count, desc, eq, ilike, isNull, ne, or, sql, type SQL } from 'drizzle-orm';
import { invalidateBusinessCache } from '#lib/server/businessProfile.ts';
import { isSuperAdmin } from '#lib/server/roles.ts';
import { ensureOutreachColumns } from '#lib/server/outreachColumns.ts';
import {
	deriveBusinessEmail,
	deriveChatbotName,
	deriveWhatsappDigits,
	slugify
} from '#lib/utils/business.ts';

const PAGE_SIZE = 18;

export type BusinessSortKey =
	| 'active_first'
	| 'newest'
	| 'reviews_desc'
	| 'reviews_asc'
	| 'rating_desc'
	| 'name_asc';

const VALID_SORTS = new Set<BusinessSortKey>([
	'active_first',
	'newest',
	'reviews_desc',
	'reviews_asc',
	'rating_desc',
	'name_asc'
]);

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login?redirectTo=/admin/business');
	}
	if (!isSuperAdmin(locals.role)) {
		throw redirect(302, '/admin');
	}

	await ensureOutreachColumns();

	const q = (url.searchParams.get('q') ?? '').trim();
	const statusFilter = url.searchParams.get('status') ?? 'all';
	const siteFilter = url.searchParams.get('site') ?? 'all';
	const outreachFilter = url.searchParams.get('outreach') ?? 'all';
	const sortParam = url.searchParams.get('sort') ?? 'active_first';
	const sort: BusinessSortKey = VALID_SORTS.has(sortParam as BusinessSortKey)
		? (sortParam as BusinessSortKey)
		: 'active_first';
	const pageParam = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const requestedPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

	const conditions: SQL[] = [];

	if (statusFilter === 'active') {
		conditions.push(eq(businessProfile.isActive, true));
	} else if (statusFilter === 'standby') {
		conditions.push(eq(businessProfile.isActive, false));
	}

	if (siteFilter === 'no_website') {
		conditions.push(
			or(isNull(businessProfile.website), eq(sql`btrim(${businessProfile.website})`, ''))!
		);
	} else if (siteFilter === 'has_website') {
		conditions.push(
			and(
				sql`${businessProfile.website} IS NOT NULL`,
				sql`btrim(${businessProfile.website}) <> ''`
			)!
		);
	}

	if (outreachFilter === 'sent') {
		conditions.push(eq(businessProfile.outreachSent, true));
	} else if (outreachFilter === 'unsent') {
		conditions.push(eq(businessProfile.outreachSent, false));
	}

	if (q) {
		const pattern = `%${q}%`;
		conditions.push(
			or(
				ilike(businessProfile.name, pattern),
				ilike(businessProfile.slug, pattern),
				ilike(businessProfile.location, pattern),
				ilike(businessProfile.phone, pattern),
				ilike(businessProfile.email, pattern)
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
		case 'newest':
			orderByCols = [desc(businessProfile.createdAt), desc(businessProfile.id)];
			break;
		case 'reviews_desc':
			orderByCols = [desc(reviewsExpr), asc(businessProfile.name)];
			break;
		case 'reviews_asc':
			orderByCols = [asc(reviewsExpr), asc(businessProfile.name)];
			break;
		case 'rating_desc':
			orderByCols = [desc(ratingExpr), desc(reviewsExpr), asc(businessProfile.name)];
			break;
		case 'name_asc':
			orderByCols = [asc(businessProfile.name)];
			break;
		case 'active_first':
		default:
			orderByCols = [
				desc(businessProfile.isActive),
				desc(businessProfile.createdAt),
				desc(businessProfile.id)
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

	return {
		profiles,
		filters: {
			q,
			status: statusFilter,
			site: siteFilter,
			outreach: outreachFilter,
			sort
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
	createProfile: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Admin access required.' });
		}
		const fd = await request.formData();

		const name = String(fd.get('name') ?? '').trim();
		const slugInput = String(fd.get('slug') ?? '').trim();
		const slug = slugify(slugInput || name);
		const chatbotInput = String(fd.get('chatbotName') ?? '').trim();
		const chatbotName = chatbotInput || deriveChatbotName(name);
		const phone = String(fd.get('phone') ?? '').trim() || null;
		const whatsappInput = String(fd.get('whatsapp') ?? '').trim();
		const whatsapp = whatsappInput || (phone ? deriveWhatsappDigits(phone) : null);
		const emailInput = String(fd.get('email') ?? '').trim();
		const email = emailInput || deriveBusinessEmail(name);

		if (!name || !slug) {
			return fail(400, { error: 'Business name and valid slug are required.' });
		}

		const existing = await db
			.select({ id: businessProfile.id })
			.from(businessProfile)
			.where(eq(businessProfile.slug, slug))
			.limit(1);
		if (existing.length > 0) {
			return fail(400, { error: `The slug "/${slug}" is already in use.` });
		}

		const isActive = fd.get('isActive') === 'on';
		if (isActive) {
			await db.update(businessProfile).set({ isActive: false });
		}

		try {
			await db.insert(businessProfile).values({
				name,
				slug,
				tagline: String(fd.get('tagline') ?? '').trim() || null,
				description: String(fd.get('description') ?? '').trim() || null,
				location: String(fd.get('location') ?? '').trim() || null,
				phone,
				whatsapp,
				email,
				website: String(fd.get('website') ?? '').trim() || null,
				hours: String(fd.get('hours') ?? '').trim() || null,
				chatbotName,
				heroHeading: String(fd.get('heroHeading') ?? '').trim() || null,
				heroSubtext: String(fd.get('heroSubtext') ?? '').trim() || null,
				isActive
			});
			invalidateBusinessCache();
			return { success: `Created business profile "${name}" at /${slug}.` };
		} catch {
			return fail(400, { error: 'Could not create profile (check fields or duplicate slug).' });
		}
	},

	updateProfile: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Admin access required.' });
		}
		const fd = await request.formData();
		const id = Number.parseInt(String(fd.get('id') ?? ''), 10);
		const name = String(fd.get('name') ?? '').trim();
		const slugInput = String(fd.get('slug') ?? '').trim();
		const slug = slugify(slugInput || name);
		const chatbotInput = String(fd.get('chatbotName') ?? '').trim();
		const chatbotName = chatbotInput || deriveChatbotName(name);
		const phone = String(fd.get('phone') ?? '').trim() || null;
		const whatsappInput = String(fd.get('whatsapp') ?? '').trim();
		const whatsapp = whatsappInput || (phone ? deriveWhatsappDigits(phone) : null);
		const emailInput = String(fd.get('email') ?? '').trim();
		const email = emailInput || deriveBusinessEmail(name);

		if (!Number.isInteger(id) || !name || !slug) {
			return fail(400, { error: 'Valid profile ID, name, and slug are required.' });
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
				tagline: String(fd.get('tagline') ?? '').trim() || null,
				description: String(fd.get('description') ?? '').trim() || null,
				location: String(fd.get('location') ?? '').trim() || null,
				phone,
				whatsapp,
				email,
				website: String(fd.get('website') ?? '').trim() || null,
				hours: String(fd.get('hours') ?? '').trim() || null,
				chatbotName,
				heroHeading: String(fd.get('heroHeading') ?? '').trim() || null,
				heroSubtext: String(fd.get('heroSubtext') ?? '').trim() || null,
				updatedAt: new Date()
			})
			.where(eq(businessProfile.id, id));

		invalidateBusinessCache();
		return { success: `Updated "${name}" (/${slug}).` };
	},

	setActive: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Admin access required.' });
		}
		const fd = await request.formData();
		const id = Number.parseInt(String(fd.get('id') ?? ''), 10);
		if (!Number.isInteger(id)) {
			return fail(400, { error: 'Invalid profile ID.' });
		}

		await db.update(businessProfile).set({ isActive: false });
		await db
			.update(businessProfile)
			.set({ isActive: true, updatedAt: new Date() })
			.where(eq(businessProfile.id, id));

		invalidateBusinessCache();
		return { success: 'Active business profile switched.' };
	},

	deleteProfile: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Admin access required.' });
		}
		const fd = await request.formData();
		const id = Number.parseInt(String(fd.get('id') ?? ''), 10);
		if (!Number.isInteger(id)) {
			return fail(400, { error: 'Invalid profile ID.' });
		}

		const [row] = await db
			.select()
			.from(businessProfile)
			.where(eq(businessProfile.id, id))
			.limit(1);

		if (!row) {
			return fail(404, { error: 'Profile not found.' });
		}
		if (row.isActive) {
			return fail(400, { error: 'Cannot delete the currently active business profile.' });
		}

		await db.delete(businessProfile).where(eq(businessProfile.id, id));
		invalidateBusinessCache();
		return { success: `Deleted "${row.name}".` };
	}
};
