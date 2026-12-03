import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { auth, hasGoogleAuth } from '#lib/server/auth.ts';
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
		const email = String(formData.get('email') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const redirectTo = safeRedirect(String(formData.get('redirectTo') ?? '/'));

		if (!email || !password) {
			return fail(400, { message: 'Please enter both email and password.', email });
		}

		try {
			await auth.api.signInEmail({
				body: { email, password }
			});
		} catch (error) {
			if (error instanceof APIError) {
				return fail(400, { message: error.message || 'Invalid email or password.', email });
			}
			return fail(500, { message: 'Unable to sign in right now. Please try again.', email });
		}

		throw redirect(302, redirectTo);
	}
};
