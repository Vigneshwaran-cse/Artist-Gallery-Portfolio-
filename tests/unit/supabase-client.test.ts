import { describe, expect, it, vi } from 'vitest';
import { MAX_ARTWORK_IMAGE_BYTES } from '@atelier/shared-types';
import {
  ensureUserProfileFromSession,
  fetchMyOrderRequests,
  signInWithGoogleOAuth,
  submitContactEnquiry,
  validateImageFile,
  verifyServerArtistAdmin,
  type StudioSupabaseClient,
} from '@atelier/supabase-client';

describe('supabase-client security & validation helpers', () => {
  it('rejects unsupported file formats and oversized images', () => {
    const svgFile = new File(['<svg></svg>'], 'bad.svg', { type: 'image/svg+xml' });
    expect(validateImageFile(svgFile).valid).toBe(false);

    const pngFile = new File([new Uint8Array(128)], 'lotus.png', { type: 'image/png' });
    expect(validateImageFile(pngFile).valid).toBe(true);

    const tooLarge = {
      type: 'image/png',
      size: MAX_ARTWORK_IMAGE_BYTES + 1,
    } as unknown as File;
    expect(validateImageFile(tooLarge).valid).toBe(false);
  });

  it('never selects private artist_note in customer order requests query', async () => {
    const selectMock = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data: [], error: null }),
      }),
    });

    const fakeClient = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'cust-1' } }, error: null }),
      },
      from: vi.fn().mockReturnValue({
        select: selectMock,
      }),
    } as unknown as StudioSupabaseClient;

    await fetchMyOrderRequests(fakeClient);
    expect(selectMock).toHaveBeenCalledTimes(1);
    const selectedColumns = String(selectMock.mock.calls[0]?.[0] ?? '');
    expect(selectedColumns).not.toContain('artist_note');
  });

  it('short-circuits contact enquiry when honeypot field is filled', async () => {
    const insertMock = vi.fn();
    const fakeClient = {
      from: vi.fn().mockReturnValue({ insert: insertMock }),
      functions: { invoke: vi.fn() },
    } as unknown as StudioSupabaseClient;

    const result = await submitContactEnquiry(fakeClient, {
      customerName: 'Bot',
      customerEmail: 'bot@example.com',
      subject: 'Spam',
      message: 'Spam content here',
      companyWebsite: 'https://spam.example',
    });

    expect(result.enquiryId).toBe('spam-filtered');
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('initiates Google OAuth sign-in with select_account and profile scopes', async () => {
    const signInWithOAuth = vi.fn().mockResolvedValue({ data: {}, error: null });
    const fakeClient = {
      auth: { signInWithOAuth },
    } as unknown as StudioSupabaseClient;

    await signInWithGoogleOAuth(fakeClient, 'http://localhost:5173/auth/callback?next=%2Faccount');

    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: 'http://localhost:5173/auth/callback?next=%2Faccount',
        scopes: 'openid email profile',
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });
  });

  it('blocks non-allowlisted emails from artist admin verification without RPC grant', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    const fakeNonAdmin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'u1', email: 'artist@ateliernoire.studio' } },
        }),
      },
      rpc,
    } as unknown as StudioSupabaseClient;

    expect(await verifyServerArtistAdmin(fakeNonAdmin)).toBe(false);
    expect(rpc).not.toHaveBeenCalled();

    const fakeAllowedAdmin = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'u2', email: 'Saihaswitha913@gmail.com' } },
        }),
      },
      rpc,
    } as unknown as StudioSupabaseClient;

    expect(await verifyServerArtistAdmin(fakeAllowedAdmin)).toBe(true);
    expect(rpc).toHaveBeenCalledWith('is_artist_admin');
  });

  it('fills missing Google avatar_url without overwriting customized display_name', async () => {
    const maybeSingleUpdate = vi.fn().mockResolvedValue({
      data: {
        id: 'u-google',
        display_name: 'Custom Name',
        email: 'collector@gmail.com',
        avatar_url: 'https://lh3.googleusercontent.com/avatar.png',
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-19T00:00:00Z',
      },
      error: null,
    });
    const updateFn = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({ maybeSingle: maybeSingleUpdate }),
      }),
    });
    const selectFn = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({
          data: {
            id: 'u-google',
            display_name: 'Custom Name',
            email: 'collector@gmail.com',
            avatar_url: null,
            created_at: '2026-12-01T00:00:00Z',
            updated_at: '2026-12-01T00:00:00Z',
          },
          error: null,
        }),
      }),
    });

    const fakeClient = {
      from: vi.fn().mockReturnValue({
        select: selectFn,
        update: updateFn,
      }),
    } as unknown as StudioSupabaseClient;

    const hydrated = await ensureUserProfileFromSession(fakeClient, {
      id: 'u-google',
      email: 'collector@gmail.com',
      user_metadata: {
        full_name: 'Google Full Name',
        picture: 'https://lh3.googleusercontent.com/avatar.png',
      },
    });

    expect(updateFn).toHaveBeenCalledWith(
      expect.objectContaining({
        avatar_url: 'https://lh3.googleusercontent.com/avatar.png',
      }),
    );
    const updatedArg = updateFn.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(updatedArg.display_name).toBeUndefined();
    expect(hydrated?.avatar_url).toBe('https://lh3.googleusercontent.com/avatar.png');
  });
});
