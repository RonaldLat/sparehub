import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { category, product, vehicleType, productVehicleType } from '#lib/server/db/schema.ts';
import { and, desc, eq, ilike, inArray, sql } from 'drizzle-orm';
import { resolvePartImage } from '#lib/utils/partImages.ts';

export const load: PageServerLoad = async ({ params, url }) => {
	const [cat] = await db
		.select()
		.from(category)
		.where(eq(category.slug, params.slug))
		.limit(1);

	if (!cat) {
		throw error(404, 'Category not found');
	}

	const vtSlug = (url.searchParams.get('vehicleType') ?? '').trim();
	const brand = (url.searchParams.get('brand') ?? '').trim();

	const [vehicleTypes, catBrandRows] = await Promise.all([
		db.select().from(vehicleType).orderBy(vehicleType.name),
		db
			.selectDistinct({ brand: product.brand })
			.from(product)
			.where(eq(product.categoryId, cat.id))
	]);

	const conditions = [eq(product.categoryId, cat.id)];

	if (brand) {
		conditions.push(ilike(product.brand, brand));
	}

	if (vtSlug) {
		const vt = vehicleTypes.find((v) => v.slug === vtSlug);
		if (vt) {
			const linked = await db
				.select({ productId: productVehicleType.productId })
				.from(productVehicleType)
				.where(eq(productVehicleType.vehicleTypeId, vt.id));
			const ids = linked.map((r) => r.productId);
			if (ids.length > 0) {
				conditions.push(inArray(product.id, ids));
			} else {
				conditions.push(sql`false`);
			}
		} else {
			conditions.push(sql`false`);
		}
	}

	const parts = await db
		.select()
		.from(product)
		.where(and(...conditions))
		.orderBy(desc(product.isFeatured), product.name);

	const brands = catBrandRows
		.map((r) => r.brand)
		.filter((b): b is string => Boolean(b))
		.sort((a, b) => a.localeCompare(b));

	return {
		category: cat,
		parts: parts.map((p) => ({
			...p,
			image: resolvePartImage(p.image, p.slug, cat.slug)
		})),
		vehicleTypes,
		brands,
		filters: {
			vehicleType: vtSlug,
			brand
		}
	};
};
