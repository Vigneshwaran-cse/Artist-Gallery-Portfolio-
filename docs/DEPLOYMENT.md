# Atelier Noire Studio — Production Setup & Deployment Guide

This guide walks through connecting a real Supabase project, provisioning the artist administrator account, importing the original artworks from `Arts/`, configuring Resend transactional emails, and deploying both frontend applications independently on Vercel.

---

## 1. Environment Variables

Copy `.env.example` into a local `.env` file (never commit `.env` to Git):

- **Browser apps (`apps/storefront` & `apps/artist-admin`)**:
  - `VITE_SUPABASE_URL` — Project URL (`https://<ref>.supabase.co`)
  - `VITE_SUPABASE_ANON_KEY` — Public anon key (safe with RLS enabled)
  - `VITE_STOREFRONT_URL` — Public gallery URL (used in Artist Admin's "View Public Gallery" link)
- **Local import / provisioning scripts only (server/CLI only)**:
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY` — **NEVER expose to Vite frontend variables**
- **Supabase Edge Function secrets (`supabase secrets set`)**:
  - `RESEND_API_KEY`
  - `STUDIO_FROM_EMAIL` — Verified Resend sender identity (e.g. `Atelier Noire Studio <studio@your-domain.com>`)
  - `ARTIST_NOTIFICATION_EMAIL` — Private artist inbox (never exposed publicly)
  - `STOREFRONT_URL` — `https://www.your-domain.com`
  - `ADMIN_URL` — `https://studio.your-domain.com`

---

## 2. Supabase Database, RLS & Storage Setup

Link your dedicated Supabase project and apply the SQL migrations in `supabase/migrations/`:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Verify in Supabase Dashboard:
1. All 9 tables have Row Level Security enabled (`profiles`, `user_roles`, `categories`, `artworks`, `artwork_images`, `order_requests`, `commission_requests`, `contact_enquiries`, `site_content`).
2. Storage buckets exist:
   - `artworks` (`public: true`, PNG/JPEG/WebP, 15 MB limit)
   - `commission-references` (`public: false`, PNG/JPEG/WebP, 10 MB limit)
3. Auth URL Configuration (`Authentication -> URL Configuration`):
   - **Site URL**: `https://www.your-domain.com`
   - **Redirect URLs**:
     - `https://www.your-domain.com/**`
     - `https://studio.your-domain.com/**`
     - `http://localhost:5173/**`
     - `http://localhost:5174/**`

---

## 3. Secure Artist Admin Provisioning

Customer sign-ups automatically receive the `customer` role and can **never** escalate to `artist_admin`.

1. Have the artist create her account via Supabase Auth (or Supabase Dashboard -> Authentication -> Users -> Add User).
2. Promote that specific verified email using the service-role provisioning script (or run `SELECT public.promote_user_to_artist_admin('artist@your-domain.com');` in the Supabase SQL Editor):

```bash
npx tsx scripts/provision-artist-admin.ts artist@your-domain.com
```

---

## 4. One-Time Initial Artwork Import

The 25 original PNG artworks reside untouched inside `Arts/` and are indexed in `assets/initial-artworks/manifest.json`.

1. Verify manifest integrity (non-destructive):
   ```bash
   npm run manifest:sync
   ```
2. Import all originals into Supabase Storage (`artworks/originals/...`) and create draft database records (`is_published = false` where metadata is missing):
   ```bash
   npm run import:artworks
   ```
   Re-running `npm run import:artworks` safely skips already-imported files by SHA-256 `source_hash` without creating duplicates.
3. Sign in to the Artist Admin app (`studio.your-domain.com`), open **Artworks & Drafts**, review each imported draft, enter its authentic title, category, medium, dimensions, price (or Price on Request), alt text, frame style, and click **Publish to Gallery**.

---

## 5. Resend Email Edge Function

1. Verify your sending domain in Resend.
2. Configure Edge Function secrets and deploy:

```bash
npx supabase secrets set \
  RESEND_API_KEY=re_xxx \
  STUDIO_FROM_EMAIL="Atelier Noire Studio <studio@your-domain.com>" \
  ARTIST_NOTIFICATION_EMAIL="artist-private@your-domain.com" \
  STOREFRONT_URL="https://www.your-domain.com" \
  ADMIN_URL="https://studio.your-domain.com"

npx supabase functions deploy send-studio-email
```

---

## 6. Independent Vercel Deployments

Deploy the monorepo as **two separate Vercel projects** connected to the same GitHub repository and the same Supabase backend:

### Project A — Customer Storefront (`www.your-domain.com`)
- **Root Directory**: leave as repo root `.` (so npm workspaces resolve `packages/*`) or set **Install Command**: `npm install`
- **Build Command**: `npm run build` (or `npm --workspace=@atelier/shared-types run build && npm --workspace=@atelier/supabase-client run build && npm --workspace=@atelier/shared-ui run build && npm --workspace=@atelier/storefront run build`)
- **Output Directory**: `apps/storefront/dist`
- **Environment Variables**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- **Custom Domain**: `www.your-domain.com` (and apex `your-domain.com` redirecting to `www`)

### Project B — Artist Admin (`studio.your-domain.com`)
- **Root Directory**: leave as repo root `.`
- **Install Command**: `npm install`
- **Build Command**: `npm --workspace=@atelier/shared-types run build && npm --workspace=@atelier/supabase-client run build && npm --workspace=@atelier/shared-ui run build && npm --workspace=@atelier/artist-admin run build`
- **Output Directory**: `apps/artist-admin/dist`
- **Environment Variables**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_STOREFRONT_URL=https://www.your-domain.com`
- **Custom Domain**: `studio.your-domain.com`

---

## 7. Production Verification Checklist

- [ ] Public storefront loads all published works without login; drafts remain invisible.
- [ ] Official Atelier Noire Studio logo displays uncropped in header, auth pages, and footer.
- [ ] Mobile layout verified at 360px–430px with zero horizontal scroll and full uncropped paintings.
- [ ] Clicking "Enquire to Purchase" as a guest opens sign-in, preserves the artwork, and submits the order request upon login.
- [ ] Customer signup cannot sign into `studio.your-domain.com` (blocked by server `is_artist_admin()`).
- [ ] Customer A cannot view Customer B's order requests, commission requests, or private reference images.
- [ ] Publishing an artwork or toggling "Show on Homepage" in Artist Admin immediately reflects on the public storefront.
- [ ] Transactional emails deliver for order submission, commission submission, contact enquiry, and status updates.
