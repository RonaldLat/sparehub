import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { auth, hasGoogleAuth } from '#lib/server/auth.ts';
import { db } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/schema.ts';
import { isEnvAdminEmail } from '#lib/server/roles.ts';
import { eq } from 'drizzle-orm';
import { APIError } from 'better-auth/api';

function safeRedirect(target: string | null | undefined): string {
	if (!target || !target.startsWith('/') || target.startsWith('//')) return '/';
	return target;
}

export const load: PageServerLoad = ({ url }) => {
	return {
		redirectTo: safeRedirect(url.searchParams.get('redirectTo')),
		hasGoogleAuth
	};
};

export const actions: Actions = {
	default: async (event) => {
		const formData = await event.request.formData();
		const name = String(formData.get('name') ?? '').trim();
		const email = String(formData.get('email') ?? '').trim();
		const phone = String(formData.get('phone') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const redirectTo = safeRedirect(String(formData.get('redirectTo') ?? '/'));

		if (!name || !email || !password) {
			return fail(400, {
				message: 'Name, email, and password are required.',
				name,
				email,
				phone
			});
		}

		if (password.length < 8) {
			return fail(400, {
				message: 'Password must be at least 8 characters.',
				name,
				email,
				phone
			});
		}

		try {
			const res = await auth.api.signUpEmail({
				body: { email, password, name }
			});

			if (res?.user?.id) {
				const role = isEnvAdminEmail(email) ? 'admin' : 'customer';
				await db
					.update(user)
					.set({ ...(phone ? { phone } : {}), role })
					.where(eq(user.id, res.user.id));
			}
		} catch (error) {
			if (error instanceof APIError) {
				return fail(400, {
					message: error.message || 'Could not create account.',
					name,
					email,
					phone
				});
			}
			return fail(500, {
				message: 'Unexpected error creating account. Please try again.',
				name,
				email,
				phone
			});
		}

		throw redirect(302, redirectTo);
	}
};
