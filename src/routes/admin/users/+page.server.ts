import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/schema.ts';
import {
	USER_ROLES,
	countAdmins,
	isEnvAdminEmail,
	isSuperAdmin,
	normalizeRole,
	type UserRole
} from '#lib/server/roles.ts';
import { count, desc, eq, ilike, or } from 'drizzle-orm';

const PAGE_SIZE = 12;

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		throw redirect(302, '/login?redirectTo=/admin/users');
	}
	if (!isSuperAdmin(locals.role)) {
		throw redirect(302, '/admin');
	}

	const q = (url.searchParams.get('q') ?? '').trim();
	const pageParam = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const requestedPage = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

	const whereClause = q
		? or(ilike(user.name, `%${q}%`), ilike(user.email, `%${q}%`), ilike(user.phone, `%${q}%`))
		: undefined;

	const [{ total }] = await db.select({ total: count() }).from(user).where(whereClause);
	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const safePage = Math.min(requestedPage, totalPages);

	const rows = await db
		.select({
			id: user.id,
			name: user.name,
			email: user.email,
			phone: user.phone,
			role: user.role,
			createdAt: user.createdAt
		})
		.from(user)
		.where(whereClause)
		.orderBy(desc(user.createdAt))
		.limit(PAGE_SIZE)
		.offset((safePage - 1) * PAGE_SIZE);

	return {
		users: rows.map((u) => ({
			...u,
			effectiveRole: isEnvAdminEmail(u.email) ? ('admin' as UserRole) : normalizeRole(u.role),
			isEnvAdmin: isEnvAdminEmail(u.email)
		})),
		query: q,
		pagination: {
			page: safePage,
			perPage: PAGE_SIZE,
			total,
			totalPages
		}
	};
};

export const actions: Actions = {
	updateRole: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!isSuperAdmin(locals.role)) {
			return fail(403, { error: 'Only admins can update user roles.' });
		}

		const fd = await request.formData();
		const targetUserId = String(fd.get('userId') ?? '').trim();
		const nextRoleRaw = String(fd.get('role') ?? '').trim();

		if (!targetUserId || !USER_ROLES.includes(nextRoleRaw as UserRole)) {
			return fail(400, { error: 'Valid user ID and role are required.' });
		}
		const nextRole = nextRoleRaw as UserRole;

		const [target] = await db
			.select({ id: user.id, email: user.email, role: user.role, name: user.name })
			.from(user)
			.where(eq(user.id, targetUserId))
			.limit(1);

		if (!target) {
			return fail(404, { error: 'User not found.' });
		}

		if (isEnvAdminEmail(target.email) && nextRole !== 'admin') {
			return fail(400, {
				error: `${target.email} is configured in ADMIN_EMAILS and cannot be demoted from the UI.`
			});
		}

		if (target.role === 'admin' && nextRole !== 'admin') {
			const adminTotal = await countAdmins();
			if (adminTotal <= 1) {
				return fail(400, {
					error: 'Cannot demote the last remaining administrator.'
				});
			}
		}

		await db
			.update(user)
			.set({ role: nextRole, updatedAt: new Date() })
			.where(eq(user.id, targetUserId));

		return {
			success: `Updated ${target.name || target.email || 'user'} to ${nextRole}.`
		};
	}
};
