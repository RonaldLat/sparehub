import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { dev } from '$app/env';
import { auth, consumeDevResetLink, hasEmailDelivery } from '#lib/server/auth.ts';
import { APIError } from 'better-auth/api';

export const load: PageServerLoad = () => {
	return {
		hasEmailDelivery,
		isDev: dev
	};
};

export const actions: Actions = {
	default: async ({ request, url }) => {
		const fd = await request.formData();
		const email = String(fd.get('email') ?? '').trim().toLowerCase();

		if (!email) {
			return fail(400, { message: 'Please enter your email address.', email });
		}

		try {
			await auth.api.requestPasswordReset({
				body: {
					email,
					redirectTo: `${url.origin}/reset-password`
				}
			});
		} catch (error) {
			if (error instanceof APIError) {
				return fail(400, {
					message: error.message || 'Unable to process password reset right now.',
					email
				});
			}
			return fail(500, {
				message: 'Unable to send reset instructions right now. Please try again.',
				email
			});
		}

		const devResetUrl = dev && !hasEmailDelivery ? consumeDevResetLink(email) : null;

		return {
			sent: true,
			email,
			devResetUrl,
			message: hasEmailDelivery
				? `If an account exists for ${email}, a password reset link has been sent to your inbox.`
				: `Password reset initiated for ${email}. ${
						devResetUrl
							? 'Email delivery is not configured locally — use the dev link below.'
							: 'Email delivery (RESEND_API_KEY) is not configured; check server logs for the reset link.'
					}`
		};
	}
};
