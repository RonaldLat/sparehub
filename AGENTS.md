# auto-spares

Auto spare parts e-commerce site: SvelteKit 3 (Svelte 5 runes), Drizzle ORM, better-auth, Tailwind v4, adapter-netlify. Package manager: **pnpm**.

> **Resuming work:** Read [RESUME.md](./RESUME.md) at the project root for the exact current implementation status, known blockers (`pnpm check` `#lib` errors, `/parts` filter overwrite bug), and remaining tasks.

## Install

`pnpm install` — `prepare` runs `svelte-kit sync`.

## Dev / build / verify

`pnpm dev`        # vite dev (localhost:5173)
`pnpm build`      # vite build (adapter-netlify, output to `build/`)
`pnpm preview`
`pnpm check`      # `svelte-kit sync && svelte-check --tsconfig ./tsconfig.json` — only automated verification; expect 0 errors

No test suite, eslint, Prettier, or `format` script.

## Database (Drizzle + PostgreSQL/Neon)

Schema: `src/lib/server/db/schema.ts`. Client: `src/lib/server/db/index.ts` — loads `DATABASE_URL` from `$app/env/private` in SSR.

`pnpm db:push`       # needs real DATABASE_URL in .env
`pnpm db:generate`   # drizzle-kit generate
`pnpm db:migrate`    # drizzle-kit migrate
`pnpm db:studio`     # drizzle-kit studio
`pnpm db:seed`       # pnpm dlx tsx src/lib/server/db/seed.ts (categories + products)

`drizzle.config.ts` throws if `DATABASE_URL` is unset.

**Node 24 / Neon gotcha:** `src/lib/server/db/index.ts` should call `net.setDefaultAutoSelectFamily(false)` — Node's Happy Eyeballs tries Neon's unreachable IPv6 and hangs.

## Environment

`.env` is gitignored; copy `.env.example`. Holds `DATABASE_URL`, `ORIGIN`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `GEMINI_API_KEY`.

## Auth

better-auth (`better-auth/minimal`), drizzle adapter. Config: `src/lib/server/auth.ts`.

## Architecture

- **Multi-tenant branding:** `business_profile` table. Active profile used site-wide.
- **Part Categories:** engine, electrical, suspension, brakes, body, transmission, filters, lubricants.
- **Vehicle Types:** motorcycle, three-wheeler, sedan, suv, truck, generator. Many-to-many join via `product_vehicle_type`.
- **Product fields:** sku, brand, compatibleModels, oemNumber, condition (new/refurbished/used), leadTimeDays, isSpecialOrder.
- **Variant system:** `product.variantType` (`size` | `material` | `brand` | `single`); `product_variant` table holds per-product variants.
- **Color scheme:** Deep navy primary (#0f172a), industrial orange accent (#ea580c), amber highlights (#f59e0b).
- **AI chatbot:** `/api/chat` (Gemini, needs `GEMINI_API_KEY`). Bot name: "Mech".

## Routes (Implemented vs. Planned — see RESUME.md)

Implemented: `/`, `/parts`, `/parts/[slug]`, `/categories`, `/demo/better-auth`, `/demo/better-auth/login`.
Planned / Remaining: `/categories/[slug]`, `/cart`, `/checkout`, `/orders`, `/admin`, `/admin/business`, `/login`, `/signup`, `/logout`, `/request-quote`.
Planned API: `/api/products`, `/api/cart`, `/api/cart/add`, `/api/cart/remove/[id]`, `/api/orders`, `/api/chat`.

## Deploy (Netlify)

Build command: `pnpm build` · Publish directory: `build` · Node version: 24.

| Variable | Required |
|---|---|
| `DATABASE_URL` | Yes |
| `ORIGIN` | Yes |
| `BETTER_AUTH_SECRET` | Yes |
| `GOOGLE_CLIENT_ID` | No |
| `GOOGLE_CLIENT_SECRET` | No |
| `GEMINI_API_KEY` | No |
