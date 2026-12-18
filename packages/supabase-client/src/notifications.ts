import type { StudioSupabaseClient } from './client.js';

export type StudioEmailEvent =
  | { type: 'order_submitted'; orderId: string }
  | { type: 'commission_submitted'; commissionId: string }
  | { type: 'contact_enquiry'; enquiryId: string }
  | {
      type: 'status_updated';
      entityType: 'order' | 'commission';
      entityId: string;
      newStatus: string;
      note?: string;
    };

export async function triggerStudioEmail(
  supabase: StudioSupabaseClient,
  event: StudioEmailEvent,
): Promise<{ sent: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('send-studio-email', {
      body: event,
    });

    if (error) {
      return { sent: false, error: error.message };
    }

    return {
      sent: Boolean((data as { sent?: boolean } | null)?.sent ?? true),
      error: (data as { error?: string } | null)?.error,
    };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Unable to send notification email.',
    };
  }
}
