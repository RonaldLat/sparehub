import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db/index.ts';
import { cartItem, product } from '#lib/server/db/schema.ts';
import { and, eq } from 'drizzle-orm';
import { getCartDetails, getOrCreateCart } from '#lib/server/cart.ts';

export const DELETE: RequestHandler = async ({ locals, params }) => {
	if (!locals.user) {
		return json({ error: 'Authentication required' }, { status: 401 });
	}

	const itemId = Number(params.id);
	if (!Number.isInteger(itemId) || itemId <= 0) {
		return json({ error: 'Invalid cart item ID' }, { status: 400 });
	}

	const userCart = await getOrCreateCart(locals.user.id);
	await db
		.delete(cartItem)
		.where(and(eq(cartItem.id, itemId), eq(cartItem.cartId, userCart.id)));

	const details = await getCartDetails(locals.user.id);
	return json(details);
};

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
	if (!locals.user) {
		return json({ error: 'Authentication required' }, { status: 401 });
	}

	const itemId = Number(params.id);
	if (!Number.isInteger(itemId) || itemId <= 0) {
		return json({ error: 'Invalid cart item ID' }, { status: 400 });
	}

	let body: { quantity?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON request body.' }, { status: 400 });
	}

	const quantity = Number(body.quantity);
	if (!Number.isInteger(quantity) || quantity < 0 || quantity > 999) {
		return json({ error: 'Quantity must be between 0 and 999.' }, { status: 400 });
	}

	const userCart = await getOrCreateCart(locals.user.id);

	const [item] = await db
		.select()
		.from(cartItem)
		.where(and(eq(cartItem.id, itemId), eq(cartItem.cartId, userCart.id)))
		.limit(1);

	if (!item) {
		return json({ error: 'Cart item not found.' }, { status: 404 });
	}

	if (quantity === 0) {
		await db.delete(cartItem).where(eq(cartItem.id, item.id));
	} else {
		const [part] = await db
			.select({ stock: product.stock })
			.from(product)
			.where(eq(product.id, item.productId))
			.limit(1);
		if (part && quantity > part.stock) {
			return json(
				{ error: `Only ${part.stock} unit${part.stock === 1 ? '' : 's'} available in stock.` },
				{ status: 400 }
			);
		}
		await db.update(cartItem).set({ quantity }).where(eq(cartItem.id, item.id));
	}

	const details = await getCartDetails(locals.user.id);
	return json(details);
};
