import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { auth } from '#lib/server/auth.ts';
import {
	countAdmins,
	ensureUserRoleColumn,
	getEffectiveRole,
	hasAdminAccess,
	isSuperAdmin
} from '#lib/server/roles.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';

const PROTECTED_PREFIXES = ['/cart', '/checkout', '/orders', '/admin'];
const AUTH_PAGES = ['/login', '/signup'];

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	if (!building) {
		await ensureUserRoleColumn();
	}

	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user as App.Locals['user'];
	}

	const role = getEffectiveRole(event.locals.user);
	event.locals.role = role;
	event.locals.isSuperAdmin = isSuperAdmin(role);

	const { pathname, search } = event.url;

	const isProtected = PROTECTED_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);

	if (isProtected && !event.locals.user) {
		const redirectTo = encodeURIComponent(`${pathname}${search}`);
		throw redirect(302, `/login?redirectTo=${redirectTo}`);
	}

	if ((pathname === '/admin' || pathname.startsWith('/admin/')) && event.locals.user) {
		const isSuperAdminRoute =
			pathname.startsWith('/admin/business') ||
			pathname.startsWith('/admin/users') ||
			pathname.startsWith('/admin/outreach');

		if (isSuperAdminRoute && !isSuperAdmin(role)) {
			throw redirect(302, hasAdminAccess(role) ? '/admin' : '/');
		}

		if (!hasAdminAccess(role)) {
			// Allow /admin only when zero admins exist yet so the first owner can claim initial admin
			if (pathname === '/admin') {
				const admins = await countAdmins();
				if (admins > 0) {
					throw redirect(302, '/');
				}
			} else {
				throw redirect(302, '/');
			}
		}
	}

	if (AUTH_PAGES.includes(pathname) && event.locals.user) {
		throw redirect(302, '/');
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

export const handle: Handle = handleBetterAuth;
