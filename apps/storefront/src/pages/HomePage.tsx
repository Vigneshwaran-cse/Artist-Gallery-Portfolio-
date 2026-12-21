import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { ArtworkWithDetails } from '@atelier/shared-types';
import { BotanicalDivider } from '@atelier/shared-ui';
import { BotanicalExhibitionBand } from '../animations';
import { AnimatedSection } from '../components/AnimatedSection';
import { ArtworkViewer } from '../components/ArtworkViewer';
import { AuthGateDialog } from '../components/AuthGateDialog';
import { CommissionCTA } from '../components/CommissionCTA';
import { ExhibitionInvite } from '../components/ExhibitionInvite';
import { ExhibitionArtworkCard } from '../components/ExhibitionArtworkCard';
import { FeaturedArtwork } from '../components/FeaturedArtwork';
import { GalleryCategoryFilter } from '../components/GalleryCategoryFilter';
import { HeroExperience } from '../components/HeroExperience';
import { MagneticButton } from '../components/MagneticButton';
import { OrderRequestModal } from '../components/OrderRequestModal';
import { useArtworkAcquisitionFlow } from '../hooks/useArtworkAcquisitionFlow';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import {
  useActiveCategories,
  useHomepageArtworks,
  usePublishedArtworks,
  useStudioCopy,
} from '../hooks/useStudioQueries';

function getFeaturedRank(artwork: ArtworkWithDetails): number {
  const rank =
    artwork.featured_order && artwork.featured_order > 0
      ? artwork.featured_order
      : artwork.homepage_order;
  return rank > 0 ? rank : Number.MAX_SAFE_INTEGER;
}

function sortByFeaturedPriority(a: ArtworkWithDetails, b: ArtworkWithDetails): number {
  const rankDiff = getFeaturedRank(a) - getFeaturedRank(b);
  if (rankDiff !== 0) return rankDiff;
  return (a.gallery_order ?? 9999) - (b.gallery_order ?? 9999);
}

export const HomePage: React.FC = () => {
  const { data: studioCopy } = useStudioCopy();
  const { data: categories = [] } = useActiveCategories();
  const {
    data: homepageArtworks = [],
    isLoading: homepageLoading,
    isError: homepageError,
  } = useHomepageArtworks();
  const { data: publishedArtworks = [], isLoading: galleryLoading } = usePublishedArtworks({
    sort: 'curated',
  });

  const { isMobile } = useResponsiveExhibition();
  const [showAllMobileWorks, setShowAllMobileWorks] = useState(false);

  const flow = useArtworkAcquisitionFlow();
  const currency = studioCopy?.currency ?? 'INR';

  // Prominent featured selection controlled by artist via show_on_homepage & featured_order
  const featuredArtworks = useMemo(() => {
    const primary = [...homepageArtworks].sort(sortByFeaturedPriority);
    if (primary.length > 0) return primary;

    return [...publishedArtworks].sort(sortByFeaturedPriority).slice(0, 6);
  }, [homepageArtworks, publishedArtworks]);

  const featuredIdSet = useMemo(
    () => new Set(featuredArtworks.map((item) => item.id)),
    [featuredArtworks],
  );

  // Remaining published artworks (all floral works, landscapes, portraits, etc. beyond featured)
  const remainingArtworks = useMemo(
    () => publishedArtworks.filter((art) => !featuredIdSet.has(art.id)),
    [publishedArtworks, featuredIdSet],
  );

  // Full viewer sequence: featured first, followed immediately by every remaining published piece
  const allOrderedArtworks = useMemo(
    () => [...featuredArtworks, ...remainingArtworks],
    [featuredArtworks, remainingArtworks],
  );

  // Pick a distinct non-featured representative thumbnail per category when available to avoid repetition
  const categoryItems = useMemo(() => {
    return categories
      .map((category) => {
        const worksInCat = publishedArtworks.filter((a) => a.category_id === category.id);
        const freshRepresentative =
          worksInCat.find((w) => !featuredIdSet.has(w.id)) ?? worksInCat[0] ?? null;
        return {
          category,
          count: worksInCat.length,
          representative: freshRepresentative,
        };
      })
      .filter((entry) => entry.count > 0 || categories.length <= 8);
  }, [categories, publishedArtworks, featuredIdSet]);

  return (
    <div>
      {/* 1. HERO EXPERIENCE — Layered Sunlit 2.5D Gallery Arch & Shuffled Carousel */}
      <HeroExperience
        studioCopy={studioCopy}
        featuredArtworks={featuredArtworks}
        totalPublishedCount={publishedArtworks.length}
        isLoading={homepageLoading && featuredArtworks.length === 0}
        isInspecting={Boolean(flow.lightboxArtwork)}
      />

      {/* 1b. DOORWAY TO THE 3D WALK-THROUGH EXHIBITION */}
      <ExhibitionInvite artworks={allOrderedArtworks} />

      {/* 2. FEATURED COLLECTION — STUDIO WORKBENCH CAROUSEL & FILTER PILLS */}
      <FeaturedArtwork
        featuredArtworks={featuredArtworks}
        publishedArtworks={publishedArtworks}
        categories={categories}
        totalPublishedCount={publishedArtworks.length}
        currency={currency}
        isLoading={homepageLoading || galleryLoading}
        isError={homepageError}
        onSelectArtwork={flow.openLightbox}
      />

      {/* 3. BROWSE BY SUBJECT — DYNAMIC 2.5D GLASS CATEGORY STRIP */}
      <GalleryCategoryFilter mode="showcase" items={categoryItems} />

      {/* 4. FROM THE COMPLETE COLLECTION — ALL REMAINING PUBLISHED WORKS (FLORALS, ANIMALS, MANDALAS, LANDSCAPES) */}
      {remainingArtworks.length > 0 && (
        <section className="py-10 sm:py-16 lg:py-20 bg-[#EFE1D0]/30 border-t border-[#704638]/10 overflow-hidden">
          <div className="studio-container space-y-7 sm:space-y-12">
            <AnimatedSection
              mode="headline-reveal"
              className="flex flex-col md:flex-row md:items-end justify-between gap-4"
            >
              <div className="max-w-2xl space-y-2.5">
                <div className="flex items-center gap-3">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#9A4F38] font-medium">
                    The Complete Collection
                  </p>
                  <span className="h-px w-8 bg-[#A85F48]/45" aria-hidden="true" />
                </div>
                <h2 className="font-serif text-[clamp(1.75rem,7vw,2.35rem)] sm:text-4xl lg:text-5xl font-semibold text-[#2B1C14]">
                  More Works from the Studio
                </h2>
                <p className="text-sm sm:text-base text-[#4C3227] leading-relaxed">
                  Every published flower drawing, portrait, animal study, mandala, landscape, and
                  illustration — displayed alongside the featured collection.
                </p>
              </div>

              <div className="shrink-0">
                <MagneticButton to="/gallery" variant="glass">
                  Filter Complete Gallery ({publishedArtworks.length}){' '}
                  <ArrowRight className="h-3.5 w-3.5" />
                </MagneticButton>
              </div>
            </AnimatedSection>

            <AnimatedSection
              mode="stagger-children"
              triggerKey={`${remainingArtworks.length}-${showAllMobileWorks}`}
              className="grid grid-cols-1 min-[370px]:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-8 lg:gap-10 items-stretch [&>*:last-child:nth-child(odd)]:min-[370px]:max-lg:col-span-2 [&>*:last-child:nth-child(odd)]:min-[370px]:max-lg:w-[calc(50%-0.45rem)] [&>*:last-child:nth-child(odd)]:min-[370px]:max-lg:mx-auto"
            >
              {(isMobile && !showAllMobileWorks
                ? remainingArtworks.slice(0, 6)
                : remainingArtworks
              ).map((artwork) => (
                <ExhibitionArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  currency={currency}
                  onSelect={flow.openLightbox}
                  sizeVariant="standard"
                  compactMobile
                />
              ))}
            </AnimatedSection>

            {isMobile && remainingArtworks.length > 6 && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllMobileWorks((prev) => !prev)}
                  className="studio-glass inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full text-xs uppercase tracking-[0.14em] text-[#3A281F] hover:border-[#A85F48] transition-colors"
                >
                  {showAllMobileWorks
                    ? 'Show Fewer Works'
                    : `Show All ${remainingArtworks.length} Studio Works`}
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. ABOUT THE ARTIST */}
      <BotanicalExhibitionBand>
        {(parallaxStyle) => (
          <div className="studio-container">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-center">
              <motion.div style={parallaxStyle as { y: number }} className="lg:col-span-5">
                <div className="border-[5px] sm:border-[6px] border-[#704638] bg-[#F7F1E8] p-2 sm:p-3 shadow-[0_22px_42px_-14px_rgba(58,40,31,0.26)] rounded-[3px]">
                  <img
                    src="/brand/floral-mood-reference.webp"
                    alt="Studio worktable with paints, brushes, and handmade drawing at Atelier Noire"
                    loading="lazy"
                    className="w-full h-auto object-contain block"
                  />
                </div>
                <p className="mt-2.5 text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                  Inside the Studio
                </p>
              </motion.div>

              <AnimatedSection mode="headline-reveal" className="lg:col-span-7 space-y-4 sm:space-y-5">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#A85F48]">
                  About the Artist
                </p>
                <h2 className="font-serif text-[clamp(1.75rem,7vw,2.35rem)] sm:text-4xl lg:text-5xl font-medium text-[#3A281F] leading-tight">
                  {studioCopy?.about_heading ?? 'A creative mind behind every creation.'}
                </h2>
                <p className="text-sm sm:text-base text-[#3A281F]/90 leading-relaxed whitespace-pre-line">
                  {studioCopy?.about_body}
                </p>
                <div className="pt-2">
                  <MagneticButton to="/about" variant="glass">
                    Get to Know Me <ArrowRight className="h-3.5 w-3.5" />
                  </MagneticButton>
                </div>
              </AnimatedSection>
            </div>
          </div>
        )}
      </BotanicalExhibitionBand>

      {/* 6. CUSTOM ARTWORK INVITATION */}
      <CommissionCTA
        heading={studioCopy?.commission_heading}
        body={studioCopy?.commission_body}
      />

      {/* 7. FINAL SECTION — FOUND SOMETHING YOU LOVE? */}
      <section className="py-10 sm:py-20 lg:py-24 bg-[#EFE1D0]/32 border-t border-[#704638]/12">
        <div className="studio-container">
          <AnimatedSection
            mode="gentle-rise"
            className="max-w-2xl mx-auto text-center space-y-3.5 sm:space-y-5 studio-glass px-5 py-8 sm:px-12 sm:py-16 rounded-2xl"
          >
            <BotanicalDivider className="pb-1" />
            <h2 className="font-serif text-[clamp(1.75rem,7vw,2.35rem)] sm:text-4xl lg:text-5xl font-semibold text-[#2B1C14]">
              {studioCopy?.contact_heading ?? 'Found something you love?'}
            </h2>
            <p className="text-sm sm:text-base text-[#704638] leading-relaxed">
              {studioCopy?.contact_subheading ??
                'Every artwork has a story. Maybe one of them is meant to be yours.'}
            </p>
            <div className="pt-2">
              <MagneticButton to="/contact" variant="primary">
                Get in Touch <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* Interactive Exhibition Viewer spanning ALL 25 artworks (Featured + Remaining) */}
      <ArtworkViewer
        artwork={flow.lightboxArtwork}
        artworks={allOrderedArtworks}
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
