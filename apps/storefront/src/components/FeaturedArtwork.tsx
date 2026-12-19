import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { ArtworkWithDetails, Category, SupportedCurrency } from '@atelier/shared-types';
import { EditorialEmptyState, StudioSpinner } from '@atelier/shared-ui';
import { FloatingGalleryDeck } from '../animations';
import { AnimatedSection } from './AnimatedSection';
import { DecorativeCanvas } from './decor/DecorativeCanvas';
import { MagneticButton } from './MagneticButton';
import { RosePetalLayer } from './RosePetalLayer';

interface FeaturedArtworkProps {
  featuredArtworks: ArtworkWithDetails[];
  publishedArtworks: ArtworkWithDetails[];
  categories: Category[];
  totalPublishedCount: number;
  currency: SupportedCurrency;
  isLoading: boolean;
  isError: boolean;
  onSelectArtwork: (artwork: ArtworkWithDetails) => void;
}

/**
 * Curated Featured Collection presented as an exhibition on an artist's studio desk,
 * framed by the supplied left and right transparent desk props (`01–07`, `10–13`),
 * interactive category filter pills spanning all published works, and `FloatingGalleryDeck`.
 */
export const FeaturedArtwork: React.FC<FeaturedArtworkProps> = ({
  featuredArtworks,
  publishedArtworks,
  categories,
  totalPublishedCount,
  currency,
  isLoading,
  isError,
  onSelectArtwork,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'featured' | 'all' | string>('featured');

  const deckArtworks = useMemo(() => {
    if (selectedFilter === 'featured') return featuredArtworks;
    if (selectedFilter === 'all') return publishedArtworks;
    return publishedArtworks.filter((art) => art.category_id === selectedFilter);
  }, [selectedFilter, featuredArtworks, publishedArtworks]);

  const filterCategories = useMemo(
    () =>
      categories.filter((cat) => publishedArtworks.some((art) => art.category_id === cat.id)),
    [categories, publishedArtworks],
  );

  return (
    <section
      id="featured-collection"
      className="relative pt-16 pb-20 sm:py-24 lg:py-28 overflow-x-clip"
    >
      {/* Studio Desk Left (01..07) & Right (10..13) Physical Props + Floating Petals */}
      <DecorativeCanvas band="featured" />
      <RosePetalLayer scope="featured" />

      <div className="studio-container relative z-20">
        <div className="max-w-[740px] lg:max-w-[780px] xl:max-w-[820px] mx-auto">
          <AnimatedSection
            mode="headline-reveal"
            className="text-center max-w-xl mx-auto mb-5 sm:mb-9 space-y-2 sm:space-y-3 px-2 sm:px-0"
          >
            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-8 bg-[#A85F48]/45" aria-hidden="true" />
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A85F48] font-medium">
                Explore Our Collection
              </p>
              <span className="h-px w-8 bg-[#A85F48]/45" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-[clamp(1.85rem,7.2vw,2.45rem)] sm:text-4xl lg:text-[3.1rem] font-bold text-[#382419]">
              A Little World of Art
            </h2>
            <p className="text-[13.5px] sm:text-base text-[#79563E] leading-relaxed">
              Browse a diverse range of hand-drawn artworks, where nature, life, and imagination come
              together in expressive detail.
            </p>
          </AnimatedSection>

          {isError && featuredArtworks.length === 0 ? (
            <EditorialEmptyState
              title="Collection Temporarily Unavailable"
              description="We could not load the featured artworks right now. Please refresh or return shortly."
            />
          ) : isLoading && featuredArtworks.length === 0 ? (
            <StudioSpinner label="Arranging studio exhibition" />
          ) : featuredArtworks.length === 0 && publishedArtworks.length === 0 ? (
            <EditorialEmptyState
              title="Gallery Opening Soon"
              description="Handmade drawings and portraits are being prepared for public display."
            />
          ) : (
            <div className="space-y-5 sm:space-y-8">
              <FloatingGalleryDeck
                artworks={deckArtworks}
                currency={currency}
                onSelectArtwork={onSelectArtwork}
              />

              {/* Desk Showcase Category Filter Pills — Swipeable with smooth right fade mask on mobile, wrapped on desktop */}
              <div
                className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap sm:justify-center items-center gap-2 py-1 pl-1 pr-6 sm:px-1 -mx-1 [mask-image:linear-gradient(to_right,black_88%,transparent_100%)] sm:[mask-image:none]"
                role="tablist"
                aria-label="Filter collection showcase by category"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedFilter === 'featured'}
                  onClick={() => setSelectedFilter('featured')}
                  className={`shrink-0 px-3.5 py-2 sm:py-1.5 rounded-full text-[11px] uppercase tracking-[0.1em] transition-colors border min-h-[38px] sm:min-h-0 ${
                    selectedFilter === 'featured'
                      ? 'bg-[#382419] text-[#F8EFDF] border-[#382419]'
                      : 'studio-glass text-[#79563E] hover:border-[#A85F48] hover:text-[#382419]'
                  }`}
                >
                  Featured
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedFilter === 'all'}
                  onClick={() => setSelectedFilter('all')}
                  className={`shrink-0 px-3.5 py-2 sm:py-1.5 rounded-full text-[11px] uppercase tracking-[0.1em] transition-colors border min-h-[38px] sm:min-h-0 ${
                    selectedFilter === 'all'
                      ? 'bg-[#382419] text-[#F8EFDF] border-[#382419]'
                      : 'studio-glass text-[#79563E] hover:border-[#A85F48] hover:text-[#382419]'
                  }`}
                >
                  All Artworks
                </button>
                {filterCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedFilter === cat.id}
                    onClick={() => setSelectedFilter(cat.id)}
                    className={`shrink-0 px-3.5 py-2 sm:py-1.5 rounded-full text-[11px] uppercase tracking-[0.1em] transition-colors border min-h-[38px] sm:min-h-0 ${
                      selectedFilter === cat.id
                        ? 'bg-[#382419] text-[#F8EFDF] border-[#382419]'
                        : 'studio-glass text-[#79563E] hover:border-[#A85F48] hover:text-[#382419]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="text-center pt-1">
                <MagneticButton
                  to={
                    selectedFilter !== 'featured' && selectedFilter !== 'all'
                      ? `/gallery?category=${encodeURIComponent(
                          categories.find((c) => c.id === selectedFilter)?.slug ?? '',
                        )}`
                      : '/gallery'
                  }
                  variant="glass"
                >
                  Explore All {totalPublishedCount > 0 ? `${totalPublishedCount} ` : ''}Artworks{' '}
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
