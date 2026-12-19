import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { contactEnquirySchema } from '@atelier/shared-types';
import {
  FieldWrapper,
  InstagramLink,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioTextarea,
} from '@atelier/shared-ui';
import { submitContactEnquiry } from '@atelier/supabase-client';
import { requireStudioClient } from '../lib/supabase';

interface ContactFormSectionProps {
  heading: string;
  subheading: string;
}

export const ContactFormSection: React.FC<ContactFormSectionProps> = ({
  heading,
  subheading,
}) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const form = useForm({
    resolver: zodResolver(contactEnquirySchema),
    defaultValues: {
      customerName: '',
      customerEmail: '',
      subject: '',
      message: '',
      companyWebsite: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      const client = requireStudioClient();
      await submitContactEnquiry(client, values);
      setSubmitted(true);
      form.reset();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to send your message right now.',
      );
    }
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
      <div className="lg:col-span-5 space-y-4">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#A85F48]">
          Get in Touch
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#3A281F] leading-tight">
          {heading}
        </h2>
        <p className="text-sm sm:text-base text-[#704638] leading-relaxed">
          {subheading}
        </p>
        <div className="pt-2 border-t border-[#704638]/15 text-xs text-[#704638] space-y-2">
          <p>Private studio correspondence is answered directly by email.</p>
          <p>For specific painting acquisitions or custom commissions, you may also enquire directly from any artwork page.</p>
          <div className="pt-1">
            <InstagramLink
              variant="editorial"
              label="Follow @atelier_noire.studio on Instagram"
              className="text-xs font-medium"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-[#F3EBDD]/80 border border-[#704638]/20 p-5 sm:p-8 rounded-[2px]">
        {submitted ? (
          <StudioNotice
            tone="success"
            title="Message Sent"
            message="Thank you for writing to Atelier Noire Studio. Your correspondence has been received and will be answered by email."
            action={
              <StudioButton size="sm" variant="secondary" onClick={() => setSubmitted(false)}>
                Send Another Note
              </StudioButton>
            }
          />
        ) : (
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {submitError && <StudioNotice tone="error" message={submitError} />}

            {/* Hidden honeypot field for anti-spam protection */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-company-website">Website</label>
              <input
                id="contact-company-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...form.register('companyWebsite')}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper
                label="Your Name"
                htmlFor="contact-name"
                error={form.formState.errors.customerName?.message}
                required
              >
                <StudioInput id="contact-name" type="text" {...form.register('customerName')} />
              </FieldWrapper>

              <FieldWrapper
                label="Email Address"
                htmlFor="contact-email"
                error={form.formState.errors.customerEmail?.message}
                required
              >
                <StudioInput id="contact-email" type="email" {...form.register('customerEmail')} />
              </FieldWrapper>
            </div>

            <FieldWrapper
              label="Subject"
              htmlFor="contact-subject"
              error={form.formState.errors.subject?.message}
              required
            >
              <StudioInput
                id="contact-subject"
                type="text"
                placeholder="Framing enquiry, exhibition question, or studio note"
                {...form.register('subject')}
              />
            </FieldWrapper>

            <FieldWrapper
              label="Message"
              htmlFor="contact-message"
              error={form.formState.errors.message?.message}
              required
            >
              <StudioTextarea
                id="contact-message"
                placeholder="How may the studio assist you?"
                {...form.register('message')}
              />
            </FieldWrapper>

            <div className="pt-2">
              <StudioButton type="submit" loading={form.formState.isSubmitting}>
                Send Correspondence
              </StudioButton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
