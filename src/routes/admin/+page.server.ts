import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import {
	product,
	category,
	order,
	orderItem,
	user,
	vehicleType,
	productVehicleType
} from '#lib/server/db/schema.ts';
import { countAdmins, hasAdminAccess } from '#lib/server/roles.ts';
import { desc, eq, count, sql } from 'drizzle-orm';

function slugify(text: string): string {
	return text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

const VALID_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
const VALID_CONDITIONS = ['new', 'refurbished', 'used'] as const;

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		throw redirect(302, '/login?redirectTo=/admin');
	}

	if (!hasAdminAccess(locals.role)) {
		const admins = await countAdmins();
		if (admins === 0) {
			return {
				needsInitialAdmin: true as const,
				stats: { totalParts: 0, lowStock: 0, totalOrders: 0, pendingOrders: 0, revenue: 0 },
				categories: [],
				vehicleTypes: [],
				products: [],
				orders: []
			};
		}
		throw redirect(302, '/');
	}

	const [categories, vehicleTypes, products, orders] = await Promise.all([
		db.select().from(category).orderBy(category.name),
		db.select().from(vehicleType).orderBy(vehicleType.name),
		db
			.select({
				id: product.id,
				name: product.name,
				slug: product.slug,
				description: product.description,
				price: product.price,
				stock: product.stock,
				image: product.image,
				sku: product.sku,
				brand: product.brand,
				compatibleModels: product.compatibleModels,
				oemNumber: product.oemNumber,
				condition: product.condition,
				isFeatured: product.isFeatured,
				isNew: product.isNew,
				isSpecialOrder: product.isSpecialOrder,
				discount: product.discount,
				categoryId: product.categoryId,
				categoryName: category.name
			})
			.from(product)
			.leftJoin(category, eq(product.categoryId, category.id))
			.orderBy(desc(product.id)),
		db
			.select({
				id: order.id,
				total: order.total,
				status: order.status,
				fulfillmentType: order.fulfillmentType,
				deliveryAddress: order.deliveryAddress,
				pickupLocation: order.pickupLocation,
				createdAt: order.createdAt,
				customerName: user.name,
				customerEmail: user.email
			})
			.from(order)
			.leftJoin(user, eq(order.userId, user.id))
			.orderBy(desc(order.createdAt))
			.limit(50)
	]);

	const stats = {
		totalParts: products.length,
		lowStock: products.filter((p) => p.stock <= 5).length,
		totalOrders: orders.length,
		pendingOrders: orders.filter((o) => o.status === 'pending').length,
		revenue: orders
			.filter((o) => o.status !== 'cancelled')
			.reduce((sum, o) => sum + Number(o.total || 0), 0)
	};

	return {
		needsInitialAdmin: false as const,
		stats,
		categories,
		vehicleTypes,
		products,
		orders
	};
};

export const actions: Actions = {
	claimInitialAdmin: async ({ locals }) => {
		if (!locals.user) throw redirect(302, '/login');
		const admins = await countAdmins();
		if (admins > 0) {
			return fail(403, { error: 'An administrator already exists for this store.' });
		}
		await db
			.update(user)
			.set({ role: 'admin', updatedAt: new Date() })
			.where(eq(user.id, locals.user.id));
		return { success: 'You are now the store administrator.' };
	},

	createProduct: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!hasAdminAccess(locals.role)) {
			return fail(403, { error: 'Staff or admin access required.' });
		}
		const fd = await request.formData();

		const name = String(fd.get('name') ?? '').trim();
		const description = String(fd.get('description') ?? '').trim();
		const price = Number(fd.get('price'));
		const stock = Number.parseInt(String(fd.get('stock') ?? '0'), 10);
		const categoryId = Number.parseInt(String(fd.get('categoryId') ?? ''), 10);
		const sku = String(fd.get('sku') ?? '').trim() || null;
		const brand = String(fd.get('brand') ?? '').trim() || null;
		const compatibleModels = String(fd.get('compatibleModels') ?? '').trim() || null;
		const oemNumber = String(fd.get('oemNumber') ?? '').trim() || null;
		const image = String(fd.get('image') ?? '').trim() || null;
		const conditionRaw = String(fd.get('condition') ?? 'new');
		const condition = VALID_CONDITIONS.includes(conditionRaw as (typeof VALID_CONDITIONS)[number])
			? (conditionRaw as (typeof VALID_CONDITIONS)[number])
			: 'new';
		const discountRaw = fd.get('discount');
		const discount =
			discountRaw && String(discountRaw).trim() !== '' ? Number(discountRaw) : null;
		const isFeatured = fd.get('isFeatured') === 'on';
		const isNew = fd.get('isNew') === 'on';
		const vehicleTypeIds = fd
			.getAll('vehicleTypeIds')
			.map((v) => Number.parseInt(String(v), 10))
			.filter((n) => Number.isInteger(n) && n > 0);

		if (!name || !description || !Number.isFinite(price) || price <= 0 || !Number.isInteger(categoryId)) {
			return fail(400, { error: 'Name, description, valid price, and category are required.' });
		}

		let slug = slugify(name);
		if (!slug) slug = `part-${Date.now()}`;
		const existingSlug = await db
			.select({ id: product.id })
			.from(product)
			.where(eq(product.slug, slug))
			.limit(1);
		if (existingSlug.length > 0) {
			slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
		}

		try {
			const [created] = await db
				.insert(product)
				.values({
					name,
					slug,
					description,
					price,
					stock: Number.isFinite(stock) && stock >= 0 ? stock : 0,
					categoryId,
					sku,
					brand,
					compatibleModels,
					oemNumber,
					image,
					condition,
					discount,
					isFeatured,
					isNew
				})
				.returning();

			if (vehicleTypeIds.length > 0) {
				await db
					.insert(productVehicleType)
					.values(vehicleTypeIds.map((vtId) => ({ productId: created.id, vehicleTypeId: vtId })))
					.onConflictDoNothing();
			}

			return { success: `Created "${created.name}".` };
		} catch (err) {
			console.error('Create product failed:', err);
			return fail(400, { error: 'Could not create product (check duplicate SKU or values).' });
		}
	},

	updateProduct: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!hasAdminAccess(locals.role)) {
			return fail(403, { error: 'Staff or admin access required.' });
		}
		const fd = await request.formData();

		const id = Number.parseInt(String(fd.get('id') ?? ''), 10);
		const price = Number(fd.get('price'));
		const stock = Number.parseInt(String(fd.get('stock') ?? '0'), 10);
		const discountRaw = fd.get('discount');
		const discount =
			discountRaw && String(discountRaw).trim() !== '' ? Number(discountRaw) : null;
		const isFeatured = fd.get('isFeatured') === 'on';
		const isNew = fd.get('isNew') === 'on';

		if (!Number.isInteger(id) || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
			return fail(400, { error: 'Valid product ID, price, and stock are required.' });
		}

		await db
			.update(product)
			.set({
				price,
				stock,
				discount,
				isFeatured,
				isNew,
				updatedAt: new Date()
			})
			.where(eq(product.id, id));

		return { success: 'Part updated.' };
	},

	deleteProduct: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!hasAdminAccess(locals.role)) {
			return fail(403, { error: 'Staff or admin access required.' });
		}
		const fd = await request.formData();
		const id = Number.parseInt(String(fd.get('id') ?? ''), 10);
		if (!Number.isInteger(id)) {
			return fail(400, { error: 'Invalid product ID.' });
		}

		const [{ refCount }] = await db
			.select({ refCount: count() })
			.from(orderItem)
			.where(eq(orderItem.productId, id));

		if (refCount > 0) {
			return fail(400, {
				error: 'Cannot delete part because it appears in existing orders. Set stock to 0 instead.'
			});
		}

		await db.delete(product).where(eq(product.id, id));
		return { success: 'Part deleted.' };
	},

	updateOrderStatus: async ({ locals, request }) => {
		if (!locals.user) throw redirect(302, '/login');
		if (!hasAdminAccess(locals.role)) {
			return fail(403, { error: 'Staff or admin access required.' });
		}
		const fd = await request.formData();
		const orderId = Number.parseInt(String(fd.get('orderId') ?? ''), 10);
		const status = String(fd.get('status') ?? '');

		if (!Number.isInteger(orderId) || !VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
			return fail(400, { error: 'Invalid order status update.' });
		}

		await db
			.update(order)
			.set({
				status: status as (typeof VALID_STATUSES)[number],
				updatedAt: sql`now()`
			})
			.where(eq(order.id, orderId));

		return { success: `Order #${orderId} updated to ${status}.` };
	}
};
