import {
	pgTable,
	serial,
	text,
	timestamp,
	boolean,
	integer,
	real,
	pgEnum,
	primaryKey
} from 'drizzle-orm/pg-core';
import { eq } from 'drizzle-orm';
import { user } from './auth.schema';

// ---------- Enums ----------

export const orderStatus = pgEnum('order_status', [
	'pending',
	'processing',
	'shipped',
	'delivered',
	'cancelled'
]);

export const fulfillmentType = pgEnum('fulfillment_type', [
	'shipping',
	'local_delivery',
	'pickup'
]);

export const variantType = pgEnum('variant_type', ['size', 'material', 'brand', 'single']);

export const partCondition = pgEnum('part_condition', ['new', 'refurbished', 'used']);

// ---------- Business Profile (multi-tenant branding) ----------

export const businessProfile = pgTable('business_profile', {
	id: serial('id').primaryKey(),
	slug: text('slug').notNull().unique(),
	name: text('name').notNull(),
	tagline: text('tagline'),
	description: text('description'),
	location: text('location'),
	phone: text('phone'),
	whatsapp: text('whatsapp'),
	email: text('email'),
	website: text('website'),
	hours: text('hours'),
	chatbotName: text('chatbot_name'),
	logoUrl: text('logo_url'),
	heroHeading: text('hero_heading'),
	heroSubtext: text('hero_subtext'),
	niche: text('niche').default('Auto Spares'),
	reviewsCount: integer('reviews_count').default(0),
	rating: real('rating'),
	googleMapsUrl: text('google_maps_url'),
	outreachSent: boolean('outreach_sent').notNull().default(false),
	outreachSentAt: timestamp('outreach_sent_at'),
	outreachOption: text('outreach_option'),
	outreachMessage: text('outreach_message'),
	isActive: boolean('is_active').default(false),
	createdAt: timestamp('created_at').defaultNow(),
	updatedAt: timestamp('updated_at').defaultNow()
});

// ---------- Part Categories ----------

export const category = pgTable('category', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	slug: text('slug').notNull().unique(),
	description: text('description'),
	image: text('image'),
	createdAt: timestamp('created_at').defaultNow(),
	updatedAt: timestamp('updated_at').defaultNow()
});

// ---------- Vehicle Types ----------

export const vehicleType = pgTable('vehicle_type', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	slug: text('slug').notNull().unique(),
	createdAt: timestamp('created_at').defaultNow(),
	updatedAt: timestamp('updated_at').defaultNow()
});

// ---------- Products (spare parts) ----------

export const product = pgTable('product', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	slug: text('slug').notNull().unique(),
	description: text('description').notNull(),
	price: real('price').notNull(),
	stock: integer('stock').notNull().default(0),
	image: text('image'),
	// Auto-specific fields
	sku: text('sku').unique(),
	brand: text('brand'),
	compatibleModels: text('compatible_models'), // comma-separated
	oemNumber: text('oem_number'),
	condition: partCondition('condition').default('new'),
	// Flags
	isFeatured: boolean('is_featured').default(false),
	isNew: boolean('is_new').default(false),
	isSpecialOrder: boolean('is_special_order').default(false),
	discount: real('discount'),
	views: integer('views').default(0),
	// Relations
	categoryId: integer('category_id')
		.notNull()
		.references(() => category.id),
	// Shipping & logistics
	weight: real('weight'), // kg
	leadTimeDays: integer('lead_time_days').default(1),
	// Variant type
	variantType: variantType('variant_type').default('single'),
	createdAt: timestamp('created_at').defaultNow(),
	updatedAt: timestamp('updated_at').defaultNow()
});

// Many-to-many: product ↔ vehicle_type
export const productVehicleType = pgTable(
	'product_vehicle_type',
	{
		productId: integer('product_id')
			.notNull()
			.references(() => product.id, { onDelete: 'cascade' }),
		vehicleTypeId: integer('vehicle_type_id')
			.notNull()
			.references(() => vehicleType.id, { onDelete: 'cascade' })
	},
	(table) => [primaryKey({ columns: [table.productId, table.vehicleTypeId] })]
);

// Flexible product variants (size, material, brand, single)
export const productVariant = pgTable('product_variant', {
	id: serial('id').primaryKey(),
	productId: integer('product_id')
		.notNull()
		.references(() => product.id, { onDelete: 'cascade' }),
	variantType: variantType('variant_type').notNull(),
	label: text('label').notNull(),
	value: real('value'),
	price: real('price').notNull(),
	isDefault: boolean('is_default').default(false),
	sortOrder: integer('sort_order').default(0),
	createdAt: timestamp('created_at').defaultNow()
});

// ---------- Cart ----------

export const cart = pgTable('cart', {
	id: serial('id').primaryKey(),
	userId: text('user_id')
		.notNull()
		.unique()
		.references(() => user.id),
	createdAt: timestamp('created_at').defaultNow(),
	updatedAt: timestamp('updated_at').defaultNow()
});

export const cartItem = pgTable('cart_item', {
	id: serial('id').primaryKey(),
	cartId: integer('cart_id')
		.notNull()
		.references(() => cart.id),
	productId: integer('product_id')
		.notNull()
		.references(() => product.id),
	variantId: integer('variant_id').references(() => productVariant.id),
	variantLabel: text('variant_label'),
	quantity: integer('quantity').notNull().default(1)
});

// ---------- Orders ----------

export const order = pgTable('order', {
	id: serial('id').primaryKey(),
	userId: text('user_id')
		.notNull()
		.references(() => user.id),
	total: real('total').notNull(),
	status: orderStatus('status').default('pending'),
	fulfillmentType: fulfillmentType('fulfillment_type').notNull(),
	deliveryDate: timestamp('delivery_date'),
	deliveryAddress: text('delivery_address'),
	pickupLocation: text('pickup_location'),
	createdAt: timestamp('created_at').defaultNow(),
	updatedAt: timestamp('updated_at').defaultNow()
});

export const orderItem = pgTable('order_item', {
	id: serial('id').primaryKey(),
	orderId: integer('order_id')
		.notNull()
		.references(() => order.id),
	productId: integer('product_id')
		.notNull()
		.references(() => product.id),
	quantity: integer('quantity').notNull(),
	price: real('price').notNull(),
	notes: text('notes')
});

// ---------- Helpers ----------

export const getProductBySlug = async (db: any, slug: string) => {
	const result = await db.select().from(product).where(eq(product.slug, slug));
	return result[0] ?? null;
};

export { user };
export * from './auth.schema';
