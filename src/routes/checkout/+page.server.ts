import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { getCartDetails } from '#lib/server/cart.ts';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?redirectTo=/checkout');
	}

	const cart = await getCartDetails(locals.user.id);
	if (cart.items.length === 0) {
		throw redirect(302, '/cart');
	}

	return { cart };
};
