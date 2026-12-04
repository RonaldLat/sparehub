import 'dotenv/config';
import net from 'node:net';
net.setDefaultAutoSelectFamily(false);

import fs from 'node:fs';
import XLSX from 'xlsx';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { eq, sql } from 'drizzle-orm';
import {
	pgTable,
	serial,
	text,
	timestamp,
	boolean,
	integer,
	real
} from 'drizzle-orm/pg-core';
import {
	deriveBusinessEmail,
	deriveChatbotName,
	deriveWhatsappDigits,
	slugify
} from '#lib/utils/business.ts';

const DEFAULT_XLSX_PATH =
	'/home/ron/Projects/dimencity/dimencity-prospect-tracker_04-11_updated.xlsx';

// Local table definition keeps standalone Node 24 TS execution free of extensionless imports.
const businessProfile = pgTable('business_profile', {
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

interface CliOptions {
	file: string;
	sheet: string;
	niche: string;
	limit: number | null;
	dryRun: boolean;
	includeWithWebsite: boolean;
}

function parseArgs(argv: string[]): CliOptions {
	const opts: CliOptions = {
		file: DEFAULT_XLSX_PATH,
		sheet: 'Prospects',
		niche: 'Auto Spares',
		limit: null,
		dryRun: false,
		includeWithWebsite: false
	};

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '--file' && argv[i + 1]) {
			opts.file = argv[++i];
		} else if (arg === '--sheet' && argv[i + 1]) {
			opts.sheet = argv[++i];
		} else if (arg === '--niche' && argv[i + 1]) {
			opts.niche = argv[++i];
		} else if (arg === '--limit' && argv[i + 1]) {
			const n = Number.parseInt(argv[++i], 10);
			if (Number.isFinite(n) && n > 0) opts.limit = n;
		} else if (arg === '--dry-run') {
			opts.dryRun = true;
		} else if (arg === '--include-with-website') {
			opts.includeWithWebsite = true;
		}
	}

	return opts;
}

function cleanText(val: unknown): string {
	if (val === null || val === undefined) return '';
	return String(val).trim();
}

function parseOptionalInt(val: unknown): number {
	const n = Number.parseInt(cleanText(val), 10);
	return Number.isFinite(n) && n >= 0 ? n : 0;
}

function parseOptionalFloat(val: unknown): number | null {
	const text = cleanText(val);
	if (!text) return null;
	const n = Number.parseFloat(text);
	return Number.isFinite(n) ? n : null;
}

function allocateUniqueSlug(name: string, location: string, usedSlugs: Set<string>): string {
	const base = slugify(name) || 'auto-spares';
	if (!usedSlugs.has(base)) {
		usedSlugs.add(base);
		return base;
	}

	const locSlug = slugify(location);
	if (locSlug) {
		const withLoc = `${base}-${locSlug}`;
		if (!usedSlugs.has(withLoc)) {
			usedSlugs.add(withLoc);
			return withLoc;
		}
	}

	let suffix = 2;
	while (usedSlugs.has(`${base}-${suffix}`)) {
		suffix++;
	}
	const candidate = `${base}-${suffix}`;
	usedSlugs.add(candidate);
	return candidate;
}

async function ensureColumns(db: ReturnType<typeof drizzle>) {
	const ddls = [
		sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "niche" text DEFAULT 'Auto Spares'`,
		sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "reviews_count" integer DEFAULT 0`,
		sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "rating" real`,
		sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "google_maps_url" text`,
		sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "outreach_sent" boolean NOT NULL DEFAULT false`,
		sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "outreach_sent_at" timestamp`,
		sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "outreach_option" text`,
		sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "outreach_message" text`
	];
	for (const ddl of ddls) {
		await db.execute(ddl);
	}
}

async function main() {
	const opts = parseArgs(process.argv.slice(2));
	const DATABASE_URL = process.env.DATABASE_URL;

	if (!DATABASE_URL) {
		console.error('❌ DATABASE_URL is not set in .env');
		process.exit(1);
	}

	if (!fs.existsSync(opts.file)) {
		console.error(`❌ Prospect file not found: ${opts.file}`);
		process.exit(1);
	}

	console.log(`Reading "${opts.file}" (sheet: ${opts.sheet}, niche: ${opts.niche})...`);
	const workbook = XLSX.readFile(opts.file);
	const worksheet = workbook.Sheets[opts.sheet];
	if (!worksheet) {
		console.error(`❌ Sheet "${opts.sheet}" not found in workbook.`);
		process.exit(1);
	}

	const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });

	const client = neon(DATABASE_URL);
	const db = drizzle(client);
	await ensureColumns(db);

	const existingRows = await db
		.select({
			id: businessProfile.id,
			slug: businessProfile.slug,
			name: businessProfile.name,
			phone: businessProfile.phone,
			whatsapp: businessProfile.whatsapp,
			location: businessProfile.location,
			email: businessProfile.email,
			website: businessProfile.website,
			reviewsCount: businessProfile.reviewsCount,
			rating: businessProfile.rating,
			googleMapsUrl: businessProfile.googleMapsUrl
		})
		.from(businessProfile);

	const usedSlugs = new Set(existingRows.map((r) => r.slug));
	const byName = new Map(existingRows.map((r) => [r.name.trim().toLowerCase(), r]));
	const byWhatsapp = new Map<string, (typeof existingRows)[number]>();
	for (const r of existingRows) {
		const digits = r.whatsapp?.trim() || (r.phone ? deriveWhatsappDigits(r.phone) : '');
		if (digits) byWhatsapp.set(digits, r);
	}

	const nicheLower = opts.niche.trim().toLowerCase();
	let scanned = 0;
	let matched = 0;
	let skippedNoPhone = 0;
	let skippedHasWebsite = 0;
	let inserted = 0;
	let updated = 0;

	const toInsert: (typeof businessProfile.$inferInsert)[] = [];

	for (const row of rows) {
		const rowNiche = cleanText(row['Niche']);
		if (nicheLower !== 'all' && rowNiche.toLowerCase() !== nicheLower) {
			continue;
		}
		scanned++;

		const name = cleanText(row['Business Name']);
		if (!name) continue;

		const website = cleanText(row['Website']);
		const hasWebsiteFlag = cleanText(row['Has Website?']).toLowerCase();
		const hasSite = Boolean(website) || hasWebsiteFlag === 'yes';

		if (!opts.includeWithWebsite && hasSite) {
			skippedHasWebsite++;
			continue;
		}

		const phone = cleanText(row['Phone / WhatsApp']);
		const whatsapp = phone ? deriveWhatsappDigits(phone) : '';
		if (!whatsapp) {
			skippedNoPhone++;
			continue;
		}

		matched++;
		if (opts.limit && inserted + updated + toInsert.length >= opts.limit) {
			break;
		}

		const location = cleanText(row['Location / Town']) || 'Nairobi';
		const email = cleanText(row['Email']) || deriveBusinessEmail(name);
		const reviewsCount = parseOptionalInt(row['Reviews Count']);
		const rating = parseOptionalFloat(row['Rating']);
		const googleMapsUrl = cleanText(row['Social Link']) || null;

		const existingMatch = byName.get(name.toLowerCase()) ?? byWhatsapp.get(whatsapp);
		if (existingMatch) {
			if (!opts.dryRun) {
				await db
					.update(businessProfile)
					.set({
						niche: rowNiche || 'Auto Spares',
						reviewsCount,
						rating: rating ?? existingMatch.rating,
						googleMapsUrl: googleMapsUrl ?? existingMatch.googleMapsUrl,
						location: existingMatch.location || location,
						phone: existingMatch.phone || phone,
						whatsapp: existingMatch.whatsapp || whatsapp,
						website: website || existingMatch.website || null,
						updatedAt: new Date()
					})
					.where(eq(businessProfile.id, existingMatch.id));
			}
			updated++;
			continue;
		}

		const slug = allocateUniqueSlug(name, location, usedSlugs);
		const chatbotName = deriveChatbotName(name);
		const record: typeof businessProfile.$inferInsert = {
			slug,
			name,
			tagline: 'Quality Auto Spares — Delivered Fast',
			description: `${name} — Genuine and aftermarket spare parts in ${location}. Browse prices, check stock, and order fast.`,
			location,
			phone,
			whatsapp,
			email,
			website: website || null,
			hours: 'Mon–Sat 8:00 AM–6:00 PM',
			chatbotName,
			heroHeading: 'Quality Auto Parts\nDelivered Fast',
			heroSubtext: `Genuine and aftermarket spare parts from ${name} in ${location}. View parts, delivery options, and call directly.`,
			niche: rowNiche || 'Auto Spares',
			reviewsCount,
			rating,
			googleMapsUrl,
			outreachSent: false,
			isActive: false
		};

		toInsert.push(record);
		byName.set(name.toLowerCase(), {
			id: -1,
			slug,
			name,
			phone,
			whatsapp,
			location,
			email,
			website: website || null,
			reviewsCount,
			rating,
			googleMapsUrl
		});
		byWhatsapp.set(whatsapp, {
			id: -1,
			slug,
			name,
			phone,
			whatsapp,
			location,
			email,
			website: website || null,
			reviewsCount,
			rating,
			googleMapsUrl
		});
	}

	if (!opts.dryRun && toInsert.length > 0) {
		const CHUNK_SIZE = 50;
		for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
			const chunk = toInsert.slice(i, i + CHUNK_SIZE);
			await db.insert(businessProfile).values(chunk).onConflictDoNothing({
				target: businessProfile.slug
			});
		}
	}
	inserted = toInsert.length;

	console.log(`
${opts.dryRun ? '🧪 DRY RUN — no database writes made' : '✅ Prospect import complete'}
  • Niche rows scanned:      ${scanned}
  • Skipped (has website):   ${skippedHasWebsite}
  • Skipped (no phone):      ${skippedNoPhone}
  • Qualifying prospects:    ${matched}
  • New profiles created:    ${inserted}
  • Existing enriched:       ${updated}
`);
}

main().catch((err) => {
	console.error('❌ Import failed:', err);
	process.exit(1);
});
