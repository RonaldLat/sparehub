import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { product, category } from '$lib/server/db/schema';
import { eq, desc, ilike } from 'drizzle-orm';

export const load: PageServerLoad = async ({ url }) => {
	const search = url.searchParams.get('q') ?? '';
	const catSlug = url.searchParams.get('category') ?? '';
	const brand = url.searchParams.get('brand') ?? '';

	const categories = await db.select().from(category).orderBy(category.name);

	let query = db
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
			compatibleModels: product.compatibleModels
		})
		.from(product)
		.$dynamic();

	if (catSlug) {
		const cat = categories.find((c: typeof categories[number]) => c.slug === catSlug);
		if (cat) {
			query = query.where(eq(product.categoryId, cat.id));
		}
	}

	if (brand) {
		query = query.where(ilike(product.brand, brand));
	}

	if (search) {
		query = query.where(ilike(product.name, `%${search}%`));
	}

	const products = await query.orderBy(desc(product.isFeatured), product.name);

	// Extract unique brands
	const allProducts = await db
		.select({ brand: product.brand })
		.from(product);
	const brands: string[] = [];
	for (const p of allProducts) {
		if (p.brand && !brands.includes(p.brand)) brands.push(p.brand);
	}

	return {
		products,
		categories,
		brands,
		filters: { search, category: catSlug, brand }
	};
};
