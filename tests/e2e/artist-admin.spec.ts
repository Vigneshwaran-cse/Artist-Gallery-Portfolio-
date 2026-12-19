import { expect, test } from '@playwright/test';
import {
  createInitialMockState,
  installSupabaseTestRoutes,
} from './helpers/mockSupabaseRoutes';

const ADMIN_URL = process.env.E2E_ISOLATED
  ? 'http://localhost:5184'
  : 'http://localhost:5174';

test.describe('Atelier Noire Studio — Private Artist Admin E2E', () => {
  test('blocks customer and non-allowlisted accounts from entering artist studio', async ({
    page,
  }) => {
    const state = createInitialMockState();
    await installSupabaseTestRoutes(page, state);

    await page.goto(`${ADMIN_URL}/login`, { waitUntil: 'networkidle' });
    await expect(page.locator('img[alt="Atelier Noire Studio"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();

    await page.locator('#admin-login-email').fill('customer@example.com');
    await page.locator('#admin-login-password').fill('CustomerPass123');
    await page.getByRole('button', { name: /Enter Artist Studio/i }).click();

    await expect(
      page.getByText(/does not hold studio management privileges/i),
    ).toBeVisible();

    // Even generic artist emails outside the 2-admin allowlist are strictly rejected
    await page.locator('#admin-login-email').fill('artist@ateliernoire.studio');
    await page.locator('#admin-login-password').fill('GenericArtistPass123');
    await page.getByRole('button', { name: /Enter Artist Studio/i }).click();
    await expect(
      page.getByText(/does not hold studio management privileges/i),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('allows authorized artist to sign in, inspect overview, edit draft metadata, and publish artwork', async ({
    page,
  }) => {
    const state = createInitialMockState();
    await installSupabaseTestRoutes(page, state);

    await page.goto(`${ADMIN_URL}/login`, { waitUntil: 'networkidle' });
    await page.locator('#admin-login-email').fill('saihaswitha913@gmail.com');
    await page.locator('#admin-login-password').fill('MockTestPass123');
    await page.getByRole('button', { name: /Enter Artist Studio/i }).click();

    await expect(page.getByRole('heading', { name: 'Studio Overview' })).toBeVisible();
    await expect(page.getByText('Published Artworks')).toBeVisible();
    await expect(page.getByText('Studio Drafts')).toBeVisible();

    // Navigate to Artworks & Drafts
    await page.getByRole('link', { name: /^Artworks$/i }).click();
    await expect(page.getByText('Draft — 01 (99b481fa)')).toBeVisible();

    // Open draft editor, fill metadata, toggle Show on Homepage, and publish
    await page.getByRole('link', { name: /Edit/i }).nth(5).click();
    await expect(page.getByRole('heading', { name: /Edit "Draft — 01/i })).toBeVisible();

    await page.locator('#art-title').fill('Botanical Sunflower Half-Study');
    await page.locator('#art-slug').fill('botanical-sunflower-half-study');
    await page.locator('#art-type').selectOption('physical');
    await page.locator('#art-availability').selectOption('available');
    await page.locator('#art-medium').fill('Ink & Marker on Cotton Paper');
    await page.locator('#art-dimensions').fill('10 × 10 in');
    await page.locator('#art-price').fill('7500');
    await page.locator('#art-alt').fill('Half sunflower with emerald leaves and geometric dot accent.');
    await page.getByLabel(/Approve restored image/i).check();
    await page.getByLabel('Show on Homepage').check();

    await page.getByRole('button', { name: 'Publish to Gallery' }).first().click();

    await expect(
      page.getByText(/Artwork approved, published, and synchronized with the public gallery/i),
    ).toBeVisible();
    expect(state.artworks[5]!.is_published).toBe(true);
    expect(state.artworks[5]!.show_on_homepage).toBe(true);

    // Check Categories page
    await page.getByRole('link', { name: /^Categories$/i }).click();
    await expect(page.getByRole('heading', { name: 'Animal Drawings' })).toBeVisible();

    // Check Order Requests page
    await page.getByRole('link', { name: /Order Requests/i }).click();
    await expect(page.getByRole('heading', { name: 'Order Requests', exact: true })).toBeVisible();
  });
});
