import type { User, Session } from 'better-auth';
import type { UserRole } from '#lib/server/roles.ts';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Locals {
			user?: User & { role?: string };
			session?: Session;
			role: UserRole;
			isSuperAdmin: boolean;
		}
	}
}

export {};
