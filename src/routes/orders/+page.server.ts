import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { order, orderItem, product } from '#lib/server/db/schema.ts';
import { desc, eq, inArray } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?redirectTo=/orders');
	}

	const orders = await db
		.select()
		.from(order)
		.where(eq(order.userId, locals.user.id))
		.orderBy(desc(order.createdAt));

	if (orders.length === 0) {
		return { orders: [] };
	}

	const orderIds = orders.map((o) => o.id);
	const items = await db
		.select({
			id: orderItem.id,
			orderId: orderItem.orderId,
			productId: orderItem.productId,
			quantity: orderItem.quantity,
			price: orderItem.price,
			notes: orderItem.notes,
			productName: product.name,
			productSlug: product.slug,
			sku: product.sku
		})
		.from(orderItem)
		.innerJoin(product, eq(orderItem.productId, product.id))
		.where(inArray(orderItem.orderId, orderIds));

	const itemsByOrder = new Map<number, typeof items>();
	for (const item of items) {
		const list = itemsByOrder.get(item.orderId) ?? [];
		list.push(item);
		itemsByOrder.set(item.orderId, list);
	}

	return {
		orders: orders.map((o) => ({
			...o,
			items: itemsByOrder.get(o.id) ?? []
		}))
	};
};
