import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CURRENCY_OPTIONS, studioCopySchema } from '@atelier/shared-types';
import {
  FieldWrapper,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioSelect,
  StudioSpinner,
  StudioTextarea,
} from '@atelier/shared-ui';
import { STUDIO_COPY_DEFAULTS, updateStudioCopyAdmin } from '@atelier/supabase-client';
import { useAdminCatalogSync, useStudioCopyAdmin } from '../hooks/useAdminQueries';
import { requireAdminClient } from '../lib/supabase';

export const StudioContentPage: React.FC = () => {
  const { data: currentCopy, isLoading } = useStudioCopyAdmin();
  const syncCatalog = useAdminCatalogSync();
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  );

  const form = useForm({
    resolver: zodResolver(studioCopySchema),
    defaultValues: STUDIO_COPY_DEFAULTS,
  });

  useEffect(() => {
    if (currentCopy) {
      form.reset(currentCopy);
    }
  }, [currentCopy, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    setNotice(null);
    try {
      const client = requireAdminClient();
      await updateStudioCopyAdmin(client, values);
      syncCatalog('site_content');
      setNotice({
        tone: 'success',
        message: 'Studio website copy and currency settings saved and synchronized.',
      });
    } catch (err) {
      setNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to save studio content.',
      });
    }
  });

  if (isLoading) {
    return <StudioSpinner label="Loading studio copy" />;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <header className="border-b border-[#704638]/18 pb-6 space-y-1.5">
        <div className="flex items-center gap-3">
          <p className="text-[12px] uppercase tracking-[0.2em] text-[#9A4F38] font-semibold">
            Editorial Copy &amp; Preferences
          </p>
          <span className="h-[1.5px] w-8 bg-[#A85F48]/50" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2B1C14]">
          Studio Content
        </h1>
        <p className="text-sm text-[#54362B] mt-1">
          Update headlines, artist introduction, commission notes, and gallery currency directly.
        </p>
      </header>

      {notice && <StudioNotice tone={notice.tone} message={notice.message} />}

      <form
        onSubmit={onSubmit}
        className="studio-glass-strong p-6 sm:p-8 rounded-2xl space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldWrapper
            label="Hero Eyebrow"
            htmlFor="copy-eyebrow"
            error={form.formState.errors.hero_eyebrow?.message}
            required
          >
            <StudioInput id="copy-eyebrow" {...form.register('hero_eyebrow')} />
          </FieldWrapper>

          <FieldWrapper
            label="Display Currency"
            htmlFor="copy-currency"
            error={form.formState.errors.currency?.message}
            required
          >
            <StudioSelect id="copy-currency" {...form.register('currency')}>
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </StudioSelect>
          </FieldWrapper>
        </div>

        <FieldWrapper
          label="Homepage Headline"
          htmlFor="copy-hero-headline"
          error={form.formState.errors.hero_headline?.message}
          required
        >
          <StudioInput id="copy-hero-headline" {...form.register('hero_headline')} />
        </FieldWrapper>

        <FieldWrapper
          label="Homepage Subheadline"
          htmlFor="copy-hero-sub"
          error={form.formState.errors.hero_subheadline?.message}
          required
        >
          <StudioTextarea
            id="copy-hero-sub"
            className="min-h-[80px]"
            {...form.register('hero_subheadline')}
          />
        </FieldWrapper>

        <hr className="border-[#704638]/15" />

        <FieldWrapper
          label="Artist Introduction Heading"
          htmlFor="copy-about-heading"
          error={form.formState.errors.about_heading?.message}
          required
        >
          <StudioInput id="copy-about-heading" {...form.register('about_heading')} />
        </FieldWrapper>

        <FieldWrapper
          label="Artist Introduction Story"
          htmlFor="copy-about-body"
          error={form.formState.errors.about_body?.message}
          required
        >
          <StudioTextarea
            id="copy-about-body"
            className="min-h-[140px]"
            {...form.register('about_body')}
          />
        </FieldWrapper>

        <hr className="border-[#704638]/15" />

        <FieldWrapper
          label="Commission Invitation Heading"
          htmlFor="copy-comm-heading"
          error={form.formState.errors.commission_heading?.message}
          required
        >
          <StudioInput id="copy-comm-heading" {...form.register('commission_heading')} />
        </FieldWrapper>

        <FieldWrapper
          label="Commission Description"
          htmlFor="copy-comm-body"
          error={form.formState.errors.commission_body?.message}
          required
        >
          <StudioTextarea
            id="copy-comm-body"
            className="min-h-[100px]"
            {...form.register('commission_body')}
          />
        </FieldWrapper>

        <FieldWrapper
          label="Commission Lead Time Note"
          htmlFor="copy-comm-lead"
          error={form.formState.errors.commission_lead_time?.message}
          required
        >
          <StudioInput id="copy-comm-lead" {...form.register('commission_lead_time')} />
        </FieldWrapper>

        <hr className="border-[#704638]/15" />

        <FieldWrapper
          label="Contact Section Heading"
          htmlFor="copy-contact-heading"
          error={form.formState.errors.contact_heading?.message}
          required
        >
          <StudioInput id="copy-contact-heading" {...form.register('contact_heading')} />
        </FieldWrapper>

        <FieldWrapper
          label="Contact Section Subheading"
          htmlFor="copy-contact-sub"
          error={form.formState.errors.contact_subheading?.message}
          required
        >
          <StudioTextarea
            id="copy-contact-sub"
            className="min-h-[80px]"
            {...form.register('contact_subheading')}
          />
        </FieldWrapper>

        <StudioButton type="submit" size="lg" loading={form.formState.isSubmitting}>
          Save &amp; Synchronize Website Copy
        </StudioButton>
      </form>
    </div>
  );
};
