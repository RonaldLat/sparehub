import 'dotenv/config';
import net from 'node:net';
net.setDefaultAutoSelectFamily(false);

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq } from 'drizzle-orm';
import {
	category,
	vehicleType,
	product,
	productVehicleType,
	businessProfile
} from './schema';
import { getSeedPartImage } from '../../utils/partImages';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error('DATABASE_URL is not set — add it to .env');
const client = neon(DATABASE_URL);
const db = drizzle(client);

function slugify(text: string) {
	return text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

// ── Categories ──────────────────────────────────────────────────────────────────

const categories = [
	{ name: 'Engine Components', slug: 'engine', description: 'Pistons, rings, gaskets, timing components, and core engine parts.' },
	{ name: 'Electrical & Lighting', slug: 'electrical', description: 'Wiring harnesses, spark plugs, bulbs, starters, and alternators.' },
	{ name: 'Suspension & Steering', slug: 'suspension', description: 'Shock absorbers, springs, ball joints, tie rods, and steering parts.' },
	{ name: 'Brakes & Clutch', slug: 'brakes', description: 'Brake pads, discs, drums, cables, clutch plates, and hydraulic parts.' },
	{ name: 'Body & Frame', slug: 'body', description: 'Mirrors, panels, bumpers, fenders, and structural components.' },
	{ name: 'Transmission & Drivetrain', slug: 'transmission', description: 'Bearings, chains, sprockets, gears, and driveshaft parts.' },
	{ name: 'Filters', slug: 'filters', description: 'Air filters, oil filters, fuel filters, and cabin filters.' },
	{ name: 'Oils & Lubricants', slug: 'lubricants', description: 'Engine oils, brake fluids, gear oils, and greases.' }
];

// ── Vehicle Types ───────────────────────────────────────────────────────────────

const vehicleTypes = [
	{ name: 'Motorcycles', slug: 'motorcycle' },
	{ name: 'Three-Wheelers', slug: 'three-wheeler' },
	{ name: 'Sedans & Saloons', slug: 'sedan' },
	{ name: 'SUVs & 4x4', slug: 'suv' },
	{ name: 'Trucks & Commercial', slug: 'truck' },
	{ name: 'Generators & Power', slug: 'generator' }
];

// ── Products ────────────────────────────────────────────────────────────────────

interface ProductSeed {
	name: string;
	sku: string;
	brand: string;
	categorySlug: string;
	price: number;
	stock: number;
	description: string;
	compatibleModels?: string;
	oemNumber?: string;
	isFeatured?: boolean;
	isNew?: boolean;
	weight?: number;
	leadTimeDays?: number;
	vehicleTypes: string[];
}

const products: ProductSeed[] = [
	// ── Engine ────────────────────────────────────────────────────────────────
	{
		name: 'Accelerator Cable',
		sku: '3W587631',
		brand: 'Piaggio',
		categorySlug: 'engine',
		price: 329,
		stock: 25,
		description: 'Genuine accelerator cable assembly. Ensures precise throttle response for smooth acceleration.',
		compatibleModels: 'Piaggio Ape, Piaggio Ape City',
		vehicleTypes: ['three-wheeler']
	},
	{
		name: 'Cam Chain 88 Links',
		sku: 'SZN5010790',
		brand: 'Suzuki',
		categorySlug: 'engine',
		price: 558,
		stock: 30,
		isFeatured: true,
		description: 'Hardened cam chain, 88 links. Reduces timing noise and extends engine life. OEM quality.',
		compatibleModels: 'Suzuki GN125, Suzuki EN125',
		vehicleTypes: ['motorcycle']
	},
	{
		name: 'Piston Ring Set STD',
		sku: 'SZN5322160',
		brand: 'Suzuki',
		categorySlug: 'engine',
		price: 696,
		stock: 20,
		description: 'Standard-size piston ring set for optimal compression and oil control. Precision-ground.',
		compatibleModels: 'Suzuki GN125, Suzuki EN125, Suzuki GS125',
		vehicleTypes: ['motorcycle']
	},
	{
		name: 'Cylinder Head Bolt',
		sku: 'SZN8010310',
		brand: 'Suzuki',
		categorySlug: 'engine',
		price: 195,
		stock: 50,
		description: 'High-tensile cylinder head bolt. Torque-rated for reliable sealing under extreme heat.',
		compatibleModels: 'Suzuki GN125',
		vehicleTypes: ['motorcycle']
	},
	{
		name: 'Block Bearing',
		sku: '3W107718',
		brand: 'Piaggio',
		categorySlug: 'engine',
		price: 200,
		stock: 35,
		description: 'Engine block bearing, precision-machined for low-friction operation and long service life.',
		compatibleModels: 'Piaggio Ape',
		vehicleTypes: ['three-wheeler']
	},

	// ── Electrical ────────────────────────────────────────────────────────────
	{
		name: 'Main Wiring Harness',
		sku: 'SZN5160860',
		brand: 'Suzuki',
		categorySlug: 'electrical',
		price: 1578,
		stock: 10,
		isFeatured: true,
		isNew: true,
		description: 'Complete main wiring harness with all connectors. Plug-and-play OEM replacement.',
		compatibleModels: 'Suzuki GN125',
		vehicleTypes: ['motorcycle']
	},
	{
		name: 'Spark Plug Iridium',
		sku: 'SP-NGK-IX',
		brand: 'NGK',
		categorySlug: 'electrical',
		price: 650,
		stock: 100,
		isFeatured: true,
		description: 'Long-life iridium spark plug for superior ignitability and fuel efficiency. Fits most engines.',
		compatibleModels: 'Universal — Honda, Toyota, Suzuki',
		vehicleTypes: ['motorcycle', 'sedan']
	},
	{
		name: 'Headlight Bulb H4',
		sku: 'HL-H4-55W',
		brand: 'Osram',
		categorySlug: 'electrical',
		price: 450,
		stock: 80,
		description: 'H4 halogen bulb, 60/55W. Clear bright beam for safe night driving on Kenyan roads.',
		vehicleTypes: ['sedan', 'suv']
	},

	// ── Suspension ────────────────────────────────────────────────────────────
	{
		name: 'Rear Shock Absorber',
		sku: 'SZ1181150',
		brand: 'Suzuki',
		categorySlug: 'suspension',
		price: 401,
		stock: 15,
		isFeatured: true,
		description: 'Heavy-duty rear shock absorber for smooth rides on Kenyan roads. Direct OEM replacement.',
		compatibleModels: 'Suzuki GN125, Suzuki EN125',
		vehicleTypes: ['motorcycle']
	},
	{
		name: 'Bellow Dust Cover',
		sku: '3W198618',
		brand: 'Piaggio',
		categorySlug: 'suspension',
		price: 358,
		stock: 20,
		description: 'CV joint dust cover boot. Protects joints from dirt, mud, and moisture ingress.',
		compatibleModels: 'Piaggio Ape',
		vehicleTypes: ['three-wheeler']
	},

	// ── Brakes ────────────────────────────────────────────────────────────────
	{
		name: 'Brake Pad Set Front',
		sku: 'BP-FRT-001',
		brand: 'Generic',
		categorySlug: 'brakes',
		price: 1800,
		stock: 40,
		isFeatured: true,
		isNew: true,
		description: 'Semi-metallic front brake pads. Low-dust formula with excellent stopping power. Fits most sedans.',
		compatibleModels: 'Toyota Corolla, Toyota Vitz, Nissan Note',
		vehicleTypes: ['sedan', 'suv']
	},
	{
		name: 'Clutch Cable Assembly',
		sku: 'CC-SZ-GN125',
		brand: 'Suzuki',
		categorySlug: 'brakes',
		price: 480,
		stock: 30,
		description: 'Smooth-action clutch cable for GN125/EN125 models. Easy installation, precise engagement.',
		compatibleModels: 'Suzuki GN125, Suzuki EN125',
		vehicleTypes: ['motorcycle']
	},

	// ── Body ──────────────────────────────────────────────────────────────────
	{
		name: 'Side Mirror Universal',
		sku: 'SM-UNI-BLK',
		brand: 'Generic',
		categorySlug: 'body',
		price: 1200,
		stock: 25,
		description: 'Universal-fit side mirror in gloss black. Adjustable mount fits most vehicles. Sold individually.',
		vehicleTypes: ['sedan', 'suv', 'truck']
	},

	// ── Transmission ─────────────────────────────────────────────────────────
	{
		name: 'Ball Bearing 6302',
		sku: '3W30209R',
		brand: 'Piaggio',
		categorySlug: 'transmission',
		price: 538,
		stock: 40,
		description: 'Precision-ground ball bearing for gearbox and wheel hub applications. Sealed, maintenance-free.',
		compatibleModels: 'Piaggio Ape, Bajaj RE',
		vehicleTypes: ['three-wheeler']
	},
	{
		name: 'Drive Chain 428H',
		sku: 'DC-428H-120',
		brand: 'DID',
		categorySlug: 'transmission',
		price: 2200,
		stock: 20,
		isFeatured: true,
		description: 'Heavy-duty 428H roller chain, 120 links. Heat-treated plates for durability on rough terrain.',
		compatibleModels: 'Suzuki GN125, Honda CG125, TVS Apache',
		vehicleTypes: ['motorcycle']
	},

	// ── Filters ───────────────────────────────────────────────────────────────
	{
		name: 'Air Filter Element BS-III',
		sku: '3W920102A',
		brand: 'Piaggio',
		categorySlug: 'filters',
		price: 1115,
		stock: 18,
		isNew: true,
		description: 'High-flow air filter element for BS-III compliant engines. Traps dust and debris effectively.',
		compatibleModels: 'Piaggio Ape',
		vehicleTypes: ['three-wheeler']
	},
	{
		name: 'Oil Filter',
		sku: 'OF-TY-2024',
		brand: 'Toyota',
		categorySlug: 'filters',
		price: 850,
		stock: 60,
		isFeatured: true,
		description: 'Genuine-spec spin-on oil filter. Traps particles down to 10 microns for clean oil circulation.',
		compatibleModels: 'Toyota Corolla, Toyota Vitz, Toyota Fielder',
		vehicleTypes: ['sedan', 'suv']
	},
	{
		name: 'Fuel Filter Element',
		sku: 'FF-TY-2024',
		brand: 'Toyota',
		categorySlug: 'filters',
		price: 750,
		stock: 45,
		description: 'In-line fuel filter element. Removes contaminants for clean fuel delivery to injectors.',
		compatibleModels: 'Toyota Corolla, Toyota Premio, Toyota Allion',
		vehicleTypes: ['sedan', 'suv']
	},

	// ── Lubricants ────────────────────────────────────────────────────────────
	{
		name: 'Brake Fluid DOT 4',
		sku: 'BF-DOT4-500',
		brand: 'Bosch',
		categorySlug: 'lubricants',
		price: 950,
		stock: 50,
		description: 'High-performance DOT 4 brake fluid, 500ml. Exceeds OEM boiling point specs for safety.',
		vehicleTypes: ['sedan', 'suv', 'motorcycle']
	},
	{
		name: 'Engine Oil 20W-50 4L',
		sku: 'EO-20W50-4L',
		brand: 'Total',
		categorySlug: 'lubricants',
		price: 2800,
		stock: 35,
		isFeatured: true,
		description: 'Multi-grade mineral engine oil, 4-litre pack. Ideal for Kenyan climate and high-mileage engines.',
		vehicleTypes: ['sedan', 'suv']
	}
];

// ── Main ────────────────────────────────────────────────────────────────────────

async function main() {
	console.log('🔧 Seeding auto-spares database...\n');

	// ── Seed categories ──────────────────────────────────────────────────────
	const categoryMap: Record<string, number> = {};
	for (const c of categories) {
		const imagePath = `/images/parts/${c.slug}.svg`;
		const existing = await db.select().from(category).where(eq(category.slug, c.slug));
		if (existing.length > 0) {
			categoryMap[c.slug] = existing[0].id;
			await db
				.update(category)
				.set({ name: c.name, description: c.description, image: imagePath, updatedAt: new Date() })
				.where(eq(category.id, existing[0].id));
			console.log(`  ✔ category updated: ${c.name}`);
		} else {
			const [created] = await db
				.insert(category)
				.values({ name: c.name, slug: c.slug, description: c.description, image: imagePath })
				.returning();
			categoryMap[c.slug] = created.id;
			console.log(`  + category: ${c.name}`);
		}
	}

	// ── Seed vehicle types ───────────────────────────────────────────────────
	const vtMap: Record<string, number> = {};
	for (const vt of vehicleTypes) {
		const existing = await db.select().from(vehicleType).where(eq(vehicleType.slug, vt.slug));
		if (existing.length > 0) {
			vtMap[vt.slug] = existing[0].id;
			console.log(`  ✔ vehicle type exists: ${vt.name}`);
		} else {
			const [created] = await db
				.insert(vehicleType)
				.values({ name: vt.name, slug: vt.slug })
				.returning();
			vtMap[vt.slug] = created.id;
			console.log(`  + vehicle type: ${vt.name}`);
		}
	}

	// ── Seed products ────────────────────────────────────────────────────────
	for (const p of products) {
		const s = slugify(p.name);
		const primaryCategoryId = categoryMap[p.categorySlug];
		if (!primaryCategoryId) {
			console.log(`  ⚠ unknown category: ${p.categorySlug} (skipping ${p.name})`);
			continue;
		}

		const existing = await db.select().from(product).where(eq(product.slug, s));
		const imagePath = getSeedPartImage(s, p.categorySlug);
		let productId: number;
		if (existing.length > 0) {
			productId = existing[0].id;
			await db
				.update(product)
				.set({
					name: p.name,
					description: p.description,
					price: p.price,
					stock: p.stock,
					image: imagePath,
					sku: p.sku,
					brand: p.brand,
					compatibleModels: p.compatibleModels ?? null,
					oemNumber: p.oemNumber ?? null,
					isFeatured: p.isFeatured ?? false,
					isNew: p.isNew ?? false,
					categoryId: primaryCategoryId,
					weight: p.weight ?? null,
					leadTimeDays: p.leadTimeDays ?? 1,
					updatedAt: new Date()
				})
				.where(eq(product.id, productId));
			console.log(`  ✔ product updated: ${p.name}`);
		} else {
			const [created] = await db
				.insert(product)
				.values({
					name: p.name,
					slug: s,
					description: p.description,
					price: p.price,
					stock: p.stock,
					image: imagePath,
					sku: p.sku,
					brand: p.brand,
					compatibleModels: p.compatibleModels ?? null,
					oemNumber: p.oemNumber ?? null,
					isFeatured: p.isFeatured ?? false,
					isNew: p.isNew ?? false,
					categoryId: primaryCategoryId,
					weight: p.weight ?? null,
					leadTimeDays: p.leadTimeDays ?? 1
				})
				.returning();
			productId = created.id;
			console.log(`  + product: ${p.name}`);
		}

		// Link vehicle types
		for (const vtSlug of p.vehicleTypes) {
			const vtId = vtMap[vtSlug];
			if (!vtId) continue;
			await db
				.insert(productVehicleType)
				.values({ productId, vehicleTypeId: vtId })
				.onConflictDoNothing();
		}
	}

	// ── Business profile ─────────────────────────────────────────────────────
	const existingBiz = await db.select().from(businessProfile).limit(1);
	if (existingBiz.length === 0) {
		await db.insert(businessProfile).values({
			slug: 'sparehub',
			name: 'SpareHub',
			tagline: 'Quality Auto Parts — Delivered Fast',
			description:
				'Your one-stop shop for genuine and aftermarket spare parts. Motorcycles, three-wheelers, and vehicles.',
			location: 'Nairobi, Kenya',
			phone: '+254 700 000 000',
			whatsapp: '254700000000',
			email: 'hello@sparehub.co.ke',
			website: 'sparehub.co.ke',
			hours: 'Mon–Sat 7:30 AM–6 PM',
			chatbotName: 'Mech',
			heroHeading: 'Quality Auto Parts\nDelivered Fast',
			heroSubtext:
				'Genuine and aftermarket spare parts for motorcycles, three-wheelers & vehicles. Same-day delivery in Nairobi.',
			isActive: true
		});
		console.log('\n  + business profile: SpareHub');
	} else {
		console.log('\n  ℹ️  Business profile already exists, skipping');
	}

	console.log('\n✅ Seed complete!');
}

main().catch((err) => {
	console.error('❌ Seed failed:', err);
	process.exit(1);
});
