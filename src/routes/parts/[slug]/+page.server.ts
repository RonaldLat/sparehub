import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import {
	product,
	category,
	productVehicleType,
	vehicleType,
	productVariant
} from '#lib/server/db/schema.ts';
import { eq, asc } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { resolvePartImage } from '#lib/utils/partImages.ts';

export const load: PageServerLoad = async ({ params }) => {
	const [part] = await db.select().from(product).where(eq(product.slug, params.slug));
	if (!part) throw error(404, 'Part not found');

	const [cat, vtLinks, variants, allRelated] = await Promise.all([
		db.select().from(category).where(eq(category.id, part.categoryId)).then((r) => r[0] ?? null),
		db
			.select({ name: vehicleType.name, slug: vehicleType.slug })
			.from(productVehicleType)
			.innerJoin(vehicleType, eq(productVehicleType.vehicleTypeId, vehicleType.id))
			.where(eq(productVehicleType.productId, part.id)),
		db
			.select()
			.from(productVariant)
			.where(eq(productVariant.productId, part.id))
			.orderBy(asc(productVariant.sortOrder), asc(productVariant.id)),
		db
			.select({
				id: product.id,
				name: product.name,
				slug: product.slug,
				price: product.price,
				image: product.image,
				sku: product.sku,
				brand: product.brand,
				stock: product.stock
			})
			.from(product)
			.where(eq(product.categoryId, part.categoryId))
			.limit(5)
	]);

	const related = allRelated
		.filter((p) => p.id !== part.id)
		.slice(0, 4)
		.map((p) => ({
			...p,
			image: resolvePartImage(p.image, p.slug, cat?.slug)
		}));

	return {
		part: {
			...part,
			image: resolvePartImage(part.image, part.slug, cat?.slug)
		},
		category: cat,
		vehicleTypes: vtLinks,
		variants,
		related
	};
};
