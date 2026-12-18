# Atelier Noire Studio

Botanical art gallery storefront and independent artist management platform connected to one shared Supabase backend.

## Architecture

- **`apps/storefront`**: Public editorial art gallery (`www.your-domain.com`) with museum-style framing, three motion systems (Floating Gallery Deck, Artwork Pop-In Reveal, Botanical Exhibition Scroll), dynamic filtering, lightbox, collector authentication, order requests, and bespoke commission submissions.
- **`apps/artist-admin`**: Private artist studio portal (`studio.your-domain.com`) gated by server-verified `artist_admin` role authorization for uploading artworks, editing drafts, toggling homepage exhibition order, managing categories, reviewing orders/commissions/enquiries, and updating studio copy.
- **`packages/shared-types`**: Domain types, color/frame tokens, price/slug formatters, and Zod validation schemas.
- **`packages/supabase-client`**: Shared Supabase client factory, Storage helpers, RLS-aligned queries, Realtime catalog sync, and notification triggers.
- **`packages/shared-ui`**: Official `AtelierLogo`, uncropped `ArtworkFrame` (`object-fit: contain`), badges, modals, and form primitives.
- **`supabase/`**: SQL schema, strict RLS & column-level security migrations, Storage bucket policies, and Resend email Edge Function (`send-studio-email`).
- **`scripts/`**: Non-destructive initial artwork manifest generator (`sync-artwork-manifest.ts`), idempotent importer (`import-initial-artworks.ts`), and secure admin role provisioning script (`provision-artist-admin.ts`).

## Local Development

```bash
npm install
npm run build
```

Configure `.env` (or per-app `.env.local` in `apps/storefront` and `apps/artist-admin`) using `.env.example`:

```bash
npm run dev:storefront   # http://localhost:5173
npm run dev:admin        # http://localhost:5174
```

## Verification Commands

```bash
npm test                 # Vitest unit & schema/security tests
npm run typecheck        # Strict TypeScript checks across all workspaces
npm run lint             # ESLint across frontend applications
npm run build            # Production builds for packages and both apps
npm run test:e2e         # Playwright Chrome E2E & responsive checks (intercepted test routes)
```

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for full Supabase, Resend, artwork import, and Vercel production setup instructions.
