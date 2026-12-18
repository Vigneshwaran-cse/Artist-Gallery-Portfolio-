import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import {
  formatArtworkPrice,
  orderRequestSchema,
  type ArtworkWithDetails,
  type SupportedCurrency,
} from '@atelier/shared-types';
import {
  ArtworkFrame,
  EditorialModal,
  FieldWrapper,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioSelect,
  StudioTextarea,
} from '@atelier/shared-ui';
import { createOrderRequest } from '@atelier/supabase-client';
import { getArtworkImageSrc, requireStudioClient } from '../lib/supabase';
import { useStudioAuth } from '../context/StudioAuthContext';

interface OrderRequestModalProps {
  open: boolean;
  onClose: () => void;
  artwork: ArtworkWithDetails | null;
  currency: SupportedCurrency;
}

export const OrderRequestModal: React.FC<OrderRequestModalProps> = ({
  open,
  onClose,
  artwork,
  currency,
}) => {
  const { profile, email } = useStudioAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);

  const defaultDelivery: 'physical' | 'digital' =
    artwork?.artwork_type === 'digital' ? 'digital' : 'physical';

  const form = useForm({
    resolver: zodResolver(orderRequestSchema),
    defaultValues: {
      artworkId: artwork?.id ?? '',
      customerName: profile?.display_name ?? '',
      requestedDeliveryType: defaultDelivery,
      shippingCityCountry: '',
      customerNote: '',
    },
  });

  useEffect(() => {
    if (!artwork || !open) return;
    setSubmitError(null);
    setSubmittedOrderId(null);
    form.reset({
      artworkId: artwork.id,
      customerName: profile?.display_name ?? '',
      requestedDeliveryType: artwork.artwork_type === 'digital' ? 'digital' : 'physical',
      shippingCityCountry: '',
      customerNote: '',
    });
  }, [artwork, open, profile?.display_name, form]);

  const deliveryType = form.watch('requestedDeliveryType');

  const onSubmit = form.handleSubmit(async (values) => {
    if (!artwork) return;
    setSubmitError(null);
    try {
      const client = requireStudioClient();
      const { order } = await createOrderRequest(client, {
        artworkId: artwork.id,
        artworkTitleSnapshot: artwork.title,
        customerName: values.customerName,
        requestedDeliveryType: values.requestedDeliveryType,
        shippingCityCountry: values.shippingCityCountry,
        customerNote: values.customerNote,
      });
      setSubmittedOrderId(order.id);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit your request right now.',
      );
    }
  });

  if (!artwork) return null;

  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      subtitle="Studio Acquisition Request"
      title={submittedOrderId ? 'Request Received' : `Request "${artwork.title}"`}
      maxWidthClassName="max-w-2xl"
    >
      {submittedOrderId ? (
        <div className="space-y-6 text-center py-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#89917A]/20 text-[#28382D]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h3 className="font-serif text-2xl text-[#3A281F]">
              Thank you for your interest in {artwork.title}
            </h3>
            <p className="text-sm text-[#704638] leading-relaxed">
              Your acquisition request has been recorded for {email || 'your account'}. The studio
              will personally confirm availability and correspondence details with you shortly. No
              online payment is collected at this stage.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Link
              to="/account"
              onClick={onClose}
              className="inline-flex items-center justify-center px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] hover:bg-[#704638] text-xs uppercase tracking-[0.12em] rounded-[2px] transition-colors"
            >
              View My Requests
            </Link>
            <StudioButton variant="secondary" onClick={onClose}>
              Return to Gallery
            </StudioButton>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Selected Artwork Summary */}
          <div className="flex items-center gap-4 p-3.5 bg-[#F3EBDD] border border-[#704638]/20 rounded-[2px]">
            <div className="w-20 shrink-0">
              <ArtworkFrame
                src={getArtworkImageSrc(artwork.preview_image_path || artwork.original_image_path)}
                alt={artwork.alt_text || artwork.title}
                frameStyle={artwork.frame_style}
                imageWidth={artwork.image_width}
                imageHeight={artwork.image_height}
                matPaddingClassName="p-1"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="font-serif text-xl text-[#3A281F] truncate">{artwork.title}</p>
              <p className="text-xs text-[#704638]">
                {[artwork.medium, artwork.dimensions].filter(Boolean).join(' · ') || 'Original Work'}
              </p>
              <p className="text-sm font-medium text-[#A85F48]">
                {formatArtworkPrice(artwork.price, artwork.price_on_request, currency)}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#704638] leading-relaxed">
            Submitting this form registers an official enquiry with the studio. The artist will
            confirm framing, preparation, and next steps directly by email.
          </p>

          {submitError && <StudioNotice tone="error" message={submitError} />}

          <form onSubmit={onSubmit} className="space-y-4">
            <FieldWrapper
              label="Your Full Name"
              htmlFor="order-customer-name"
              error={form.formState.errors.customerName?.message}
              required
            >
              <StudioInput
                id="order-customer-name"
                type="text"
                {...form.register('customerName')}
              />
            </FieldWrapper>

            <FieldWrapper
              label="Preferred Delivery Format"
              htmlFor="order-delivery-type"
              error={form.formState.errors.requestedDeliveryType?.message}
              required
            >
              <StudioSelect
                id="order-delivery-type"
                {...form.register('requestedDeliveryType')}
              >
                {artwork.artwork_type !== 'digital' && (
                  <option value="physical">Physical Original / Framed Dispatch</option>
                )}
                {artwork.artwork_type !== 'physical' && (
                  <option value="digital">High-Resolution Digital Edition</option>
                )}
              </StudioSelect>
            </FieldWrapper>

            {deliveryType === 'physical' && (
              <FieldWrapper
                label="Delivery City & Country"
                htmlFor="order-city-country"
                hint="Helps the studio confirm archival packaging and shipping arrangements."
                error={form.formState.errors.shippingCityCountry?.message}
                required
              >
                <StudioInput
                  id="order-city-country"
                  type="text"
                  placeholder="e.g., Bengaluru, India"
                  {...form.register('shippingCityCountry')}
                />
              </FieldWrapper>
            )}

            <FieldWrapper
              label="Note to the Artist (Optional)"
              htmlFor="order-note"
              error={form.formState.errors.customerNote?.message}
            >
              <StudioTextarea
                id="order-note"
                placeholder="Share framing preferences, gifting notes, or questions about the piece..."
                {...form.register('customerNote')}
              />
            </FieldWrapper>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <StudioButton
                type="submit"
                loading={form.formState.isSubmitting}
                className="flex-1"
              >
                Submit Order Request
              </StudioButton>
              <StudioButton variant="secondary" onClick={onClose}>
                Cancel
              </StudioButton>
            </div>
          </form>
        </div>
      )}
    </EditorialModal>
  );
};
