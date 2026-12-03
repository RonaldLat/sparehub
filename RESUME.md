# Auto Spares (`SpareHub`) — Resume & Handoff Guide

This document summarizes everything currently implemented in `/home/ron/Projects/web/auto-spares`, immediate blockers to fix first, and all remaining work so you can resume directly from this directory.

---

## 1. Quick Start From Root Directory

```bash
cd /home/ron/Projects/web/auto-spares

# 1. Ensure .env exists (copy from .env.example and fill DATABASE_URL, ORIGIN, BETTER_AUTH_SECRET)
cp -n .env.example .env

# 2. Install dependencies (if needed)
pnpm install

# 3. Verify TypeScript / Svelte diagnostics (currently has 10 errors — see Section 3)
pnpm check

# 4. Run dev server
pnpm dev
```

> **Reference codebase:** Most auth, cart, checkout, admin, multi-tenant business profile, and Gemini chat patterns are already proven in `/home/ron/Projects/web/pheny-cakes` and can be adapted for auto parts.

---

## 2. What Is Already Implemented

### Project Scaffolding & Configuration
- **Framework & Tooling (`package.json`, `vite.config.ts`, `tsconfig.json`):**
  - SvelteKit 3 (`^3.2.0`), Svelte 5 (`^5.57.3`, runes mode forced for project files in `vite.config.ts`), Tailwind CSS v4 (`^4.3.5` + forms & typography plugins), `@sveltejs/enhanced-img`, `@sveltejs/adapter-netlify`, `pnpm`.
  - Subpath import alias `"#lib"` / `"#lib/*"` defined in `package.json`.
- **Environment (`src/env.ts`, `.env.example`):**
  - Declares `DATABASE_URL`, `ORIGIN`, and `BETTER_AUTH_SECRET` via `defineEnvVars`.

### Database Schema & Seed Data
- **Drizzle Config (`drizzle.config.ts`):**
  - Configured for Neon PostgreSQL (`@neondatabase/serverless` + `ws` WebSocket constructor) with the Node 24 IPv6 workaround (`net.setDefaultAutoSelectFamily(false)`).
- **DB Client (`src/lib/server/db/index.ts`):**
  - Connects via `neon(DATABASE_URL)` and exports `db` with `schema`.
- **Auth Schema (`src/lib/server/db/auth.schema.ts`):**
  - Better Auth tables: `user` (includes `phone`), `session`, `account`, `verification`.
- **Store Schema (`src/lib/server/db/schema.ts`):**
  - Enums: `orderStatus`, `fulfillmentType`, `variantType` (`size` | `material` | `brand` | `single`), `partCondition` (`new` | `refurbished` | `used`).
  - Tables: `businessProfile`, `category`, `vehicleType`, `product` (auto-specific fields: `sku`, `brand`, `compatibleModels`, `oemNumber`, `condition`, `isFeatured`, `isNew`, `isSpecialOrder`, `discount`, `views`, `weight`, `leadTimeDays`, `variantType`), `productVehicleType` (many-to-many join), `productVariant`, `cart`, `cartItem`, `order`, `orderItem`.
  - Helper: `getProductBySlug(db, slug)`.
- **Seed Script (`src/lib/server/db/seed.ts`, `pnpm db:seed`):**
  - Idempotently seeds:
    - **8 part categories:** `engine`, `electrical`, `suspension`, `brakes`, `body`, `transmission`, `filters`, `lubricants`.
    - **6 vehicle types:** `motorcycle`, `three-wheeler`, `sedan`, `suv`, `truck`, `generator`.
    - **20 spare parts** with KES prices, SKUs, brands (Suzuki, Piaggio, Toyota, NGK, DID, Bosch, Osram, Total, Generic), and vehicle-type links.
    - **1 active `businessProfile`:** `SpareHub` (`chatbotName: 'Mech'`).

### Authentication (Starter Setup)
- **`src/lib/server/auth.ts`:** `betterAuth` configured with `drizzleAdapter(db, { provider: 'pg' })`, `emailAndPassword: { enabled: true }`, and `sveltekitCookies(getRequestEvent)`.
- **`src/hooks.server.ts` & `src/app.d.ts`:** `handleBetterAuth` populates `event.locals.user` and `event.locals.session`.
- **`src/routes/demo/better-auth/`:** Default `sv` demo login/signup/signout routes (to be replaced with production `/login`, `/signup`, `/logout`).

### Styling, Layout & Storefront Pages
- **Theme (`src/routes/layout.css`, `src/app.html`):**
  - Tailwind v4 `@theme` with Inter font, deep navy (`--color-navy-950`..`600`), industrial orange accent (`--color-accent: #ea580c`), amber highlights (`--color-amber: #f59e0b`), surface colors, `.btn-primary`, `.btn-ghost`, and `.card`.
- **Root Layout (`src/routes/+layout.server.ts`, `src/routes/+layout.svelte`):**
  - Sticky navy header (`Home`, `Parts`, `Categories`, Cart link, `My Orders` or `Sign In` → `/demo/better-auth/login`, responsive mobile menu) and 4-column footer.
- **Homepage (`src/routes/+page.server.ts`, `src/routes/+page.svelte`):**
  - Loads all categories with product counts and up to 6 featured products.
  - Sections: Hero + 4-stat strip, horizontal-scrollable Categories row with overlay labels, 3-column Featured Parts grid, Why Choose SpareHub (4 cards), Quote CTA banner, and Testimonials (3 cards).
- **Parts Catalog (`src/routes/parts/+page.server.ts`, `src/routes/parts/+page.svelte`):**
  - Displays parts grid with brand badge, SKU, KES price, stock status, `New`/discount badges, and GET filter form (`q`, `category`, `brand`).
- **Part Detail (`src/routes/parts/[slug]/+page.server.ts`, `src/routes/parts/[slug]/+page.svelte`):**
  - Breadcrumb, part metadata, stock & condition, `compatibleModels` chips, linked `vehicleTypes` badges, quantity stepper + Add to Cart button (UI only), and up to 4 Related Parts.
- **Categories Index (`src/routes/categories/+page.server.ts`, `src/routes/categories/+page.svelte`):**
  - 4-column grid of all 8 part categories with product counts linking to `/parts?category=<slug>`.

---

## 3. Immediate Issues to Fix First

1. **`pnpm check` currently fails with 10 TypeScript errors in 4 files:**
   - **Files affected:**
     - `src/routes/+page.server.ts`
     - `src/routes/categories/+page.server.ts`
     - `src/routes/parts/+page.server.ts`
     - `src/routes/parts/[slug]/+page.server.ts`
   - **Cause:** These files import `'#lib/server/db'` and `'#lib/server/db/schema'` without `.ts` / `/index.ts` extensions, while `package.json` uses Node subpath `"imports"` (`"#lib/*": "./src/lib/*"`) and `tsconfig.json` still maps `"$lib"` instead of `"#lib"`. (Notice `src/hooks.server.ts` and `src/lib/server/auth.ts` work because they use `'#lib/server/auth.ts'` and `'#lib/server/db/index.ts'`.)
   - **Fix:** Update imports in those 4 files to `'#lib/server/db/index.ts'` and `'#lib/server/db/schema.ts'` (or add `#lib` / `#lib/*` path mappings in `tsconfig.json` / configure `$lib` alias), then re-run `pnpm check` until 0 errors.

2. **Broken / 404 links currently rendered in UI:**
   - Header links to `/cart` and `/orders` (not created yet).
   - Footer links to `/request-quote` and `/categories/engine`, `/categories/brakes`, `/categories/filters`, `/categories/electrical` (`src/routes/categories/[slug]` is not created yet — previously caused `404 GET /categories/filters` and `404 GET /categories/body`).
   - Homepage CTA links to `/request-quote` (not created yet).
   - Favicon in `src/app.html` uses `favicon.svg` (ensure no stale `favicon.png` requests).

3. **Bugs / gaps in `/parts` (`src/routes/parts/+page.server.ts` & `+page.svelte`):**
   - Multiple `.where(...)` calls on `query` in `+page.server.ts` overwrite earlier filters instead of combining them with `and(...)`. Combine `categoryId`, `brand`, and search (`name` / `sku` / `compatibleModels`) into a `conditions` array passed to `.where(and(...conditions))`.
   - `search`, `selectedCategory`, and `selectedBrand` in `+page.svelte` initialize to `''` instead of syncing from `data.filters`, so selected filter inputs reset after submit.
   - Add `vehicleType` filter (via `productVehicleType` join) and pagination.

4. **Node 24 / Neon SSR resilience (`src/lib/server/db/index.ts`):**
   - Add `import net from 'node:net'; net.setDefaultAutoSelectFamily(false);` at the top of `src/lib/server/db/index.ts` (matching `drizzle.config.ts` and `seed.ts`) so SSR DB calls do not hang on unreachable IPv6 in Node 24.

5. **Non-functional "Add" / "Add to Cart" buttons:**
   - Buttons on `src/routes/+page.svelte` (Featured Parts) and `src/routes/parts/[slug]/+page.svelte` have no `onclick` handlers or `/api/cart` integration yet.

6. **Database verification & Git:**
   - Confirm `.env` points to your Neon DB and verify `pnpm db:push --force` + `pnpm db:seed` succeed if the database was reset.
   - Project root is not a git repo yet — run `git init` (plus add `.gitignore` excluding `.env`, `node_modules`, `.svelte-kit`, `build`) before major edits.

---

## 4. What Is Remaining to Implement

### A. Core Storefront & Shopping Flow
- [ ] **Category Detail Route (`/categories/[slug]`):** Dedicated page (`+page.server.ts` + `+page.svelte`) displaying category banner, vehicle-type filter, and parts in that category (or clean redirect/handling).
- [ ] **Product Images:** Replace gear SVG placeholders with real part images under `static/images/parts/` and populate `product.image` (and `category.image` if desired) in `seed.ts`.
- [ ] **Product Variants (`productVariant`):** Support `size` / `material` / `brand` / `single` variant selection on `/parts/[slug]` and store `variantId` / `variantLabel` in `cart_item`.
- [ ] **Cart Store & API:**
  - `src/routes/api/cart/+server.ts` (`GET` cart items + totals)
  - `src/routes/api/cart/add/+server.ts` (`POST` add/increment item)
  - `src/routes/api/cart/remove/[id]/+server.ts` (`DELETE` / update quantity)
  - Client cart store (`src/lib/stores/cart.ts`) + live cart badge count in header (`+layout.svelte`).
  - Wire "Add" / "Add to Cart" buttons on `/`, `/parts`, and `/parts/[slug]`.
- [ ] **Cart, Checkout & Orders Pages:**
  - `src/routes/cart/+page.server.ts` + `+page.svelte`
  - `src/routes/checkout/+page.server.ts` + `+page.svelte` (fulfillment type: `shipping` / `local_delivery` / `pickup`, delivery address / pickup location)
  - `src/routes/api/orders/+server.ts` (create order from cart, decrement stock, clear cart)
  - `src/routes/orders/+page.server.ts` + `+page.svelte` (customer order history & status)
- [ ] **Request a Quote (`/request-quote`):** Form for sourcing special-order / unlisted parts (vehicle make/model/year, part name/OEM/SKU, urgency, WhatsApp/email contact), replacing the bakery's `/custom-order`.

### B. Production Auth & Route Protection
- [ ] **Auth Client & Pages:**
  - `src/lib/client/auth-client.ts`
  - `src/routes/login/+page.server.ts` + `+page.svelte`
  - `src/routes/signup/+page.server.ts` + `+page.svelte`
  - `src/routes/logout/+server.ts`
  - Optional Google OAuth provider in `src/lib/server/auth.ts` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`).
  - Update header/footer links to `/login` and remove `/routes/demo/` when ready.
- [ ] **Auth Guard (`src/hooks.server.ts`):**
  - Protect `/cart`, `/checkout`, `/orders`, `/admin` (redirect unauthenticated users to `/login`).
  - Redirect authenticated users away from `/login` and `/signup`.

### C. Multi-Tenant Business Profile, Admin & AI Chatbot
- [ ] **Business Profile Loader (`src/lib/server/businessProfile.ts`):**
  - Load active `business_profile` with in-memory cache + `invalidateBusinessCache()` and `DEFAULT_BUSINESS` fallback; pass via `+layout.server.ts` so header, footer, hero, and contact info render dynamically.
  - Optional `[slug]` business landing page route (`src/routes/[slug]/+page.server.ts`).
- [ ] **Admin Dashboard (`/admin`, `/admin/business`):**
  - `/admin`: overview stats, order status updates, product/part CRUD (create/edit/stock/variants).
  - `/admin/business`: CRUD + set-active + delete business profiles.
- [ ] **AI Mechanic Chatbot ("Mech"):**
  - Add `@google/genai` dependency and `GEMINI_API_KEY` to `src/env.ts` & `.env.example`.
  - `src/routes/api/chat/+server.ts` (rate-limited Gemini endpoint using active business profile and auto-parts prompt).
  - Floating `Chat.svelte` component mounted in `+layout.svelte`.

### D. Final Verification & Deployment
- [ ] Run `pnpm check` → **0 errors, 0 warnings**.
- [ ] Run `pnpm build` → verify `@sveltejs/adapter-netlify` builds cleanly into `build/`.
- [ ] Manual end-to-end check: `/`, `/parts` (search + category + brand + vehicle type filters), `/parts/[slug]`, `/categories`, `/categories/[slug]`, `/login` & `/signup`, `/cart` → `/checkout` → `/orders`, `/request-quote`, `/admin` & `/admin/business`, and AI chat widget.
- [ ] Deploy to Netlify (`pnpm build`, publish `build/`, Node 24) with `DATABASE_URL`, `ORIGIN`, `BETTER_AUTH_SECRET` (and optional `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`).

---

## 5. Suggested Next Prompt When Resuming

When opening a new session from `/home/ron/Projects/web/auto-spares`, you can start with:

> Read `RESUME.md` and `AGENTS.md`. First fix the `#lib` TypeScript errors so `pnpm check` passes, fix the multi-filter bug in `/parts`, and implement `/categories/[slug]`, `/login`, `/signup`, and the `/api/cart` + `/cart` flow.
