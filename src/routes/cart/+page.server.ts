import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { getCartDetails } from '#lib/server/cart.ts';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?redirectTo=/cart');
	}

	const cart = await getCartDetails(locals.user.id);
	return { cart };
};
