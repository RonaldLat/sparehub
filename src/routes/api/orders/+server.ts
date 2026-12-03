import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db/index.ts';
import { order, orderItem, product, cartItem } from '#lib/server/db/schema.ts';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { getCartDetails } from '#lib/server/cart.ts';
import { getFulfillmentFee, type FulfillmentMethod } from '#lib/utils/pricing.ts';

const VALID_FULFILLMENT: FulfillmentMethod[] = ['shipping', 'local_delivery', 'pickup'];

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) {
		return json({ error: 'Authentication required' }, { status: 401 });
	}

	const orders = await db
		.select()
		.from(order)
		.where(eq(order.userId, locals.user.id))
		.orderBy(desc(order.createdAt));

	return json({ orders });
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.user) {
		return json({ error: 'Authentication required' }, { status: 401 });
	}

	let body: {
		fulfillmentType?: unknown;
		deliveryAddress?: unknown;
		pickupLocation?: unknown;
		deliveryDate?: unknown;
		notes?: unknown;
	};

	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON request body.' }, { status: 400 });
	}

	const fulfillmentType = String(body.fulfillmentType ?? 'local_delivery') as FulfillmentMethod;
	if (!VALID_FULFILLMENT.includes(fulfillmentType)) {
		return json({ error: 'Invalid fulfillment type.' }, { status: 400 });
	}

	const deliveryAddress = String(body.deliveryAddress ?? '').trim();
	const pickupLocation = String(body.pickupLocation ?? '').trim();
	const orderNotes = String(body.notes ?? '').trim();

	if (fulfillmentType !== 'pickup' && !deliveryAddress) {
		return json({ error: 'Please provide a delivery address.' }, { status: 400 });
	}

	let parsedDeliveryDate: Date | null = null;
	if (body.deliveryDate) {
		const d = new Date(String(body.deliveryDate));
		if (!Number.isNaN(d.getTime())) {
			parsedDeliveryDate = d;
		}
	}

	const cartDetails = await getCartDetails(locals.user.id);
	if (cartDetails.items.length === 0) {
		return json({ error: 'Your cart is empty.' }, { status: 400 });
	}

	// Verify stock before creating order
	for (const item of cartDetails.items) {
		if (item.quantity > item.stock) {
			return json(
				{
					error: `Insufficient stock for ${item.name} (${item.stock} available).`
				},
				{ status: 400 }
			);
		}
	}

	const fee = getFulfillmentFee(fulfillmentType, cartDetails.subtotal);
	const total = cartDetails.subtotal + fee;

	// Atomically decrement stock per item first, tracking decremented items to compensate on failure
	const decremented: Array<{ productId: number; quantity: number }> = [];
	for (const item of cartDetails.items) {
		const updated = await db
			.update(product)
			.set({
				stock: sql`${product.stock} - ${item.quantity}`,
				updatedAt: new Date()
			})
			.where(and(eq(product.id, item.productId), gte(product.stock, item.quantity)))
			.returning({ id: product.id });

		if (updated.length === 0) {
			// Roll back previously decremented items
			for (const prev of decremented) {
				await db
					.update(product)
					.set({ stock: sql`${product.stock} + ${prev.quantity}` })
					.where(eq(product.id, prev.productId));
			}
			return json(
				{ error: `${item.name} just went out of stock or has insufficient quantity.` },
				{ status: 409 }
			);
		}
		decremented.push({ productId: item.productId, quantity: item.quantity });
	}

	const [createdOrder] = await db
		.insert(order)
		.values({
			userId: locals.user.id,
			total,
			status: 'pending',
			fulfillmentType,
			deliveryDate: parsedDeliveryDate,
			deliveryAddress: fulfillmentType === 'pickup' ? null : deliveryAddress,
			pickupLocation:
				fulfillmentType === 'pickup' ? pickupLocation || 'SpareHub Main Counter — Nairobi' : null
		})
		.returning();

	await db.insert(orderItem).values(
		cartDetails.items.map((item) => {
			const noteParts = [
				item.variantLabel ? `Variant: ${item.variantLabel}` : null,
				orderNotes || null
			].filter(Boolean);
			return {
				orderId: createdOrder.id,
				productId: item.productId,
				quantity: item.quantity,
				price: item.unitPrice,
				notes: noteParts.length > 0 ? noteParts.join(' | ') : null
			};
		})
	);

	// Clear cart
	await db.delete(cartItem).where(eq(cartItem.cartId, cartDetails.cartId));

	return json({
		order: createdOrder,
		message: 'Order placed successfully!'
	});
};
