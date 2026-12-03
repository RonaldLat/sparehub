import type { LayoutServerLoad } from './$types';
import { getActiveBusinessProfile, getBusinessBySlug } from '#lib/server/businessProfile.ts';
import { hasAdminAccess } from '#lib/server/roles.ts';
import { db } from '#lib/server/db/index.ts';
import { cart, cartItem } from '#lib/server/db/schema.ts';
import { eq, sql } from 'drizzle-orm';

export const load: LayoutServerLoad = async ({ locals, route, params }) => {
	let business = await getActiveBusinessProfile();
	if (route.id === '/[slug]' && params.slug) {
		const tenant = await getBusinessBySlug(params.slug);
		if (tenant) {
			business = tenant;
		}
	}

	let cartCount = 0;

	if (locals.user) {
		try {
			const [userCart] = await db
				.select({ id: cart.id })
				.from(cart)
				.where(eq(cart.userId, locals.user.id))
				.limit(1);

			if (userCart) {
				const [row] = await db
					.select({
						totalQty: sql<number>`coalesce(sum(${cartItem.quantity}), 0)::int`
					})
					.from(cartItem)
					.where(eq(cartItem.cartId, userCart.id));
				cartCount = row?.totalQty ?? 0;
			}
		} catch (err) {
			console.error('Failed to load cart count:', err);
		}
	}

	return {
		user: locals.user ?? null,
		session: locals.session ?? null,
		userRole: locals.role ?? 'customer',
		isAdmin: hasAdminAccess(locals.role ?? 'customer'),
		isSuperAdmin: locals.isSuperAdmin ?? false,
		business,
		cartCount
	};
};
