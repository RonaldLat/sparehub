import { ADMIN_EMAILS } from '$app/env/private';
import { db } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/schema.ts';
import { count, eq, sql } from 'drizzle-orm';

export type UserRole = 'customer' | 'staff' | 'admin';
export const USER_ROLES: readonly UserRole[] = ['customer', 'staff', 'admin'];

let ensureColumnPromise: Promise<void> | null = null;

/**
 * Ensures the `user.role` column exists in PostgreSQL even if `pnpm db:push`
 * has not been run yet after adding RBAC support.
 */
export async function ensureUserRoleColumn(): Promise<void> {
	if (!ensureColumnPromise) {
		ensureColumnPromise = (async () => {
			try {
				await db.execute(
					sql`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'customer'`
				);
			} catch (err) {
				console.error('Could not verify user.role column:', err);
			}
		})();
	}
	return ensureColumnPromise;
}

export function isEnvAdminEmail(email: string | null | undefined): boolean {
	if (!email || !ADMIN_EMAILS) return false;
	const allowed = ADMIN_EMAILS.split(',')
		.map((e) => e.trim().toLowerCase())
		.filter(Boolean);
	return allowed.includes(email.trim().toLowerCase());
}

export function normalizeRole(raw: unknown): UserRole {
	if (raw === 'admin' || raw === 'staff' || raw === 'customer') {
		return raw;
	}
	return 'customer';
}

export function getEffectiveRole(
	authUser: { email?: string | null; role?: unknown } | null | undefined
): UserRole {
	if (!authUser) return 'customer';
	if (isEnvAdminEmail(authUser.email)) return 'admin';
	return normalizeRole(authUser.role);
}

export function hasAdminAccess(role: UserRole): boolean {
	return role === 'admin' || role === 'staff';
}

export function isSuperAdmin(role: UserRole): boolean {
	return role === 'admin';
}

export async function countAdmins(): Promise<number> {
	await ensureUserRoleColumn();
	const [{ total }] = await db
		.select({ total: count() })
		.from(user)
		.where(eq(user.role, 'admin'));
	return total;
}
