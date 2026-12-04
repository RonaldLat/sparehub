import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import { businessProfile } from '#lib/server/db/schema.ts';
import { and, count, desc, eq, ne } from 'drizzle-orm';
import { invalidateBusinessCache } from '#lib/server/businessProfile.ts';
import { isSuperAdmin } from '#lib/server/roles.ts';
import { ensureOutreachColumns } from '#lib/server/outreachColumns.ts';
import {
	deriveBusinessEmail,
	deriveChatbotName,
	deriveWhatsappDigits,
	slugify
} from '#lib/utils/business.ts';

const PAGE_SIZE = 6;

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login?redirectTo=/admin/business');
	}
	if (!isSuperAdmin(locals.role)) {
		throw redirect(302, '/admin');
	}

	await ensureOutreachColumns();

	const pageParam = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const requestedPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

	const [{ total }] = await db.select({ total: count() }).from(businessProfile);
	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const safePage = Math.min(requestedPage, totalPages);

	const profiles = await db
		.select()
		.from(businessProfile)
		.orderBy(desc(businessProfile.createdAt), desc(businessProfile.id))
		.limit(PAGE_SIZE)
		.offset((safePage - 1) * PAGE_SIZE);

	return {
		profiles,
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
