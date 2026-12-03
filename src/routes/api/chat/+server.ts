import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { GEMINI_API_KEY } from '$app/env/private';
import { db } from '#lib/server/db/index.ts';
import { product, category } from '#lib/server/db/schema.ts';
import { desc, eq, ilike, or } from 'drizzle-orm';
import {
	getActiveBusinessProfile,
	getBusinessBySlug
} from '#lib/server/businessProfile.ts';

interface ChatTurn {
	role: 'user' | 'assistant';
	content: string;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;
const requestLog = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
	const now = Date.now();
	const recent = (requestLog.get(key) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
	if (recent.length >= RATE_LIMIT_MAX) {
		requestLog.set(key, recent);
		return true;
	}
	recent.push(now);
	requestLog.set(key, recent);
	return false;
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const clientKey = getClientAddress() || 'anonymous';
	if (isRateLimited(clientKey)) {
		return json(
			{ error: 'Too many messages. Please wait a moment and try again.' },
			{ status: 429 }
		);
	}

	let body: { message?: unknown; history?: unknown; businessSlug?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body.' }, { status: 400 });
	}

	const message = String(body.message ?? '').trim();
	const businessSlug = typeof body.businessSlug === 'string' ? body.businessSlug.trim() : '';
	if (!message) {
		return json({ error: 'Please enter a message.' }, { status: 400 });
	}
	if (message.length > 1000) {
		return json({ error: 'Message is too long (max 1000 characters).' }, { status: 400 });
	}

	const history: ChatTurn[] = Array.isArray(body.history)
		? body.history
				.slice(-8)
				.filter(
					(t): t is ChatTurn =>
						Boolean(t) &&
						(t.role === 'user' || t.role === 'assistant') &&
						typeof t.content === 'string'
				)
		: [];

	const business =
		(businessSlug ? await getBusinessBySlug(businessSlug) : null) ??
		(await getActiveBusinessProfile());

	// Search relevant parts in DB using keywords from the user message
	const tokens = message
		.toLowerCase()
		.replace(/[^a-z0-9\s-]/g, ' ')
		.split(/\s+/)
		.filter((w) => w.length >= 3)
		.slice(0, 5);

	let matchedParts: Array<{
		name: string;
		slug: string;
		sku: string | null;
		brand: string | null;
		price: number;
		stock: number;
		compatibleModels: string | null;
		categoryName: string | null;
	}> = [];

	try {
		if (tokens.length > 0) {
			const searchConditions = tokens.flatMap((tok) => {
				const pattern = `%${tok}%`;
				return [
					ilike(product.name, pattern),
					ilike(product.brand, pattern),
					ilike(product.sku, pattern),
					ilike(product.compatibleModels, pattern)
				];
			});

			matchedParts = await db
				.select({
					name: product.name,
					slug: product.slug,
					sku: product.sku,
					brand: product.brand,
					price: product.price,
					stock: product.stock,
					compatibleModels: product.compatibleModels,
					categoryName: category.name
				})
				.from(product)
				.leftJoin(category, eq(product.categoryId, category.id))
				.where(or(...searchConditions))
				.orderBy(desc(product.isFeatured))
				.limit(8);
		}

		if (matchedParts.length === 0) {
			matchedParts = await db
				.select({
					name: product.name,
					slug: product.slug,
					sku: product.sku,
					brand: product.brand,
					price: product.price,
					stock: product.stock,
					compatibleModels: product.compatibleModels,
					categoryName: category.name
				})
				.from(product)
				.leftJoin(category, eq(product.categoryId, category.id))
				.orderBy(desc(product.isFeatured))
				.limit(6);
		}
	} catch (err) {
		console.error('Catalog lookup for chat failed:', err);
	}

	const suggestedParts = matchedParts.slice(0, 4).map((p) => ({
		name: p.name,
		slug: p.slug,
		price: p.price,
		brand: p.brand,
		stock: p.stock
	}));

	if (!GEMINI_API_KEY) {
		const summary =
			matchedParts.length > 0
				? `Here are parts from ${business.name} that may match your request:\n` +
					matchedParts
						.slice(0, 4)
						.map(
							(p) =>
								`• ${p.name}${p.brand ? ` (${p.brand})` : ''} — KES ${p.price.toLocaleString()}${p.compatibleModels ? ` · Fits: ${p.compatibleModels}` : ''}`
						)
						.join('\n') +
					`\n\nIf you need a specific OEM part we don't list, use our Quote Request page or call ${business.phone}.`
				: `I can help you find parts for motorcycles, three-wheelers, and cars at ${business.name}. Browse /parts or reach us on ${business.phone} (${business.hours}).`;

		return json({
			reply: summary,
			suggestedParts
		});
	}

	const catalogContext = matchedParts
		.map(
			(p) =>
				`- ${p.name} | Brand: ${p.brand ?? 'N/A'} | SKU: ${p.sku ?? 'N/A'} | Price: KES ${p.price} | Stock: ${p.stock} | Models: ${p.compatibleModels ?? 'Universal'} | Link: /parts/${p.slug}`
		)
		.join('\n');

	const systemInstruction = `You are ${business.chatbotName}, the expert parts mechanic assistant for ${business.name} in ${business.location}.
Contact: ${business.phone}, ${business.email}. Hours: ${business.hours}.
Delivery: Same-day Nairobi delivery (KES 300, free over KES 5,000), Countrywide shipping (KES 500, free over KES 10,000), or free counter pickup.
Keep answers concise, practical, and helpful for Kenyan drivers, boda-boda riders, tuk-tuk operators, and mechanics.
Recommend matching parts from our catalog below when relevant, and suggest /request-quote if a part isn't listed.

Relevant catalog items:
${catalogContext || 'No direct matches found; suggest /parts or /request-quote.'}`;

	try {
		const contents = [
			...history.map((turn) => ({
				role: turn.role === 'assistant' ? 'model' : 'user',
				parts: [{ text: turn.content }]
			})),
			{ role: 'user', parts: [{ text: message }] }
		];

		const res = await fetch(
			`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					systemInstruction: { parts: [{ text: systemInstruction }] },
					contents,
					generationConfig: {
						temperature: 0.4,
						maxOutputTokens: 450
					}
				})
			}
		);

		if (!res.ok) {
			throw new Error(`Gemini API returned ${res.status}`);
		}

		const data = await res.json();
		const replyText =
			data?.candidates?.[0]?.content?.parts
				?.map((part: { text?: string }) => part.text ?? '')
				.join('')
				.trim() || 'Sorry, I could not generate a response right now.';

		return json({
			reply: replyText,
			suggestedParts
		});
	} catch (err) {
		console.error('Gemini chat error:', err);
		return json({
			reply: `I'm having trouble connecting to my AI engine right now, but you can browse our catalog at /parts or contact ${business.name} on ${business.phone}.`,
			suggestedParts
		});
	}
};
