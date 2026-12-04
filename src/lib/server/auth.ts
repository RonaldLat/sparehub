import {
	ORIGIN,
	BETTER_AUTH_SECRET,
	GOOGLE_CLIENT_ID,
	GOOGLE_CLIENT_SECRET
} from '$app/env/private';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { dev } from '$app/env';
import { db } from '#lib/server/db/index.ts';

export const hasGoogleAuth = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);
export const hasEmailDelivery = Boolean(process.env.RESEND_API_KEY?.trim());

// In local dev without RESEND_API_KEY, keep the latest reset link in memory so it can be tested immediately.
const devResetLinks = new Map<string, { url: string; expiresAt: number }>();

export function consumeDevResetLink(email: string): string | null {
	if (!dev) return null;
	const entry = devResetLinks.get(email.trim().toLowerCase());
	if (!entry) return null;
	devResetLinks.delete(email.trim().toLowerCase());
	return entry.expiresAt > Date.now() ? entry.url : null;
}

const platformOrigins = [
	ORIGIN,
	'https://sparehub-ke.netlify.app',
	process.env.URL,
	process.env.DEPLOY_PRIME_URL,
	process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
	process.env.VERCEL_PROJECT_PRODUCTION_URL
		? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
		: ''
].filter((v): v is string => Boolean(v && v.trim()));

export const auth = betterAuth({
	baseURL: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	trustedOrigins: Array.from(new Set(platformOrigins)),
	database: drizzleAdapter(db, { provider: 'pg' }),
	emailAndPassword: {
		enabled: true,
		resetPasswordTokenExpiresIn: 3600,
		sendResetPassword: async ({ user, url }) => {
			const resendKey = process.env.RESEND_API_KEY?.trim();
			if (resendKey) {
				const fromEmail =
					process.env.RESEND_FROM_EMAIL?.trim() || 'SpareHub <onboarding@resend.dev>';
				const res = await fetch('https://api.resend.com/emails', {
					method: 'POST',
					headers: {
						Authorization: `Bearer ${resendKey}`,
						'Content-Type': 'application/json'
					},
					body: JSON.stringify({
						from: fromEmail,
						to: user.email,
						subject: 'Reset your SpareHub password',
						html: `<p>Hi ${user.name || 'there'},</p><p>Click the link below to reset your password (valid for 1 hour):</p><p><a href="${url}">${url}</a></p><p>If you didn't request a password reset, you can safely ignore this email.</p>`,
						text: `Hi ${user.name || 'there'},\n\nReset your password using this link (valid for 1 hour):\n${url}\n\nIf you didn't request this, you can safely ignore this email.`
					})
				});
				if (!res.ok) {
					const errBody = await res.text().catch(() => '');
					console.error('[Auth] Resend email error:', res.status, errBody);
				}
				return;
			}

			if (dev) {
				devResetLinks.set(user.email.trim().toLowerCase(), {
					url,
					expiresAt: Date.now() + 60_000
				});
			}
			console.info(`[Auth] Password reset link for ${user.email}: ${url}`);
		}
	},
	user: {
		additionalFields: {
			role: {
				type: 'string',
				required: false,
				defaultValue: 'customer',
				input: false
			}
		}
	},
	socialProviders:
		GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
			? {
					google: {
						clientId: GOOGLE_CLIENT_ID,
						clientSecret: GOOGLE_CLIENT_SECRET
					}
				}
			: undefined,
	plugins: [
		sveltekitCookies(getRequestEvent) // make sure this is the last plugin in the array
	]
});
