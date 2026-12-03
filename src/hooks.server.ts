import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { ADMIN_EMAILS } from '$app/env/private';
import { auth } from '#lib/server/auth.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';

const PROTECTED_PREFIXES = ['/cart', '/checkout', '/orders', '/admin'];
const AUTH_PAGES = ['/login', '/signup'];

export function isAdminUser(email: string | null | undefined): boolean {
	if (!email) return false;
	if (!ADMIN_EMAILS) return true;
	const allowed = ADMIN_EMAILS.split(',')
		.map((e) => e.trim().toLowerCase())
		.filter(Boolean);
	return allowed.length === 0 || allowed.includes(email.toLowerCase());
}

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	}

	const { pathname, search } = event.url;

	const isProtected = PROTECTED_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);

	if (isProtected && !event.locals.user) {
		const redirectTo = encodeURIComponent(`${pathname}${search}`);
		throw redirect(302, `/login?redirectTo=${redirectTo}`);
	}

	if ((pathname === '/admin' || pathname.startsWith('/admin/')) && event.locals.user) {
		if (!isAdminUser(event.locals.user.email)) {
			throw redirect(302, '/');
		}
	}

	if (AUTH_PAGES.includes(pathname) && event.locals.user) {
		throw redirect(302, '/');
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

export const handle: Handle = handleBetterAuth;
