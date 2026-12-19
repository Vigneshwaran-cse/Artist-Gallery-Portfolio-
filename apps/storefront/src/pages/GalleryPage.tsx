import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { ArtworkAvailability, ArtworkType } from '@atelier/shared-types';
import {
  BotanicalDivider,
  EditorialEmptyState,
  StudioSpinner,
} from '@atelier/shared-ui';
import type { ArtworkSortOption } from '@atelier/supabase-client';
import { AnimatedSection } from '../components/AnimatedSection';
import { ArtworkGallery } from '../components/ArtworkGallery';
import { ArtworkViewer } from '../components/ArtworkViewer';
import { AuthGateDialog } from '../components/AuthGateDialog';
import { GalleryCategoryFilter } from '../components/GalleryCategoryFilter';
import { OrderRequestModal } from '../components/OrderRequestModal';
import { useArtworkAcquisitionFlow } from '../hooks/useArtworkAcquisitionFlow';
import {
  useActiveCategories,
  usePublishedArtworks,
  useStudioCopy,
} from '../hooks/useStudioQueries';

export const GalleryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categorySlugParam = searchParams.get('category') || '';
  const focusParam = searchParams.get('focus') || '';
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [artworkType, setArtworkType] = useState<ArtworkType | 'all'>('all');
  const [availability, setAvailability] = useState<ArtworkAvailability | 'all'>('all');
  const [sort, setSort] = useState<ArtworkSortOption>('curated');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const { data: studioCopy } = useStudioCopy();
  const { data: categories = [] } = useActiveCategories();

  useEffect(() => {
    if (focusParam === 'search') {
      window.setTimeout(() => searchInputRef.current?.focus(), 120);
    }
  }, [focusParam]);

  useEffect(() => {
    if (!categorySlugParam) {
      setSelectedCategoryId('');
      return;
    }
    const matched = categories.find((c) => c.slug === categorySlugParam);
    if (matched) {
      setSelectedCategoryId(matched.id);
    }
  }, [categorySlugParam, categories]);

  const handleSelectCategory = (categoryId: string, slug: string) => {
    const nextId = selectedCategoryId === categoryId ? '' : categoryId;
    setSelectedCategoryId(nextId);
    const nextParams = new URLSearchParams(searchParams);
    if (nextId && slug) nextParams.set('category', slug);
    else nextParams.delete('category');
    setSearchParams(nextParams, { replace: true });
  };

  const filters = useMemo(
    () => ({
      categoryId: selectedCategoryId || null,
      search: searchQuery,
      artworkType,
      availability,
      sort,
    }),
    [selectedCategoryId, searchQuery, artworkType, availability, sort],
  );

  const {
    data: artworks = [],
    isLoading,
    isError,
  } = usePublishedArtworks(filters);

  const flow = useArtworkAcquisitionFlow();
  const currency = studioCopy?.currency ?? 'INR';

  const hasActiveFilters =
    Boolean(selectedCategoryId) ||
    Boolean(searchQuery.trim()) ||
    artworkType !== 'all' ||
    availability !== 'all' ||
    sort !== 'curated';

  const resetFilters = () => {
    setSelectedCategoryId('');
    setSearchQuery('');
    setArtworkType('all');
    setAvailability('all');
    setSort('curated');
    if (searchParams.has('category') || searchParams.has('focus')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('category');
      nextParams.delete('focus');
      setSearchParams(nextParams, { replace: true });
    }
  };

  return (
    <div className="bg-[#EFE1D0]/35 py-7 sm:py-16 min-h-[75vh]">
      <div className="studio-container">
        {/* Editorial Exhibition Header */}
        <AnimatedSection mode="headline-reveal" className="max-w-3xl space-y-2.5 sm:space-y-3 mb-5 sm:mb-12">
          <div className="flex items-center gap-3">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">
              Handmade Art
            </p>
            <span className="h-px w-8 bg-[#A85F48]/45" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-[clamp(1.9rem,7vw,2.5rem)] sm:text-5xl font-medium text-[#3A281F]">
            Explore the Gallery
          </h1>
          <p className="text-[13.5px] sm:text-base text-[#704638] leading-relaxed">
            Discover pencil portraits, favourite characters, animal drawings, flowers, and peaceful
            moments drawn by hand. Select any framed piece to take a closer look or enquire to make
            it yours.
          </p>
        </AnimatedSection>

        {/* Glass Pill Category Filter & Search Controls */}
        <div className="mb-6 sm:mb-10">
          <GalleryCategoryFilter
            mode="toolbar"
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={handleSelectCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            artworkType={artworkType}
            onArtworkTypeChange={setArtworkType}
            availability={availability}
            onAvailabilityChange={setAvailability}
            sort={sort}
            onSortChange={setSort}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
            showFiltersMobile={showFiltersMobile}
            onToggleMobileFilters={() => setShowFiltersMobile((prev) => !prev)}
            searchInputRef={searchInputRef}
          />
        </div>

        {/* Asymmetric 2.5D Exhibition Grid */}
        {isError ? (
          <EditorialEmptyState
            title="Unable to Load Gallery"
            description="There was a problem reaching the studio catalog. Please try refreshing the page."
          />
        ) : isLoading ? (
          <StudioSpinner label="Curating exhibition" />
        ) : artworks.length === 0 ? (
          <EditorialEmptyState
            title={hasActiveFilters ? 'No Matching Works Found' : 'Collection Being Prepared'}
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your search terms or filters to view more works.'
                : 'New original works will appear here once published from the studio.'
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] text-xs uppercase tracking-[0.12em] rounded-full"
                >
                  Reset Filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <ArtworkGallery
            artworks={artworks}
            currency={currency}
            onSelectArtwork={flow.openLightbox}
          />
        )}

        <BotanicalDivider className="mt-16" />
      </div>

      {/* Interactive Viewer supporting Previous/Next across filtered works */}
      <ArtworkViewer
        artwork={flow.lightboxArtwork}
        artworks={artworks}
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
