import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import { product, category, vehicleType, productVehicleType } from '#lib/server/db/schema.ts';
import { eq, desc, ilike, and, or, inArray, count, sql } from 'drizzle-orm';
import { resolvePartImage } from '#lib/utils/partImages.ts';

const PAGE_SIZE = 16;

export const load: PageServerLoad = async ({ url }) => {
	const search = (url.searchParams.get('q') ?? '').trim();
	const catSlug = (url.searchParams.get('category') ?? '').trim();
	const brand = (url.searchParams.get('brand') ?? '').trim();
	const vtSlug = (url.searchParams.get('vehicleType') ?? '').trim();
	const pageParam = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

	const [categories, vehicleTypes, allBrandRows] = await Promise.all([
		db.select().from(category).orderBy(category.name),
		db.select().from(vehicleType).orderBy(vehicleType.name),
		db.selectDistinct({ brand: product.brand }).from(product)
	]);

	const conditions = [];

	if (catSlug) {
		const cat = categories.find((c) => c.slug === catSlug);
		if (cat) {
			conditions.push(eq(product.categoryId, cat.id));
		} else {
			// Force empty result when unknown category slug is passed
			conditions.push(sql`false`);
		}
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

	if (vtSlug) {
		const vt = vehicleTypes.find((v) => v.slug === vtSlug);
		if (vt) {
			const linkedRows = await db
				.select({ productId: productVehicleType.productId })
				.from(productVehicleType)
				.where(eq(productVehicleType.vehicleTypeId, vt.id));
			const ids = linkedRows.map((r) => r.productId);
			if (ids.length > 0) {
				conditions.push(inArray(product.id, ids));
			} else {
				conditions.push(sql`false`);
			}
		} else {
			conditions.push(sql`false`);
		}
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const [{ total }] = await db
		.select({ total: count() })
		.from(product)
		.where(whereClause);

	const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const safePage = Math.min(page, totalPages);

	const products = await db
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
			categorySlug: category.slug,
			compatibleModels: product.compatibleModels
		})
		.from(product)
		.leftJoin(category, eq(product.categoryId, category.id))
		.where(whereClause)
		.orderBy(desc(product.isFeatured), product.name)
		.limit(PAGE_SIZE)
		.offset((safePage - 1) * PAGE_SIZE);

	const brands = allBrandRows
		.map((r) => r.brand)
		.filter((b): b is string => Boolean(b))
		.sort((a, b) => a.localeCompare(b));

	return {
		products: products.map((p) => ({
			...p,
			image: resolvePartImage(p.image, p.slug, p.categorySlug)
		})),
		categories,
		vehicleTypes,
		brands,
		pagination: {
			page: safePage,
			pageSize: PAGE_SIZE,
			total,
			totalPages
		},
		filters: {
			search,
			category: catSlug,
			brand,
			vehicleType: vtSlug
		}
	};
};
