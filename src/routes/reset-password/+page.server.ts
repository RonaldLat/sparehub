import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { auth } from '#lib/server/auth.ts';
import { APIError } from 'better-auth/api';

export const load: PageServerLoad = ({ url }) => {
	const token = (url.searchParams.get('token') ?? '').trim();
	const errorParam = (url.searchParams.get('error') ?? '').trim();

	return {
		token,
		invalidToken: errorParam === 'INVALID_TOKEN' || !token
	};
};

export const actions: Actions = {
	default: async ({ request }) => {
		const fd = await request.formData();
		const token = String(fd.get('token') ?? '').trim();
		const newPassword = String(fd.get('newPassword') ?? '');
		const confirmPassword = String(fd.get('confirmPassword') ?? '');

		if (!token) {
			return fail(400, { message: 'Missing reset token. Please request a new reset link.' });
		}
		if (newPassword.length < 8) {
			return fail(400, { message: 'Password must be at least 8 characters.' });
		}
		if (newPassword !== confirmPassword) {
			return fail(400, { message: 'Passwords do not match.' });
		}

		try {
			await auth.api.resetPassword({
				body: {
					token,
					newPassword
				}
			});
		} catch (error) {
			if (error instanceof APIError) {
				return fail(400, {
					message:
						error.message ||
						'This password reset link is invalid or expired. Please request a new one.'
				});
			}
			return fail(500, {
				message: 'Could not reset password right now. Please try again.'
			});
		}

		return { resetSuccess: true };
	}
};
