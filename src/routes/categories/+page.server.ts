import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import { category, product } from '#lib/server/db/schema.ts';
import { count } from 'drizzle-orm';

export const load: PageServerLoad = async () => {
	const categories = await db.select().from(category).orderBy(category.name);

	// Get product count per category
	const counts = await db
		.select({ categoryId: product.categoryId, count: count() })
		.from(product)
		.groupBy(product.categoryId);

	const countMap: Record<number, number> = {};
	for (const c of counts) {
		countMap[c.categoryId] = c.count;
	}

	return {
		categories: categories.map((c) => ({
			...c,
			productCount: countMap[c.id] ?? 0
		}))
	};
};
