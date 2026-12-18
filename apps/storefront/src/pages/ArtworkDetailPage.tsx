import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  ARTWORK_TYPE_LABELS,
  FRAME_STYLE_META,
  formatArtworkPrice,
} from '@atelier/shared-types';
import {
  AvailabilityBadge,
  BotanicalDivider,
  EditorialEmptyState,
  StudioButton,
  StudioSpinner,
} from '@atelier/shared-ui';
import { AnimatedSection } from '../components/AnimatedSection';
import { ArtworkViewer } from '../components/ArtworkViewer';
import { AuthGateDialog } from '../components/AuthGateDialog';
import { ExhibitionArtworkCard } from '../components/ExhibitionArtworkCard';
import { ExhibitionFrame } from '../components/ExhibitionFrame';
import { OrderRequestModal } from '../components/OrderRequestModal';
import { useStudioAuth } from '../context/StudioAuthContext';
import { useArtworkAcquisitionFlow } from '../hooks/useArtworkAcquisitionFlow';
import {
  useArtworkBySlug,
  useRelatedArtworks,
  useStudioCopy,
} from '../hooks/useStudioQueries';
import { getArtworkImageSrc } from '../lib/supabase';

export const ArtworkDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useStudioAuth();
  const { data: studioCopy } = useStudioCopy();
  const { data: artwork, isLoading, isError } = useArtworkBySlug(slug);
  const { data: relatedWorks = [] } = useRelatedArtworks(artwork);

  const flow = useArtworkAcquisitionFlow();
  const [selectedImagePath, setSelectedImagePath] = useState<string | null>(null);

  useEffect(() => {
    setSelectedImagePath(null);
  }, [artwork?.id]);

  // Resume preserved order intent automatically after returning from authentication
  useEffect(() => {
    if (
      artwork &&
      isAuthenticated &&
      searchParams.get('intent') === 'order' &&
      artwork.availability !== 'sold' &&
      artwork.availability !== 'reserved' &&
      artwork.availability !== 'needs_confirmation'
    ) {
      flow.initiateOrderRequest(artwork);
      searchParams.delete('intent');
      setSearchParams(searchParams, { replace: true });
    }
  }, [artwork, isAuthenticated, searchParams, setSearchParams, flow]);

  const currency = studioCopy?.currency ?? 'INR';

  if (isLoading) {
    return (
      <div className="studio-container py-20">
        <StudioSpinner label="Opening artwork dossier" />
      </div>
    );
  }

  if (isError || !artwork) {
    return (
      <div className="studio-container py-16">
        <EditorialEmptyState
          title="Artwork Not Found"
          description="This painting may have been unpublished or moved. Return to the exhibition gallery to explore available works."
          action={
            <Link
              to="/gallery"
              className="inline-flex items-center justify-center px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] text-xs uppercase tracking-[0.12em] rounded-[2px]"
            >
              Return to Gallery
            </Link>
          }
        />
      </div>
    );
  }

  const primaryPath = artwork.preview_image_path || artwork.original_image_path || '';
  const allPaths = Array.from(
    new Set(
      [
        primaryPath,
        ...(artwork.additional_images ?? [])
          .filter((img) => img.image_role === 'detail' || img.is_approved)
          .map((img) => img.storage_path),
      ].filter(Boolean),
    ),
  );

  const activeImageSrc = getArtworkImageSrc(selectedImagePath || primaryPath);
  const isDisabled =
    artwork.availability === 'sold' ||
    artwork.availability === 'reserved' ||
    artwork.availability === 'needs_confirmation';

  return (
    <div className="bg-[#EFE1D0]/35 py-8 sm:py-14">
      <div className="studio-container">
        <nav aria-label="Breadcrumb" className="mb-8">
          <Link
            to="/gallery"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#704638] hover:text-[#A85F48] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Gallery
          </Link>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Original Framed Artwork */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="w-full max-w-[540px]">
              <ExhibitionFrame
                src={activeImageSrc}
                alt={artwork.alt_text || artwork.title}
                frameStyle={artwork.frame_style}
                imageWidth={selectedImagePath ? undefined : artwork.image_width}
                imageHeight={selectedImagePath ? undefined : artwork.image_height}
                loading="eager"
                fetchPriority="high"
                maxHeightPx={520}
                hovered
              />
            </div>

            {allPaths.length > 1 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {allPaths.map((path, idx) => {
                  const active = (selectedImagePath ?? primaryPath) === path;
                  return (
                    <button
                      key={`${path}-${idx}`}
                      type="button"
                      onClick={() => setSelectedImagePath(path)}
                      className={`h-16 w-16 p-1 bg-white border rounded-[2px] transition-all ${
                        active
                          ? 'border-[#A85F48] ring-1 ring-[#A85F48]'
                          : 'border-[#704638]/25 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={getArtworkImageSrc(path)}
                        alt={`${artwork.title} view ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Editorial Information & Request CTA */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
            <div className="flex flex-wrap items-center gap-2.5">
              {artwork.category && (
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#A85F48]">
                  {artwork.category.name}
                </span>
              )}
              <AvailabilityBadge availability={artwork.availability} />
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#3A281F] leading-tight">
              {artwork.title}
            </h1>

            <p className="font-serif text-2xl sm:text-3xl text-[#704638]">
              {formatArtworkPrice(artwork.price, artwork.price_on_request, currency)}
            </p>

            {artwork.description && (
              <p className="text-sm sm:text-base text-[#3A281F]/90 leading-relaxed whitespace-pre-line">
                {artwork.description}
              </p>
            )}

            <dl className="grid grid-cols-2 gap-4 py-5 border-y border-[#704638]/15 text-sm">
              {artwork.medium && (
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                    Medium
                  </dt>
                  <dd className="mt-1 text-[#3A281F]">{artwork.medium}</dd>
                </div>
              )}
              {artwork.dimensions && (
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                    Dimensions
                  </dt>
                  <dd className="mt-1 text-[#3A281F]">{artwork.dimensions}</dd>
                </div>
              )}
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                  Artwork Format
                </dt>
                <dd className="mt-1 text-[#3A281F]">
                  {ARTWORK_TYPE_LABELS[artwork.artwork_type]}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                  Exhibition Frame
                </dt>
                <dd className="mt-1 text-[#3A281F]">
                  {FRAME_STYLE_META[artwork.frame_style].label}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                  Artist Credit
                </dt>
                <dd className="mt-1 text-[#3A281F]">
                  {artwork.artist_credit &&
                  !/no clearly legible.*signature/i.test(artwork.artist_credit)
                    ? artwork.artist_credit
                    : 'Atelier Noire Studio'}
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              <StudioButton
                variant="primary"
                size="lg"
                disabled={isDisabled}
                onClick={() => flow.initiateOrderRequest(artwork)}
                className="w-full"
              >
                {artwork.availability === 'sold'
                  ? 'Work Collected'
                  : artwork.availability === 'reserved'
                    ? 'Currently Reserved'
                    : 'Enquire to Purchase'}
              </StudioButton>

              <p className="text-xs text-[#704638] leading-relaxed">
                {isDisabled
                  ? 'This piece is no longer open for acquisition, though similar custom studies may be requested.'
                  : 'Submitting an acquisition request notifies the studio directly. No payment is processed online.'}
              </p>

              {isDisabled && (
                <Link
                  to="/commissions"
                  className="inline-flex items-center justify-center w-full py-2.5 border border-[#704638]/40 text-xs uppercase tracking-[0.14em] text-[#3A281F] hover:bg-[#F3EBDD] rounded-[2px] transition-colors"
                >
                  Request a Custom Commission
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Related Published Works */}
        {relatedWorks.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#704638]/15">
            <div className="mb-8 flex items-baseline justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#A85F48]">
                  Continue Exploring
                </p>
                <h2 className="font-serif text-3xl font-medium text-[#3A281F]">
                  Related Works
                </h2>
              </div>
              <Link
                to="/gallery"
                className="text-xs uppercase tracking-[0.12em] text-[#704638] hover:text-[#A85F48]"
              >
                All Works
              </Link>
            </div>

            <AnimatedSection
              mode="stagger-children"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 items-start"
            >
              {relatedWorks.map((item) => (
                <ExhibitionArtworkCard
                  key={item.id}
                  artwork={item}
                  currency={currency}
                  onSelect={(selected) => {
                    flow.openLightbox(selected);
                  }}
                />
              ))}
            </AnimatedSection>
            <BotanicalDivider className="mt-14" />
          </section>
        )}
      </div>

      <ArtworkViewer
        artwork={flow.lightboxArtwork}
        artworks={relatedWorks}
        currency={currency}
        onClose={flow.closeLightbox}
        onSelectArtwork={flow.openLightbox}
        onRequestPurchase={flow.initiateOrderRequest}
      />

      <AuthGateDialog
        open={Boolean(flow.authGateArtwork)}
        artwork={flow.authGateArtwork}
        onClose={flow.closeAuthGate}
        onAuthenticated={flow.handleAuthGateSuccess}
      />

      <OrderRequestModal
        open={Boolean(flow.orderArtwork)}
        artwork={flow.orderArtwork}
        currency={currency}
        onClose={flow.closeOrderModal}
      />
    </div>
  );
};
