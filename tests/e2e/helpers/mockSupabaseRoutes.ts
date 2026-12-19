import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';

const ROOT = process.cwd();

export const TEST_CATEGORIES = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    name: 'Animal Drawings',
    slug: 'animals-and-wildlife',
    description: 'Expressive animal drawings full of life, warmth, and character.',
    display_order: 1,
    is_active: true,
    created_at: '2026-12-01T10:00:00Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    name: 'Favourite Characters & Illustrations',
    slug: 'illustrations-and-creative-studies',
    description: 'Imaginary characters, vivid illustrations, and handmade drawings.',
    display_order: 2,
    is_active: true,
    created_at: '2026-12-01T10:05:00Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    name: 'Pencil Portraits',
    slug: 'portraits-and-people',
    description: 'Handmade pencil portraits and personal moments.',
    display_order: 3,
    is_active: true,
    created_at: '2026-12-01T10:10:00Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    name: 'Flowers & Nature',
    slug: 'nature-and-botanicals',
    description: 'Handmade flower drawings in bright colour and soft pencil.',
    display_order: 4,
    is_active: true,
    created_at: '2026-12-01T10:15:00Z',
  },
];

// Uses real PNG files from Arts/ so E2E verifies genuine artwork proportions & priority order
export const TEST_ARTWORKS = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    title: 'The Wild Stallion',
    slug: 'wild-stallion',
    description: 'A rearing horse drawn in soft black pencil with misty shading around its flowing mane.',
    category_id: TEST_CATEGORIES[0]!.id,
    artwork_type: 'physical',
    medium: 'Pencil on Paper',
    dimensions: '11 × 14 in',
    price: 12500,
    price_on_request: false,
    availability: 'available',
    original_image_path: 'originals/file_00000000a2f481fabe47f1d5fdad9968.png',
    preview_image_path: 'originals/file_00000000a2f481fabe47f1d5fdad9968.png',
    source_filename: 'file_00000000a2f481fabe47f1d5fdad9968.png',
    image_width: 1086,
    image_height: 1448,
    frame_style: 'classic_espresso',
    artist_credit: 'Atelier Noire',
    alt_text: 'A rearing horse drawn in soft black pencil.',
    metadata_complete: true,
    is_published: true,
    show_on_homepage: true,
    featured_order: 1,
    homepage_order: 1,
    gallery_order: 1,
    created_at: '2026-12-02T10:00:00Z',
    updated_at: '2026-12-02T10:00:00Z',
    category: TEST_CATEGORIES[0],
    additional_images: [],
  },
  {
    id: '20000000-0000-4000-8000-000000000002',
    title: 'Joy in Motion',
    slug: 'joy-in-motion',
    description: 'A lively anime character portrait bursting with warmth and bright colour.',
    category_id: TEST_CATEGORIES[1]!.id,
    artwork_type: 'physical',
    medium: 'Colour Illustration on Paper',
    dimensions: '9 × 12 in',
    price: 9200,
    price_on_request: false,
    availability: 'available',
    original_image_path: 'originals/file_000000008fbc81fa8fc20130b470fabf.png',
    preview_image_path: 'originals/file_000000008fbc81fa8fc20130b470fabf.png',
    source_filename: 'file_000000008fbc81fa8fc20130b470fabf.png',
    image_width: 1112,
    image_height: 1415,
    frame_style: 'soft_terracotta',
    artist_credit: 'Atelier Noire',
    alt_text: 'A cheerful anime character wearing a straw hat.',
    metadata_complete: true,
    is_published: true,
    show_on_homepage: true,
    featured_order: 2,
    homepage_order: 2,
    gallery_order: 2,
    created_at: '2026-12-03T10:00:00Z',
    updated_at: '2026-12-03T10:00:00Z',
    category: TEST_CATEGORIES[1],
    additional_images: [],
  },
  {
    id: '20000000-0000-4000-8000-000000000003',
    title: 'Quiet Portrait',
    slug: 'quiet-portrait',
    description: 'A gentle pencil portrait of a young woman with a calm expression.',
    category_id: TEST_CATEGORIES[2]!.id,
    artwork_type: 'both',
    medium: 'Pencil on Paper',
    dimensions: '11 × 14 in',
    price: null,
    price_on_request: true,
    availability: 'sold',
    original_image_path: 'originals/file_00000000432881faa5ddf747b283818c.png',
    preview_image_path: 'originals/file_00000000432881faa5ddf747b283818c.png',
    source_filename: 'file_00000000432881faa5ddf747b283818c.png',
    image_width: 1086,
    image_height: 1448,
    frame_style: 'classic_espresso',
    artist_credit: 'Atelier Noire',
    alt_text: 'A pencil portrait of a young woman.',
    metadata_complete: true,
    is_published: true,
    show_on_homepage: true,
    featured_order: 3,
    homepage_order: 3,
    gallery_order: 3,
    created_at: '2026-12-04T10:00:00Z',
    updated_at: '2026-12-04T10:00:00Z',
    category: TEST_CATEGORIES[2],
    additional_images: [],
  },
  {
    id: '20000000-0000-4000-8000-000000000005',
    title: 'Tulips in Bloom',
    slug: 'tulips-in-bloom',
    description: 'Four bright red tulips drawn with rich colour on white paper.',
    category_id: TEST_CATEGORIES[3]!.id,
    artwork_type: 'physical',
    medium: 'Colour Pencil on Paper',
    dimensions: '9 × 12 in',
    price: 7800,
    price_on_request: false,
    availability: 'available',
    original_image_path: 'originals/file_000000006c5481fa85c600ef5768854b.png',
    preview_image_path: 'originals/file_000000006c5481fa85c600ef5768854b.png',
    source_filename: 'file_000000006c5481fa85c600ef5768854b.png',
    image_width: 1192,
    image_height: 1320,
    frame_style: 'botanical_sage',
    artist_credit: 'Atelier Noire',
    alt_text: 'Four red tulips drawn in vibrant colour.',
    metadata_complete: true,
    is_published: true,
    show_on_homepage: true,
    featured_order: 4,
    homepage_order: 4,
    gallery_order: 4,
    created_at: '2026-12-04T12:00:00Z',
    updated_at: '2026-12-04T12:00:00Z',
    category: TEST_CATEGORIES[3],
    additional_images: [],
  },
  {
    id: '20000000-0000-4000-8000-000000000006',
    title: 'Red Lotus Study',
    slug: 'red-lotus-study',
    description: 'Vibrant red lotus flowers and buds glowing against a shaded background.',
    category_id: TEST_CATEGORIES[3]!.id,
    artwork_type: 'physical',
    medium: 'Colour Pencil & Ink on Paper',
    dimensions: '11 × 14 in',
    price: 8900,
    price_on_request: false,
    availability: 'available',
    original_image_path: 'originals/file_000000003b9c8211b715b497c6541ace.png',
    preview_image_path: 'originals/file_000000003b9c8211b715b497c6541ace.png',
    source_filename: 'file_000000003b9c8211b715b497c6541ace.png',
    image_width: 1091,
    image_height: 1442,
    frame_style: 'classic_espresso',
    artist_credit: 'Atelier Noire Studio',
    alt_text: 'Vibrant red lotus flowers against dark foliage.',
    metadata_complete: true,
    is_published: true,
    show_on_homepage: false,
    featured_order: 0,
    homepage_order: 0,
    gallery_order: 5,
    created_at: '2026-12-04T15:00:00Z',
    updated_at: '2026-12-04T15:00:00Z',
    category: TEST_CATEGORIES[3],
    additional_images: [],
  },
  {
    id: '20000000-0000-4000-8000-000000000004',
    title: 'Draft — 01 (99b481fa)',
    slug: 'draft-01-99b481fa',
    description: null,
    category_id: null,
    artwork_type: 'physical',
    medium: null,
    dimensions: null,
    price: null,
    price_on_request: false,
    availability: 'available',
    original_image_path: 'originals/file_0000000099b481faa56a5600eaf6308a.png',
    preview_image_path: 'originals/file_0000000099b481faa56a5600eaf6308a.png',
    source_filename: 'file_0000000099b481faa56a5600eaf6308a.png',
    image_width: 1254,
    image_height: 1254,
    frame_style: 'classic_espresso',
    artist_credit: null,
    alt_text: null,
    metadata_complete: false,
    is_published: false,
    show_on_homepage: false,
    featured_order: 0,
    homepage_order: 0,
    gallery_order: 6,
    created_at: '2026-12-05T10:00:00Z',
    updated_at: '2026-12-05T10:00:00Z',
    category: null,
    additional_images: [],
  },
];

export interface MockSupabaseState {
  currentUser: {
    id: string;
    email: string;
    role: 'customer' | 'artist_admin';
    displayName: string;
    avatarUrl?: string | null;
  } | null;
  artworks: typeof TEST_ARTWORKS;
  categories: typeof TEST_CATEGORIES;
  orders: Array<Record<string, unknown>>;
  commissions: Array<Record<string, unknown>>;
  enquiries: Array<Record<string, unknown>>;
}

export function createInitialMockState(): MockSupabaseState {
  return {
    currentUser: null,
    artworks: structuredClone(TEST_ARTWORKS),
    categories: structuredClone(TEST_CATEGORIES),
    orders: [],
    commissions: [],
    enquiries: [],
  };
}

export async function installSupabaseTestRoutes(
  page: Page,
  state: MockSupabaseState,
): Promise<void> {
  // Serve real local Arts/*.png for storage public image requests
  await page.route('https://e2e-studio.supabase.co/storage/v1/object/public/artworks/**', async (route) => {
    const reqUrl = new URL(route.request().url());
    const filename = path.basename(reqUrl.pathname);
    const localFile = path.join(ROOT, 'Arts', filename);
    if (fs.existsSync(localFile)) {
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: fs.readFileSync(localFile),
      });
      return;
    }
    await route.fulfill({ status: 404 });
  });

  // Auth endpoints
  await page.route('https://e2e-studio.supabase.co/auth/v1/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();

    if (url.pathname.endsWith('/token') && method === 'POST') {
      const grantType = url.searchParams.get('grant_type');
      const body = (req.postDataJSON() ?? {}) as { email?: string; auth_code?: string };

      if (grantType === 'pkce') {
        const pkceAdmin = body.auth_code === 'google-admin-pkce-code';
        state.currentUser = {
          id: pkceAdmin
            ? '99999999-9999-4999-8999-999999999999'
            : '77777777-7777-4777-8777-777777777777',
          email: pkceAdmin ? 'vick1976kkvv@gmail.com' : 'meera.google@gmail.com',
          role: pkceAdmin ? 'artist_admin' : 'customer',
          displayName: pkceAdmin ? 'Atelier Admin' : 'Meera Google Collector',
          avatarUrl: 'https://lh3.googleusercontent.com/mock-avatar.png',
        };
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: `mock-jwt-${state.currentUser.role}`,
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'mock-refresh',
            user: {
              id: state.currentUser.id,
              email: state.currentUser.email,
              aud: 'authenticated',
              role: 'authenticated',
              user_metadata: {
                full_name: state.currentUser.displayName,
                avatar_url: state.currentUser.avatarUrl,
              },
            },
          }),
        });
        return;
      }

      const email = (body?.email ?? 'collector@example.com').trim();
      const isArtist = [
        'saihaswitha913@gmail.com',
        'vick1976kkvv@gmail.com',
      ].includes(email.toLowerCase());
      state.currentUser = {
        id: isArtist
          ? '99999999-9999-4999-8999-999999999999'
          : '88888888-8888-4888-8888-888888888888',
        email,
        role: isArtist ? 'artist_admin' : 'customer',
        displayName: isArtist ? 'Studio Artist' : 'Ananya Collector',
        avatarUrl: null,
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: `mock-jwt-${state.currentUser.role}`,
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: 'mock-refresh',
          user: {
            id: state.currentUser.id,
            email: state.currentUser.email,
            aud: 'authenticated',
            role: 'authenticated',
            user_metadata: { display_name: state.currentUser.displayName },
          },
        }),
      });
      return;
    }

    if (url.pathname.endsWith('/user') && method === 'GET') {
      if (!state.currentUser) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Not authenticated' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: state.currentUser.id,
          email: state.currentUser.email,
          aud: 'authenticated',
          role: 'authenticated',
          user_metadata: { display_name: state.currentUser.displayName },
        }),
      });
      return;
    }

    if (url.pathname.endsWith('/logout') && method === 'POST') {
      state.currentUser = null;
      await route.fulfill({ status: 204 });
      return;
    }

    await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });

  // Edge Functions
  await page.route('https://e2e-studio.supabase.co/functions/v1/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ sent: true }),
    });
  });

  // PostgREST & RPC endpoints
  await page.route('https://e2e-studio.supabase.co/rest/v1/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    const acceptHeader = req.headers()['accept'] ?? '';
    const isSingleObject = acceptHeader.includes('vnd.pgrst.object');

    // RPC: is_artist_admin
    if (url.pathname.endsWith('/rpc/is_artist_admin')) {
      const isAdmin = state.currentUser?.role === 'artist_admin';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isAdmin),
      });
      return;
    }

    if (url.pathname.endsWith('/rpc/admin_list_artworks')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.artworks),
      });
      return;
    }

    if (url.pathname.endsWith('/rpc/admin_get_artwork')) {
      const body = req.postDataJSON() as { p_id?: string };
      const target = state.artworks.find((a) => a.id === body?.p_id) ?? null;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(target),
      });
      return;
    }

    if (url.pathname.endsWith('/rpc/admin_bulk_update_artworks')) {
      const body = req.postDataJSON() as {
        p_ids?: string[];
        p_updates?: Record<string, unknown>;
      };
      let updated = 0;
      for (const art of state.artworks) {
        if (body?.p_ids?.includes(art.id)) {
          Object.assign(art, body.p_updates);
          updated += 1;
        }
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(updated),
      });
      return;
    }

    if (url.pathname.endsWith('/rpc/admin_list_order_requests')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.orders),
      });
      return;
    }

    if (url.pathname.endsWith('/rpc/admin_list_commission_requests')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.commissions),
      });
      return;
    }

    if (url.pathname.endsWith('/site_content')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingleObject ? null : []),
      });
      return;
    }

    if (url.pathname.endsWith('/profiles')) {
      if ((method === 'PATCH' || method === 'POST') && state.currentUser) {
        const body = (req.postDataJSON() ?? {}) as {
          display_name?: string;
          avatar_url?: string;
        };
        if (typeof body.display_name === 'string') {
          state.currentUser.displayName = body.display_name;
        }
        if (typeof body.avatar_url === 'string') {
          state.currentUser.avatarUrl = body.avatar_url;
        }
      }
      const profile = state.currentUser
        ? {
            id: state.currentUser.id,
            display_name: state.currentUser.displayName,
            email: state.currentUser.email,
            avatar_url: state.currentUser.avatarUrl ?? null,
            created_at: '2026-12-01T10:00:00Z',
            updated_at: '2026-12-01T10:00:00Z',
          }
        : null;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingleObject ? profile : profile ? [profile] : []),
      });
      return;
    }

    if (url.pathname.endsWith('/user_roles')) {
      const roleRow = state.currentUser
        ? { role: state.currentUser.role }
        : null;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingleObject ? roleRow : roleRow ? [roleRow] : []),
      });
      return;
    }

    if (url.pathname.endsWith('/categories')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>;
        const created = {
          id: `10000000-0000-4000-8000-0000000000${state.categories.length + 10}`,
          ...body,
          created_at: new Date().toISOString(),
        };
        state.categories.push(created as (typeof state.categories)[number]);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(isSingleObject ? created : [created]),
        });
        return;
      }

      const activeFilter = url.searchParams.get('is_active');
      const items =
        activeFilter === 'eq.true'
          ? state.categories.filter((c) => c.is_active)
          : state.categories;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(items),
      });
      return;
    }

    if (url.pathname.endsWith('/artworks')) {
      if (method === 'PATCH') {
        const idFilter = url.searchParams.get('id')?.replace('eq.', '');
        const body = req.postDataJSON() as Record<string, unknown>;
        const target = state.artworks.find((a) => a.id === idFilter);
        if (target) {
          Object.assign(target, body, { updated_at: new Date().toISOString() });
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(isSingleObject ? target : target ? [target] : []),
        });
        return;
      }

      let items = [...state.artworks];
      if (url.searchParams.get('is_published') === 'eq.true') {
        items = items.filter((a) => a.is_published);
      }
      if (url.searchParams.get('show_on_homepage') === 'eq.true') {
        items = items.filter((a) => a.show_on_homepage);
      }
      const slugParam = url.searchParams.get('slug');
      if (slugParam?.startsWith('eq.')) {
        const slug = slugParam.replace('eq.', '');
        items = items.filter((a) => a.slug === slug);
      }
      const idParam = url.searchParams.get('id');
      if (idParam?.startsWith('eq.')) {
        const id = idParam.replace('eq.', '');
        items = items.filter((a) => a.id === id);
      }
      const catParam = url.searchParams.get('category_id');
      if (catParam?.startsWith('eq.')) {
        const cid = catParam.replace('eq.', '');
        items = items.filter((a) => a.category_id === cid);
      }
      const titleParam = url.searchParams.get('title');
      if (titleParam?.startsWith('ilike.')) {
        const term = titleParam.replace('ilike.', '').replace(/%/g, '').toLowerCase();
        items = items.filter((a) => a.title.toLowerCase().includes(term));
      }
      items.sort((a, b) => (a.featured_order || a.gallery_order) - (b.featured_order || b.gallery_order));

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingleObject ? (items[0] ?? null) : items),
      });
      return;
    }

    if (url.pathname.endsWith('/order_requests')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>;
        const created = {
          id: `30000000-0000-4000-8000-0000000000${state.orders.length + 10}`,
          ...body,
          status: 'New',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        state.orders.unshift(created);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(isSingleObject ? created : [created]),
        });
        return;
      }

      const mine = state.currentUser
        ? state.orders.filter((o) => o.customer_id === state.currentUser?.id)
        : [];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mine),
      });
      return;
    }

    if (url.pathname.endsWith('/commission_requests')) {
      const mine = state.currentUser
        ? state.commissions.filter((c) => c.customer_id === state.currentUser?.id)
        : [];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mine),
      });
      return;
    }

    if (url.pathname.endsWith('/contact_enquiries')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>;
        state.enquiries.unshift({
          id: `40000000-0000-4000-8000-0000000000${state.enquiries.length + 10}`,
          ...body,
          created_at: new Date().toISOString(),
        });
        await route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.enquiries),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(isSingleObject ? null : []),
    });
  });
}
