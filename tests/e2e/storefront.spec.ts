import { expect, test } from '@playwright/test';
import {
  createInitialMockState,
  installSupabaseTestRoutes,
} from './helpers/mockSupabaseRoutes';

const STOREFRONT_URL = process.env.E2E_ISOLATED
  ? 'http://localhost:5183'
  : 'http://localhost:5173';

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-414', width: 414, height: 896 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

test.describe('Atelier Noire — Customer Storefront E2E', () => {
  test('renders public homepage without login, logo intact, horse/anime/portrait priority order, deck controls, and warm approachable language', async ({
    page,
  }) => {
    const state = createInitialMockState();
    await installSupabaseTestRoutes(page, state);

    await page.goto(STOREFRONT_URL, { waitUntil: 'networkidle' });

    // Official brand logo visible & loaded
    const headerLogo = page.locator('header img[alt="Atelier Noire Studio"]');
    await expect(headerLogo).toBeVisible();
    const logoLoaded = await headerLogo.evaluate(
      (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
    );
    expect(logoLoaded).toBe(true);

    // Visible Sign In entry in public navigation
    await expect(page.locator('header').getByRole('link', { name: /Sign In/i })).toBeVisible();

    // Hero headline, supporting copy & Explore CTA
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Art is more than what you see.',
    );
    await expect(page.getByRole('heading', { level: 1 })).toContainText("It's what you feel.");
    await expect(
      page.getByRole('main').getByRole('link', { name: /Explore the Gallery/i }).first(),
    ).toBeVisible();

    // First image rendered in main Hero MUST be The Wild Stallion (horse drawing)
    const firstHeroAlt = await page.locator('main img').first().getAttribute('alt');
    expect(firstHeroAlt?.toLowerCase()).toContain('horse');

    // Featured Collection: A Little World of Art
    const featuredSection = page.locator('section').filter({ hasText: 'A Little World of Art' });
    await expect(featuredSection).toBeVisible();

    // Strict visual & DOM priority: Horse -> Anime -> Portrait before any flower drawing
    const featuredText = await featuredSection.innerText();
    const stallionIdx = featuredText.indexOf('The Wild Stallion');
    const animeIdx = featuredText.indexOf('Joy in Motion');
    const portraitIdx = featuredText.indexOf('Quiet Portrait');
    const flowerIdx = featuredText.indexOf('Tulips in Bloom');
    expect(stallionIdx).toBeGreaterThan(-1);
    expect(animeIdx).toBeGreaterThan(stallionIdx);
    expect(portraitIdx).toBeGreaterThan(animeIdx);
    expect(flowerIdx).toBeGreaterThan(portraitIdx);

    // Featured carousel advances cleanly from The Wild Stallion to Joy in Motion
    const carousel = page.getByLabel('Curated exhibition showcase');
    await expect(
      carousel.getByRole('heading', { name: 'The Wild Stallion' }),
    ).toBeVisible();
    await carousel.getByRole('button', { name: 'Next artwork' }).click();
    await expect(
      carousel.getByRole('heading', { name: 'Joy in Motion' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Explore All 5 Artworks/i })).toBeVisible();

    // Non-featured published floral works appear in "More Works from the Studio" without repeating featured works
    const moreSection = page.locator('section').filter({ hasText: 'More Works from the Studio' });
    await expect(moreSection).toBeVisible();
    await expect(moreSection.getByRole('heading', { name: 'Red Lotus Study' })).toBeVisible();
    await expect(moreSection.getByRole('heading', { name: 'The Wild Stallion' })).toHaveCount(0);

    // About the Artist, Custom Artwork & Final Section
    await expect(
      page.getByRole('heading', { name: 'A creative mind behind every creation.' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Get to Know Me/i })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Have something special in mind?' }),
    ).toBeVisible();
    await expect(
      page.getByRole('main').getByRole('link', { name: /Request Your Custom Artwork/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Found something you love?' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Get in Touch/i })).toBeVisible();
    await expect(page.getByText('Follow the artist on Instagram.')).toBeVisible();

    // Ensure unpublished draft artwork never leaks onto public pages
    await expect(page.getByText('Draft — 01')).toHaveCount(0);

    // Scroll gently through exhibition sections so lazy artwork frames finish loading before verification
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);

    // Verify all rendered artwork images use object-fit: contain (never cover/cropped)
    const imgFits = await page.locator('main img').evaluateAll((imgs) =>
      imgs.map((el) => ({
        alt: el.getAttribute('alt'),
        fit: getComputedStyle(el).objectFit,
        naturalWidth: (el as HTMLImageElement).naturalWidth,
      })),
    );
    for (const item of imgFits) {
      expect(item.fit).toBe('contain');
      expect(item.naturalWidth).toBeGreaterThan(0);
    }

    // Avoid technical jargon & forbidden classifications in public copy
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/\b(Supabase|Framer Motion|WebGL|TypeScript|Tailwind)\b/i);
    expect(bodyText).not.toMatch(/\b(Floral studies|Botanical studies|Geometric studies|Scientific illustrations)\b/i);
  });

  test('has zero horizontal overflow and preserves priority order & image bounds across all 8 viewports', async ({
    page,
  }) => {
    test.slow();
    const state = createInitialMockState();
    await installSupabaseTestRoutes(page, state);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(STOREFRONT_URL, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `Overflow on homepage at ${vp.name}`).toBeLessThanOrEqual(1);

      const firstHeroAlt = await page.locator('main img').first().getAttribute('alt');
      expect(firstHeroAlt?.toLowerCase(), `Horse first at ${vp.name}`).toContain('horse');

      await page.goto(`${STOREFRONT_URL}/gallery`, { waitUntil: 'networkidle' });
      const galleryOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(galleryOverflow, `Overflow on gallery at ${vp.name}`).toBeLessThanOrEqual(1);
    }
  });

  test('supports gallery category filtering, search, lightbox with Escape close, and sold button disabling', async ({
    page,
  }) => {
    const state = createInitialMockState();
    await installSupabaseTestRoutes(page, state);

    // Navigate from homepage category card via URL query param
    await page.goto(STOREFRONT_URL, { waitUntil: 'networkidle' });
    await page.getByRole('link', { name: /View Pencil Portraits/i }).click();
    await expect(page).toHaveURL(/\/gallery\?category=portraits-and-people/);
    await expect(page.getByText('Showing 1 Work')).toBeVisible();
    await expect(page.getByText('Quiet Portrait')).toBeVisible();

    // Reset to All Works and verify BOTH featured (4) and non-featured (1) works render cleanly
    await page.getByRole('tab', { name: 'All Works' }).click();
    await expect(page.getByText('Showing 5 Works')).toBeVisible();

    // Verify category filtering includes BOTH featured and non-featured floral artworks
    await page.getByRole('tab', { name: 'Flowers & Nature' }).click();
    await expect(page.getByText('Showing 2 Works')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tulips in Bloom' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Red Lotus Study' })).toBeVisible();

    await page.getByRole('tab', { name: 'All Works' }).click();
    await expect(page.getByText('Showing 5 Works')).toBeVisible();

    // Open interactive ArtworkViewer, advance to next artwork via controls, and close via Escape
    await page.getByRole('button', { name: /The Wild Stallion/i }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Next artwork in viewer/i }).click();
    await expect(dialog.getByRole('heading', { name: 'Joy in Motion' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    // Search by title
    await page.getByLabel('Search works by title').fill('Stallion');
    await expect(page.getByText('The Wild Stallion')).toBeVisible();

    // Verify Sold artwork disables request CTA on detail page
    await page.goto(`${STOREFRONT_URL}/artwork/quiet-portrait`, {
      waitUntil: 'networkidle',
    });
    const soldBtn = page.getByRole('button', { name: /Work Collected/i });
    await expect(soldBtn).toBeDisabled();
  });

  test('requires login for order request, preserves selected artwork across login, submits request, and lists it in account', async ({
    page,
  }) => {
    const state = createInitialMockState();
    await installSupabaseTestRoutes(page, state);

    await page.goto(`${STOREFRONT_URL}/artwork/wild-stallion`, {
      waitUntil: 'networkidle',
    });

    // Click Enquire to Purchase as unauthenticated visitor -> AuthGateDialog opens
    await page.getByRole('button', { name: /Enquire to Purchase/i }).click();
    await expect(page.getByText('Collector Account Required')).toBeVisible();

    // Sign in inside gate dialog
    await page.locator('#gate-signin-email').fill('ananya@example.com');
    await page.locator('#gate-signin-password').fill('CollectorPass123');
    await page.getByRole('button', { name: /Sign In & Continue/i }).click();

    // Automatically transitions to Order Request Form for the preserved artwork
    await expect(page.getByText('Studio Acquisition Request')).toBeVisible();
    await expect(page.getByText('The Wild Stallion').first()).toBeVisible();

    await page.locator('#order-customer-name').fill('Ananya Collector');
    await page.locator('#order-city-country').fill('Bengaluru, India');
    await page.locator('#order-note').fill('Please advise on espresso framing.');
    await page.getByRole('button', { name: /Submit Order Request/i }).click();

    await expect(page.getByText('Request Received')).toBeVisible();

    // Navigate to My Requests (/account) and verify submitted order appears
    await page.getByRole('link', { name: /View My Requests/i }).click();
    await expect(page.getByRole('heading', { name: 'Your Collection of Requests' })).toBeVisible();
    await expect(page.getByText('The Wild Stallion')).toBeVisible();
    await expect(page.getByText('Request Received')).toBeVisible();
  });

  test('allows public visitors to send a contact enquiry without signing in', async ({ page }) => {
    const state = createInitialMockState();
    await installSupabaseTestRoutes(page, state);

    const expectedInstaHref =
      'https://www.instagram.com/atelier_noire.studio?lqvp=MXdpOGcyMnloaWIzMg==';

    // Footer & Contact section expose artist Instagram link with small SVG logo
    await page.goto(`${STOREFRONT_URL}/contact`, { waitUntil: 'networkidle' });
    await expect(
      page.locator('main a[href="' + expectedInstaHref + '"] svg'),
    ).toBeVisible();
    await expect(
      page.locator('footer a[href="' + expectedInstaHref + '"] svg'),
    ).toBeVisible();

    await page.locator('#contact-name').fill('Kavya Menon');
    await page.locator('#contact-email').fill('kavya@example.com');
    await page.locator('#contact-subject').fill('Custom portrait enquiry');
    await page.locator('#contact-message').fill('Would love to ask about framing sizes for The Wild Stallion.');
    await page.getByRole('button', { name: /Send Correspondence/i }).click();

    await expect(page.getByText('Message Sent')).toBeVisible();
    expect(state.enquiries.length).toBe(1);

    // About page exposes artist Instagram link with SVG icon
    await page.goto(`${STOREFRONT_URL}/about`, { waitUntil: 'networkidle' });
    await expect(
      page.locator('main a[href="' + expectedInstaHref + '"] svg'),
    ).toBeVisible();
  });

  test('offers Continue with Google across auth gate and login, and completes OAuth callback flow cleanly', async ({
    page,
  }) => {
    const state = createInitialMockState();
    await installSupabaseTestRoutes(page, state);

    // Unauthenticated visitor sees Continue with Google inside AuthGateDialog
    await page.goto(`${STOREFRONT_URL}/artwork/wild-stallion`, {
      waitUntil: 'networkidle',
    });
    await page.getByRole('button', { name: /Enquire to Purchase/i }).click();
    await expect(
      page.getByRole('dialog').getByRole('button', { name: /Continue with Google/i }),
    ).toBeVisible();

    // Check /auth shows Continue with Google and triggers Google OAuth authorize URL cleanly
    await page.goto(`${STOREFRONT_URL}/auth?redirect=%2Fcommissions`, {
      waitUntil: 'networkidle',
    });
    const googleBtn = page.getByRole('button', { name: /Continue with Google/i });
    await expect(googleBtn).toBeVisible();

    // Intercept external Supabase OAuth authorize navigation and simulate Google PKCE callback return
    let oauthAuthorizeUrl = '';
    await page.route('https://e2e-studio.supabase.co/auth/v1/authorize**', async (route) => {
      oauthAuthorizeUrl = route.request().url();
      const authorizeParams = new URL(oauthAuthorizeUrl).searchParams;
      const redirectTo = authorizeParams.get('redirect_to') || `${STOREFRONT_URL}/auth/callback`;
      const callbackUrl = new URL(redirectTo);
      callbackUrl.searchParams.set('code', 'google-pkce-code');
      await route.fulfill({
        status: 302,
        headers: { Location: callbackUrl.toString() },
      });
    });

    await googleBtn.click();
    await expect.poll(() => oauthAuthorizeUrl).toContain('provider=google');
    expect(oauthAuthorizeUrl).toContain('redirect_to=');

    // Real PKCE exchange + profile hydration redirects cleanly into protected/intended page signed in
    await expect(page).toHaveURL(/\/commissions/, { timeout: 10000 });
    await page.goto(`${STOREFRONT_URL}/account`, { waitUntil: 'networkidle' });
    await expect(
      page.getByText('Meera Google Collector · meera.google@gmail.com'),
    ).toBeVisible();
    await expect(
      page.locator('main img[alt="Meera Google Collector"]'),
    ).toBeVisible();

    // Check callback error state handles access_denied cleanly
    await page.goto(`${STOREFRONT_URL}/auth/callback?error=access_denied`, {
      waitUntil: 'networkidle',
    });
    await expect(page.getByText(/Google sign-in was cancelled/i)).toBeVisible();
  });
});
