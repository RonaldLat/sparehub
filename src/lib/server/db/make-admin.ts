import 'dotenv/config';
import net from 'node:net';
net.setDefaultAutoSelectFamily(false);

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { ilike, sql } from 'drizzle-orm';
import { user } from './auth.schema.ts';

const targetEmail = (process.argv[2] ?? 'ronnlats@gmail.com').trim().toLowerCase();
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
	console.error('❌ DATABASE_URL is not set in .env');
	process.exit(1);
}

const client = neon(DATABASE_URL);
const db = drizzle(client);

async function main() {
	await db.execute(
		sql`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'customer'`
	);

	const updated = await db
		.update(user)
		.set({ role: 'admin', updatedAt: new Date() })
		.where(ilike(user.email, targetEmail))
		.returning({ id: user.id, name: user.name, email: user.email, role: user.role });

	if (updated.length === 0) {
		console.error(`⚠️  No user found with email "${targetEmail}". Sign up first, then re-run.`);
		process.exit(1);
	}

	console.log(`✅ Promoted to admin:`, updated[0]);
}

main().catch((err) => {
	console.error('❌ Failed to promote user:', err);
	process.exit(1);
});
