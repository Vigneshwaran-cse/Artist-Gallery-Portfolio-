import { describe, expect, it, vi } from 'vitest';
import { MAX_ARTWORK_IMAGE_BYTES } from '@atelier/shared-types';
import {
  fetchMyOrderRequests,
  submitContactEnquiry,
  validateImageFile,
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
});
