import type { ContactEnquiry, EnquiryStatus } from '@atelier/shared-types';
import type { StudioSupabaseClient } from './client.js';
import { triggerStudioEmail } from './notifications.js';

export interface SubmitEnquiryInput {
  customerName: string;
  customerEmail: string;
  subject: string;
  message: string;
  companyWebsite?: string;
}

export async function submitContactEnquiry(
  supabase: StudioSupabaseClient,
  input: SubmitEnquiryInput,
): Promise<{ enquiryId: string; emailSent: boolean }> {
  // Silent spam rejection if hidden honeypot field was populated by an automated bot
  if (input.companyWebsite && input.companyWebsite.trim().length > 0) {
    return { enquiryId: 'spam-filtered', emailSent: false };
  }

  const enquiryId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : undefined;

  const { error } = await supabase.from('contact_enquiries').insert({
    ...(enquiryId ? { id: enquiryId } : {}),
    customer_name: input.customerName.trim(),
    customer_email: input.customerEmail.trim(),
    subject: input.subject.trim(),
    message: input.message.trim(),
    status: 'New',
  });

  if (error) throw new Error(error.message);

  const resolvedId = enquiryId ?? 'submitted';
  const emailResult =
    enquiryId
      ? await triggerStudioEmail(supabase, {
          type: 'contact_enquiry',
          enquiryId,
        })
      : { sent: false };

  return { enquiryId: resolvedId, emailSent: emailResult.sent };
}

export async function fetchAllEnquiriesAdmin(
  supabase: StudioSupabaseClient,
): Promise<ContactEnquiry[]> {
  const { data, error } = await supabase
    .from('contact_enquiries')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as ContactEnquiry[];
}

export async function updateEnquiryStatusAdmin(
  supabase: StudioSupabaseClient,
  id: string,
  status: EnquiryStatus,
): Promise<ContactEnquiry> {
  const { data, error } = await supabase
    .from('contact_enquiries')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as ContactEnquiry;
}
