import { db } from '#lib/server/db/index.ts';
import { cart, cartItem, product, productVariant } from '#lib/server/db/schema.ts';
import { eq, asc } from 'drizzle-orm';
import { getEffectivePrice } from '#lib/utils/pricing.ts';
import { resolvePartImage } from '#lib/utils/partImages.ts';

export interface CartLineItem {
	id: number;
	productId: number;
	variantId: number | null;
	variantLabel: string | null;
	quantity: number;
	name: string;
	slug: string;
	sku: string | null;
	brand: string | null;
	image: string | null;
	stock: number;
	discount: number | null;
	basePrice: number;
	unitPrice: number;
	lineTotal: number;
	weight: number | null;
	leadTimeDays: number | null;
}

export interface CartDetails {
	cartId: number;
	items: CartLineItem[];
	itemCount: number;
	subtotal: number;
}

export async function getOrCreateCart(userId: string) {
	const [existing] = await db.select().from(cart).where(eq(cart.userId, userId)).limit(1);
	if (existing) return existing;

	const [created] = await db.insert(cart).values({ userId }).returning();
	return created;
}

export async function getCartDetails(userId: string): Promise<CartDetails> {
	const userCart = await getOrCreateCart(userId);

	const rows = await db
		.select({
			id: cartItem.id,
			productId: cartItem.productId,
			variantId: cartItem.variantId,
			variantLabel: cartItem.variantLabel,
			quantity: cartItem.quantity,
			name: product.name,
			slug: product.slug,
			sku: product.sku,
			brand: product.brand,
			image: product.image,
			stock: product.stock,
			discount: product.discount,
			productPrice: product.price,
			variantPrice: productVariant.price,
			variantDbLabel: productVariant.label,
			weight: product.weight,
			leadTimeDays: product.leadTimeDays
		})
		.from(cartItem)
		.innerJoin(product, eq(cartItem.productId, product.id))
		.leftJoin(productVariant, eq(cartItem.variantId, productVariant.id))
		.where(eq(cartItem.cartId, userCart.id))
		.orderBy(asc(cartItem.id));

	let itemCount = 0;
	let subtotal = 0;

	const items: CartLineItem[] = rows.map((row) => {
		const basePrice = row.variantPrice ?? row.productPrice;
		const unitPrice = getEffectivePrice(basePrice, row.discount);
		const lineTotal = unitPrice * row.quantity;
		itemCount += row.quantity;
		subtotal += lineTotal;

		return {
			id: row.id,
			productId: row.productId,
			variantId: row.variantId ?? null,
			variantLabel: row.variantLabel ?? row.variantDbLabel ?? null,
			quantity: row.quantity,
			name: row.name,
			slug: row.slug,
			sku: row.sku,
			brand: row.brand,
			image: resolvePartImage(row.image, row.slug),
			stock: row.stock,
			discount: row.discount,
			basePrice,
			unitPrice,
			lineTotal,
			weight: row.weight,
			leadTimeDays: row.leadTimeDays
		};
	});

	return {
		cartId: userCart.id,
		items,
		itemCount,
		subtotal
	};
}
