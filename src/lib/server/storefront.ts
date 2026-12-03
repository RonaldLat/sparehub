import { db } from '#lib/server/db/index.ts';
import { product, category } from '#lib/server/db/schema.ts';
import { eq, desc, count } from 'drizzle-orm';
import { resolvePartImage } from '#lib/utils/partImages.ts';

export async function loadStorefrontHomeData() {
	const categories = await db.select().from(category).orderBy(category.name);

	const counts = await db
		.select({ categoryId: product.categoryId, count: count() })
		.from(product)
		.groupBy(product.categoryId);
	const countMap: Record<number, number> = {};
	for (const c of counts) countMap[c.categoryId] = c.count;

	const featured = await db
		.select({
			id: product.id,
			name: product.name,
			slug: product.slug,
			price: product.price,
			image: product.image,
			sku: product.sku,
			brand: product.brand,
			stock: product.stock,
			isFeatured: product.isFeatured,
			isNew: product.isNew,
			discount: product.discount,
			categoryId: product.categoryId,
			categoryName: category.name,
			categorySlug: category.slug
		})
		.from(product)
		.innerJoin(category, eq(product.categoryId, category.id))
		.where(eq(product.isFeatured, true))
		.orderBy(desc(product.createdAt))
		.limit(6);

	return {
		categories: categories.map((c) => ({
			...c,
			productCount: countMap[c.id] ?? 0
		})),
		featured: featured.map((p) => ({
			...p,
			image: resolvePartImage(p.image, p.slug, p.categorySlug)
		}))
	};
}
