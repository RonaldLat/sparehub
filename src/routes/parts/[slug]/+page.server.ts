import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { product, category, productVehicleType, vehicleType } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params }) => {
	const [part] = await db.select().from(product).where(eq(product.slug, params.slug));
	if (!part) throw error(404, 'Part not found');

	const [cat] = await db.select().from(category).where(eq(category.id, part.categoryId));

	// Get linked vehicle types
	const vtLinks = await db
		.select({ name: vehicleType.name, slug: vehicleType.slug })
		.from(productVehicleType)
		.innerJoin(vehicleType, eq(productVehicleType.vehicleTypeId, vehicleType.id))
		.where(eq(productVehicleType.productId, part.id));

	// Related parts (same category, different product)
	const allRelated = await db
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
		.limit(5);

	const related = allRelated.filter((p: typeof allRelated[number]) => p.id !== part.id).slice(0, 4);

	return {
		part,
		category: cat,
		vehicleTypes: vtLinks,
		related
	};
};
