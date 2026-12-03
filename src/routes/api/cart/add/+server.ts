import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db/index.ts';
import { cartItem, product, productVariant } from '#lib/server/db/schema.ts';
import { and, eq, isNull } from 'drizzle-orm';
import { getCartDetails, getOrCreateCart } from '#lib/server/cart.ts';

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) {
		return json({ error: 'Please sign in to add items to your cart.' }, { status: 401 });
	}

	let body: { productId?: unknown; quantity?: unknown; variantId?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON request body.' }, { status: 400 });
	}

	const productId = Number(body.productId);
	const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
	const variantId = body.variantId ? Number(body.variantId) : null;

	if (!Number.isInteger(productId) || productId <= 0) {
		return json({ error: 'Valid productId is required.' }, { status: 400 });
	}
	if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 999) {
		return json({ error: 'Quantity must be between 1 and 999.' }, { status: 400 });
	}

	const [part] = await db.select().from(product).where(eq(product.id, productId)).limit(1);
	if (!part) {
		return json({ error: 'Part not found.' }, { status: 404 });
	}
	if (part.stock <= 0) {
		return json({ error: 'This part is currently out of stock.' }, { status: 400 });
	}

	let variantLabel: string | null = null;
	if (variantId !== null) {
		const [variant] = await db
			.select()
			.from(productVariant)
			.where(and(eq(productVariant.id, variantId), eq(productVariant.productId, productId)))
			.limit(1);
		if (!variant) {
			return json({ error: 'Selected variant not found for this part.' }, { status: 400 });
		}
		variantLabel = variant.label;
	}

	const userCart = await getOrCreateCart(locals.user.id);

	const [existingItem] = await db
		.select()
		.from(cartItem)
		.where(
			and(
				eq(cartItem.cartId, userCart.id),
				eq(cartItem.productId, productId),
				variantId !== null ? eq(cartItem.variantId, variantId) : isNull(cartItem.variantId)
			)
		)
		.limit(1);

	const nextQuantity = (existingItem?.quantity ?? 0) + quantity;
	if (nextQuantity > part.stock) {
		return json(
			{ error: `Only ${part.stock} unit${part.stock === 1 ? '' : 's'} available in stock.` },
			{ status: 400 }
		);
	}

	if (existingItem) {
		await db
			.update(cartItem)
			.set({ quantity: nextQuantity })
			.where(eq(cartItem.id, existingItem.id));
	} else {
		await db.insert(cartItem).values({
			cartId: userCart.id,
			productId,
			variantId,
			variantLabel,
			quantity
		});
	}

	const details = await getCartDetails(locals.user.id);
	return json({
		...details,
		message: `${part.name} added to cart`
	});
};
