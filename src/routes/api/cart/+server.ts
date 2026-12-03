import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCartDetails } from '#lib/server/cart.ts';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) {
		return json({ error: 'Authentication required' }, { status: 401 });
	}

	const details = await getCartDetails(locals.user.id);
	return json(details);
};
