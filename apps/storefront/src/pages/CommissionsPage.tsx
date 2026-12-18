import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import {
  MAX_COMMISSION_REF_BYTES,
  MAX_COMMISSION_REF_FILES,
  commissionRequestSchema,
} from '@atelier/shared-types';
import {
  BotanicalDivider,
  FieldWrapper,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioSelect,
  StudioTextarea,
} from '@atelier/shared-ui';
import { createCommissionRequest, validateImageFile } from '@atelier/supabase-client';
import { AuthGateDialog } from '../components/AuthGateDialog';
import { useStudioAuth } from '../context/StudioAuthContext';
import { useStudioCopy } from '../hooks/useStudioQueries';
import { requireStudioClient } from '../lib/supabase';

const COMMISSION_DRAFT_STORAGE_KEY = 'atelier-noire-commission-draft';

interface PreviewFile {
  file: File;
  previewUrl: string;
}

export const CommissionsPage: React.FC = () => {
  const { isAuthenticated } = useStudioAuth();
  const { data: studioCopy } = useStudioCopy();
  const [referencePreviews, setReferencePreviews] = useState<PreviewFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedCommissionId, setSubmittedCommissionId] = useState<string | null>(null);
  const [authGateOpen, setAuthGateOpen] = useState(false);

  const form = useForm({
    resolver: zodResolver(commissionRequestSchema),
    defaultValues: {
      artworkType: 'physical' as 'physical' | 'digital' | 'both',
      preferredSize: '',
      medium: '',
      budget: null as number | null,
      description: '',
      requestedDate: '',
    },
  });

  // Restore saved draft after returning from sign-in
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(COMMISSION_DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<{
          artworkType: 'physical' | 'digital' | 'both';
          preferredSize: string;
          medium: string;
          budget: number | null;
          description: string;
          requestedDate: string;
        }>;
        form.reset({
          artworkType: parsed.artworkType ?? 'physical',
          preferredSize: parsed.preferredSize ?? '',
          medium: parsed.medium ?? '',
          budget: parsed.budget ?? null,
          description: parsed.description ?? '',
          requestedDate: parsed.requestedDate ?? '',
        });
      }
    } catch {
      // Ignore invalid draft storage
    }
  }, [form]);

  useEffect(() => {
    return () => {
      referencePreviews.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, [referencePreviews]);

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const remainingSlots = MAX_COMMISSION_REF_FILES - referencePreviews.length;
    if (files.length > remainingSlots) {
      setFileError(`You may attach up to ${MAX_COMMISSION_REF_FILES} reference images.`);
      return;
    }

    const nextPreviews: PreviewFile[] = [];
    for (const file of files) {
      const check = validateImageFile(file, MAX_COMMISSION_REF_BYTES);
      if (!check.valid) {
        setFileError(check.reason);
        return;
      }
      nextPreviews.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setReferencePreviews((prev) => [...prev, ...nextPreviews]);
    e.target.value = '';
  };

  const removeReference = (index: number) => {
    setReferencePreviews((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const executeCommissionSubmission = async (values: {
    artworkType: 'physical' | 'digital' | 'both';
    preferredSize: string;
    medium: string;
    budget: number | null;
    description: string;
    requestedDate: string | null;
  }) => {
    setSubmitError(null);
    try {
      const client = requireStudioClient();
      const { commission } = await createCommissionRequest(client, {
        artworkType: values.artworkType,
        preferredSize: values.preferredSize,
        medium: values.medium,
        budget: values.budget,
        description: values.description,
        requestedDate: values.requestedDate,
        referenceFiles: referencePreviews.map((p) => p.file),
      });
      sessionStorage.removeItem(COMMISSION_DRAFT_STORAGE_KEY);
      setReferencePreviews([]);
      setSubmittedCommissionId(commission.id);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit your commission request.',
      );
    }
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!isAuthenticated) {
      try {
        sessionStorage.setItem(COMMISSION_DRAFT_STORAGE_KEY, JSON.stringify(values));
      } catch {
        // Ignore storage quota errors
      }
      setAuthGateOpen(true);
      return;
    }

    await executeCommissionSubmission({
      artworkType: values.artworkType,
      preferredSize: values.preferredSize,
      medium: values.medium,
      budget: values.budget ?? null,
      description: values.description,
      requestedDate: values.requestedDate ?? null,
    });
  });

  return (
    <div className="bg-[#EFE1D0]/35 py-12 sm:py-20">
      <div className="studio-container">
        <div className="max-w-4xl mx-auto">
          <header className="space-y-4 mb-12 text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">
              Custom Artwork
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#3A281F]">
              {studioCopy?.commission_heading ?? 'Have something special in mind?'}
            </h1>
            <p className="text-sm sm:text-base text-[#704638] max-w-2xl mx-auto leading-relaxed">
              {studioCopy?.commission_body}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {[
                'Pencil Portraits',
                'Favourite Characters',
                'Animal Drawings',
                'Couple & Family Moments',
                'Personalised Gifts',
                'Handmade Art',
              ].map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 bg-[#F3EBDD] border border-[#704638]/25 text-xs text-[#3A281F] rounded-[2px]"
                >
                  {tag}
                </span>
              ))}
            </div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#89917A] font-medium pt-1">
              {studioCopy?.commission_lead_time}
            </p>
            <BotanicalDivider className="pt-2" />
          </header>

          {/* How Commissions Work */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
            {[
              {
                step: 'I. Share Your Idea or Photo',
                detail:
                  'Tell the studio about your subject — whether a portrait from a photograph, pet study, personalised gift, or original concept — along with preferred medium and size.',
              },
              {
                step: 'II. Studio Quotation',
                detail:
                  'The artist reviews your vision and reference photographs personally and shares a tailored studio quotation and timeline.',
              },
              {
                step: 'III. Crafted by Hand',
                detail:
                  'Once confirmed, your personalised artwork is created in the studio and can be followed directly through your account.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-[#F3EBDD] border border-[#704638]/20 p-5 rounded-[2px] space-y-2"
              >
                <h2 className="font-serif text-xl text-[#3A281F]">{item.step}</h2>
                <p className="text-xs sm:text-sm text-[#704638] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          {/* Commission Form Card */}
          <div className="bg-[#F3EBDD]/75 border border-[#704638]/22 p-6 sm:p-10 rounded-[2px]">
            {submittedCommissionId ? (
              <div className="text-center py-6 space-y-5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#89917A]/20 text-[#28382D]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h2 className="font-serif text-3xl text-[#3A281F]">
                  Commission Request Received
                </h2>
                <p className="text-sm text-[#704638] max-w-md mx-auto leading-relaxed">
                  Thank you for sharing your commission vision. The artist will review your notes
                  and inspiration images and follow up via your account and email.
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                  <Link
                    to="/account"
                    className="inline-flex items-center justify-center px-6 py-3 bg-[#A85F48] text-[#F7F1E8] hover:bg-[#704638] text-xs uppercase tracking-[0.14em] rounded-[2px]"
                  >
                    Track My Commission
                  </Link>
                  <StudioButton
                    variant="secondary"
                    onClick={() => {
                      setSubmittedCommissionId(null);
                      form.reset();
                    }}
                  >
                    Submit Another Request
                  </StudioButton>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5" noValidate>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#704638]/15">
                  <div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#3A281F]">
                      Request a Custom Piece
                    </h2>
                    <p className="text-xs text-[#704638]">
                      {isAuthenticated
                        ? 'Your request will be linked directly to your collector account.'
                        : 'You may draft your request here; a collector account is requested upon submission.'}
                    </p>
                  </div>
                </div>

                {submitError && <StudioNotice tone="error" message={submitError} />}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FieldWrapper
                    label="Artwork Format"
                    htmlFor="comm-type"
                    error={form.formState.errors.artworkType?.message}
                    required
                  >
                    <StudioSelect id="comm-type" {...form.register('artworkType')}>
                      <option value="physical">Original Physical Work</option>
                      <option value="digital">Digital Artwork</option>
                      <option value="both">Both Physical &amp; Digital</option>
                    </StudioSelect>
                  </FieldWrapper>

                  <FieldWrapper
                    label="Preferred Size"
                    htmlFor="comm-size"
                    error={form.formState.errors.preferredSize?.message}
                    required
                  >
                    <StudioInput
                      id="comm-size"
                      type="text"
                      placeholder="e.g., A3, 12 × 16 in, or custom"
                      {...form.register('preferredSize')}
                    />
                  </FieldWrapper>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FieldWrapper
                    label="Preferred Medium"
                    htmlFor="comm-medium"
                    error={form.formState.errors.medium?.message}
                    required
                  >
                    <StudioInput
                      id="comm-medium"
                      type="text"
                      placeholder="e.g., Fine-line ink, graphite, colored pencil"
                      {...form.register('medium')}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    label="Estimated Budget (Optional)"
                    htmlFor="comm-budget"
                    error={form.formState.errors.budget?.message}
                  >
                    <StudioInput
                      id="comm-budget"
                      type="number"
                      min={0}
                      placeholder="Optional"
                      {...form.register('budget', { valueAsNumber: true })}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    label="Desired Date (Optional)"
                    htmlFor="comm-date"
                    error={form.formState.errors.requestedDate?.message}
                  >
                    <StudioInput
                      id="comm-date"
                      type="date"
                      {...form.register('requestedDate')}
                    />
                  </FieldWrapper>
                </div>

                <FieldWrapper
                  label="Vision, Subject & Reference Details"
                  htmlFor="comm-description"
                  error={form.formState.errors.description?.message}
                  required
                >
                  <StudioTextarea
                    id="comm-description"
                    placeholder="Share your idea — for example, a graphite portrait from a family photo, a pet study, a personalised gift, or a custom botanical or illustrative piece..."
                    {...form.register('description')}
                  />
                </FieldWrapper>

                {/* Private Reference Image Attachments */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium uppercase tracking-[0.08em] text-[#3A281F]">
                      Reference Inspiration Images (Optional, Private)
                    </label>
                    <span className="text-[11px] text-[#704638]">
                      Up to {MAX_COMMISSION_REF_FILES} images · PNG, JPEG, WebP
                    </span>
                  </div>

                  {fileError && <StudioNotice tone="error" message={fileError} />}

                  <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-[#704638]/40 bg-[#F7F1E8] px-4 py-6 rounded-[2px] cursor-pointer hover:border-[#A85F48] transition-colors">
                    <ImagePlus className="h-5 w-5 text-[#A85F48]" />
                    <span className="text-xs uppercase tracking-[0.12em] text-[#3A281F]">
                      Attach Inspiration Photographs or Sketches
                    </span>
                    <span className="text-[11px] text-[#704638]">
                      Shared privately with the artist only
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      onChange={handleFilesSelected}
                      className="sr-only"
                    />
                  </label>

                  {referencePreviews.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                      {referencePreviews.map((item, idx) => (
                        <div
                          key={item.previewUrl}
                          className="relative border border-[#704638]/25 bg-white p-1.5 rounded-[2px]"
                        >
                          <img
                            src={item.previewUrl}
                            alt={`Reference ${idx + 1}`}
                            className="h-24 w-full object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => removeReference(idx)}
                            aria-label={`Remove reference image ${idx + 1}`}
                            className="absolute top-1 right-1 inline-flex h-7 w-7 items-center justify-center bg-[#3A281F]/80 text-[#F7F1E8] rounded-[2px] hover:bg-[#8C2F26]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <StudioButton
                    type="submit"
                    size="lg"
                    loading={form.formState.isSubmitting}
                    className="w-full sm:w-auto"
                  >
                    Submit Commission Request
                  </StudioButton>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <AuthGateDialog
        open={authGateOpen}
        onClose={() => setAuthGateOpen(false)}
        purposeLabel="submit your custom commission request"
        onAuthenticated={() => {
          setAuthGateOpen(false);
          const v = form.getValues();
          void executeCommissionSubmission({
            artworkType: v.artworkType,
            preferredSize: v.preferredSize,
            medium: v.medium,
            budget: Number.isNaN(v.budget as number) ? null : (v.budget ?? null),
            description: v.description,
            requestedDate: v.requestedDate || null,
          });
        }}
      />
    </div>
  );
};
