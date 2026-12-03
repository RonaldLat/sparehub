import { defineEnvVars } from '@sveltejs/kit/env';

const optionalString = (value: string | undefined) => (value?.trim() ? value.trim() : undefined);

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'The database connection string.' },
	ORIGIN: {
		description: 'The app origin (base URL), e.g. `http://localhost:5173`.'
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret used to sign tokens. For production use 32 characters generated with high entropy. See [Better Auth installation](https://www.better-auth.com/docs/installation).'
	},
	GOOGLE_CLIENT_ID: {
		description: 'Optional Google OAuth client ID.',
		schema: optionalString
	},
	GOOGLE_CLIENT_SECRET: {
		description: 'Optional Google OAuth client secret.',
		schema: optionalString
	},
	GEMINI_API_KEY: {
		description: 'Optional Gemini API key for the Mech AI assistant.',
		schema: optionalString
	},
	ADMIN_EMAILS: {
		description: 'Optional comma-separated list of admin email addresses.',
		schema: optionalString
	}
});
