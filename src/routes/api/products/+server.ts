import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '#lib/server/db/index.ts';
import { product, category } from '#lib/server/db/schema.ts';
import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { resolvePartImage } from '#lib/utils/partImages.ts';

export const GET: RequestHandler = async ({ url }) => {
	const search = (url.searchParams.get('q') ?? '').trim();
	const catSlug = (url.searchParams.get('category') ?? '').trim();
	const brand = (url.searchParams.get('brand') ?? '').trim();
	const limitParam = Number.parseInt(url.searchParams.get('limit') ?? '24', 10);
	const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 24;

	const conditions = [];
	if (catSlug) {
		const [cat] = await db
			.select({ id: category.id })
			.from(category)
			.where(eq(category.slug, catSlug))
			.limit(1);
		if (!cat) {
			return json({ products: [] });
		}
		conditions.push(eq(product.categoryId, cat.id));
	}
	if (brand) {
		conditions.push(ilike(product.brand, brand));
	}
	if (search) {
		const pattern = `%${search}%`;
		conditions.push(
			or(
				ilike(product.name, pattern),
				ilike(product.sku, pattern),
				ilike(product.compatibleModels, pattern),
				ilike(product.oemNumber, pattern),
				ilike(product.brand, pattern)
			)!
		);
	}

	const rows = await db
		.select({
			id: product.id,
			name: product.name,
			slug: product.slug,
			price: product.price,
			image: product.image,
			sku: product.sku,
			brand: product.brand,
			stock: product.stock,
			discount: product.discount,
			isNew: product.isNew,
			isFeatured: product.isFeatured,
			compatibleModels: product.compatibleModels,
			categoryName: category.name,
			categorySlug: category.slug
		})
		.from(product)
		.leftJoin(category, eq(product.categoryId, category.id))
		.where(conditions.length > 0 ? and(...conditions) : undefined)
		.orderBy(desc(product.isFeatured), product.name)
		.limit(limit);

	return json({
		products: rows.map((p) => ({
			...p,
			image: resolvePartImage(p.image, p.slug, p.categorySlug)
		}))
	});
};
