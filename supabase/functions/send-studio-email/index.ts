import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type EmailPayload =
  | { type: 'order_submitted'; orderId: string }
  | { type: 'commission_submitted'; commissionId: string }
  | { type: 'contact_enquiry'; enquiryId: string }
  | {
      type: 'status_updated';
      entityType: 'order' | 'commission';
      entityId: string;
      newStatus: string;
    };

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderStudioEmail(params: {
  eyebrow: string;
  heading: string;
  paragraphs: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:28px 0 0;"><a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#A85F48;color:#F7F1E8;text-decoration:none;padding:12px 24px;font-family:'DM Sans',Arial,sans-serif;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;border-radius:2px;">${escapeHtml(params.ctaLabel)}</a></p>`
      : '';

  const bodyHtml = params.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px;color:#3A281F;font-family:'DM Sans',Arial,sans-serif;font-size:15px;line-height:1.65;">${p}</p>`,
    )
    .join('');

  return `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background-color:#F3EBDD;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;margin:0 auto;background-color:#F7F1E8;border:1px solid rgba(112,70,56,0.22);border-radius:2px;">
      <tr>
        <td style="padding:32px 36px 20px;border-bottom:1px solid rgba(112,70,56,0.14);text-align:center;">
          <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:26px;letter-spacing:0.02em;color:#3A281F;">Atelier Noire Studio</p>
          <p style="margin:6px 0 0;font-family:'DM Sans',Arial,sans-serif;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#A85F48;">${escapeHtml(params.eyebrow)}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:32px 36px;">
          <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:500;color:#3A281F;line-height:1.3;">${escapeHtml(params.heading)}</h1>
          ${bodyHtml}
          ${ctaHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:20px 36px;background-color:#F3EBDD;border-top:1px solid rgba(112,70,56,0.14);">
          <p style="margin:0;font-family:'DM Sans',Arial,sans-serif;font-size:12px;line-height:1.6;color:#704638;">
            ${escapeHtml(params.footerNote ?? 'Atelier Noire Studio — Original Artwork & Personalised Commissions. Please reply only via our studio correspondence page if you need additional assistance.')}
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  to: string[];
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      ...(params.replyTo ? { reply_to: params.replyTo } : {}),
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    return { ok: false, error: `Resend API error (${response.status}): ${errText}` };
  }
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('STUDIO_FROM_EMAIL') ?? 'Atelier Noire Studio <studio@your-domain.com>';
    const artistEmail = Deno.env.get('ARTIST_NOTIFICATION_EMAIL');
    const storefrontUrl = Deno.env.get('STOREFRONT_URL') ?? 'http://localhost:5173';
    const adminUrl = Deno.env.get('ADMIN_URL') ?? 'http://localhost:5174';

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ sent: false, error: 'Missing Supabase environment variables.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (!resendApiKey || !artistEmail) {
      return new Response(
        JSON.stringify({
          sent: false,
          error: 'Email service secrets (RESEND_API_KEY / ARTIST_NOTIFICATION_EMAIL) are not configured yet.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const body = (await req.json()) as EmailPayload;
    const authHeader = req.headers.get('Authorization') ?? '';

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: authHeader ? { Authorization: authHeader } : {} },
    });

    if (body.type === 'order_submitted') {
      const { data: userData } = await callerClient.auth.getUser();
      if (!userData.user) {
        return new Response(JSON.stringify({ sent: false, error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: order, error } = await adminClient
        .from('order_requests')
        .select('*')
        .eq('id', body.orderId)
        .single();

      if (error || !order || order.customer_id !== userData.user.id) {
        return new Response(JSON.stringify({ sent: false, error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const customerHtml = renderStudioEmail({
        eyebrow: 'Acquisition Request Received',
        heading: `Thank you, ${order.customer_name_snapshot}`,
        paragraphs: [
          `We have received your request to acquire <strong>${escapeHtml(order.artwork_title_snapshot)}</strong> (${escapeHtml(order.requested_delivery_type)} edition).`,
          'The artist will personally review availability and reply with confirmation details shortly. No payment has been charged at this stage.',
        ],
        ctaLabel: 'View My Requests',
        ctaUrl: `${storefrontUrl}/account`,
      });

      const artistHtml = renderStudioEmail({
        eyebrow: 'New Order Request',
        heading: `Order Request for ${order.artwork_title_snapshot}`,
        paragraphs: [
          `<strong>Collector:</strong> ${escapeHtml(order.customer_name_snapshot)} (${escapeHtml(order.customer_email_snapshot)})`,
          `<strong>Preferred Format:</strong> ${escapeHtml(order.requested_delivery_type)}`,
          order.shipping_city_country
            ? `<strong>Destination:</strong> ${escapeHtml(order.shipping_city_country)}`
            : '<strong>Destination:</strong> Not specified',
          order.customer_note
            ? `<strong>Message:</strong> ${escapeHtml(order.customer_note)}`
            : '<strong>Message:</strong> None provided',
        ],
        ctaLabel: 'Review in Artist Studio',
        ctaUrl: `${adminUrl}/orders`,
      });

      const [custRes, artistRes] = await Promise.all([
        sendViaResend({
          apiKey: resendApiKey,
          from: fromEmail,
          to: [order.customer_email_snapshot],
          subject: `Atelier Noire Studio — Request Received for ${order.artwork_title_snapshot}`,
          html: customerHtml,
        }),
        sendViaResend({
          apiKey: resendApiKey,
          from: fromEmail,
          to: [artistEmail],
          subject: `[Studio] New Acquisition Request: ${order.artwork_title_snapshot}`,
          html: artistHtml,
          replyTo: order.customer_email_snapshot,
        }),
      ]);

      return new Response(
        JSON.stringify({ sent: custRes.ok && artistRes.ok, error: custRes.error ?? artistRes.error }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (body.type === 'commission_submitted') {
      const { data: userData } = await callerClient.auth.getUser();
      if (!userData.user) {
        return new Response(JSON.stringify({ sent: false, error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: commission, error } = await adminClient
        .from('commission_requests')
        .select('*, customer:profiles(display_name, email)')
        .eq('id', body.commissionId)
        .single();

      if (error || !commission || commission.customer_id !== userData.user.id) {
        return new Response(JSON.stringify({ sent: false, error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const customerEmail = commission.customer?.email ?? userData.user.email ?? '';
      const customerName = commission.customer?.display_name ?? 'Collector';

      const customerHtml = renderStudioEmail({
        eyebrow: 'Commission Enquiry Received',
        heading: `Thank you, ${customerName}`,
        paragraphs: [
          `We have received your custom commission request (${escapeHtml(commission.medium)}, ${escapeHtml(commission.preferred_size)}).`,
          'The artist will review your notes and reference inspirations and share a personalized studio quotation and timeline.',
        ],
        ctaLabel: 'Track Commission Request',
        ctaUrl: `${storefrontUrl}/account`,
      });

      const artistHtml = renderStudioEmail({
        eyebrow: 'New Custom Commission',
        heading: `New ${commission.medium} Commission Request`,
        paragraphs: [
          `<strong>Collector:</strong> ${escapeHtml(customerName)} (${escapeHtml(customerEmail)})`,
          `<strong>Type &amp; Size:</strong> ${escapeHtml(commission.artwork_type)} — ${escapeHtml(commission.preferred_size)}`,
          `<strong>Vision:</strong> ${escapeHtml(commission.description)}`,
        ],
        ctaLabel: 'Open Commission Desk',
        ctaUrl: `${adminUrl}/commissions`,
      });

      const [custRes, artistRes] = await Promise.all([
        customerEmail
          ? sendViaResend({
              apiKey: resendApiKey,
              from: fromEmail,
              to: [customerEmail],
              subject: 'Atelier Noire Studio — Commission Request Received',
              html: customerHtml,
            })
          : Promise.resolve({ ok: true }),
        sendViaResend({
          apiKey: resendApiKey,
          from: fromEmail,
          to: [artistEmail],
          subject: `[Studio] New Commission Request (${commission.medium})`,
          html: artistHtml,
          replyTo: customerEmail || undefined,
        }),
      ]);

      return new Response(
        JSON.stringify({ sent: custRes.ok && artistRes.ok }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (body.type === 'contact_enquiry') {
      const { data: enquiry, error } = await adminClient
        .from('contact_enquiries')
        .select('*')
        .eq('id', body.enquiryId)
        .single();

      if (error || !enquiry) {
        return new Response(JSON.stringify({ sent: false, error: 'Enquiry not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const ageMs = Date.now() - new Date(enquiry.created_at).getTime();
      if (ageMs > 5 * 60 * 1000) {
        return new Response(JSON.stringify({ sent: false, error: 'Enquiry window expired' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const artistHtml = renderStudioEmail({
        eyebrow: 'Studio Contact Message',
        heading: enquiry.subject,
        paragraphs: [
          `<strong>From:</strong> ${escapeHtml(enquiry.customer_name)} (${escapeHtml(enquiry.customer_email)})`,
          `<strong>Message:</strong><br/>${escapeHtml(enquiry.message).replace(/\n/g, '<br/>')}`,
        ],
        ctaLabel: 'View in Artist Studio',
        ctaUrl: `${adminUrl}/enquiries`,
      });

      const res = await sendViaResend({
        apiKey: resendApiKey,
        from: fromEmail,
        to: [artistEmail],
        subject: `[Studio Correspondence] ${enquiry.subject}`,
        html: artistHtml,
        replyTo: enquiry.customer_email,
      });

      return new Response(JSON.stringify({ sent: res.ok, error: res.error }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (body.type === 'status_updated') {
      const { data: userData } = await callerClient.auth.getUser();
      if (!userData.user) {
        return new Response(JSON.stringify({ sent: false, error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: roleRow } = await adminClient
        .from('user_roles')
        .select('role')
        .eq('user_id', userData.user.id)
        .single();

      if (roleRow?.role !== 'artist_admin') {
        return new Response(JSON.stringify({ sent: false, error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (body.entityType === 'order') {
        const { data: order } = await adminClient
          .from('order_requests')
          .select('*')
          .eq('id', body.entityId)
          .single();

        if (!order?.customer_email_snapshot) {
          return new Response(JSON.stringify({ sent: false, error: 'Recipient not found' }), {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const html = renderStudioEmail({
          eyebrow: 'Studio Update',
          heading: `Update on ${order.artwork_title_snapshot}`,
          paragraphs: [
            `Hello ${escapeHtml(order.customer_name_snapshot)},`,
            `Your acquisition request status is now: <strong>${escapeHtml(body.newStatus)}</strong>.`,
            'Visit your account page to review the current details.',
          ],
          ctaLabel: 'View My Requests',
          ctaUrl: `${storefrontUrl}/account`,
        });

        const res = await sendViaResend({
          apiKey: resendApiKey,
          from: fromEmail,
          to: [order.customer_email_snapshot],
          subject: `Atelier Noire Studio — Update on ${order.artwork_title_snapshot}`,
          html,
        });

        return new Response(JSON.stringify({ sent: res.ok, error: res.error }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: commission } = await adminClient
        .from('commission_requests')
        .select('*, customer:profiles(display_name, email)')
        .eq('id', body.entityId)
        .single();

      const recipient = commission?.customer?.email;
      if (!recipient) {
        return new Response(JSON.stringify({ sent: false, error: 'Recipient not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const html = renderStudioEmail({
        eyebrow: 'Commission Update',
        heading: `Your ${commission.medium} Commission Update`,
        paragraphs: [
          `Hello ${escapeHtml(commission.customer?.display_name ?? 'Collector')},`,
          `Your commission request status has been updated to: <strong>${escapeHtml(body.newStatus)}</strong>.`,
          commission.quotation !== null
            ? `Studio quotation: <strong>${escapeHtml(String(commission.quotation))}</strong>`
            : 'Please visit your account page for the latest studio details.',
        ],
        ctaLabel: 'View Commission Status',
        ctaUrl: `${storefrontUrl}/account`,
      });

      const res = await sendViaResend({
        apiKey: resendApiKey,
        from: fromEmail,
        to: [recipient],
        subject: `Atelier Noire Studio — Commission Update (${body.newStatus})`,
        html,
      });

      return new Response(JSON.stringify({ sent: res.ok, error: res.error }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ sent: false, error: 'Unsupported event type' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        sent: false,
        error: err instanceof Error ? err.message : 'Unexpected email service error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
