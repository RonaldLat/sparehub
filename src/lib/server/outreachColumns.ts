import { db } from '#lib/server/db/index.ts';
import { sql } from 'drizzle-orm';

let ensurePromise: Promise<void> | null = null;

export const OUTREACH_COLUMN_DDLS = [
	sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "niche" text DEFAULT 'Auto Spares'`,
	sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "reviews_count" integer DEFAULT 0`,
	sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "rating" real`,
	sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "google_maps_url" text`,
	sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "outreach_sent" boolean NOT NULL DEFAULT false`,
	sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "outreach_sent_at" timestamp`,
	sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "outreach_option" text`,
	sql`ALTER TABLE "business_profile" ADD COLUMN IF NOT EXISTS "outreach_message" text`
];

export async function ensureOutreachColumns(): Promise<void> {
	if (!ensurePromise) {
		ensurePromise = (async () => {
			for (const ddl of OUTREACH_COLUMN_DDLS) {
				await db.execute(ddl);
			}
		})().catch((err) => {
			ensurePromise = null;
			throw err;
		});
	}
	return ensurePromise;
}
