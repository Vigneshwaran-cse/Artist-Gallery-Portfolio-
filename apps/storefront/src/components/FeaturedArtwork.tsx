import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { ArtworkWithDetails, SupportedCurrency } from '@atelier/shared-types';
import { EditorialEmptyState, StudioSpinner } from '@atelier/shared-ui';
import { FloatingGalleryDeck } from '../animations';
import { AnimatedSection } from './AnimatedSection';
import { MagneticButton } from './MagneticButton';

interface FeaturedArtworkProps {
  featuredArtworks: ArtworkWithDetails[];
  totalPublishedCount: number;
  currency: SupportedCurrency;
  isLoading: boolean;
  isError: boolean;
  onSelectArtwork: (artwork: ArtworkWithDetails) => void;
}

/**
 * Curated Featured Collection stage highlighting prioritized artworks in an
 * interactive 2.5D carousel without repeating Hero cards statically right below it.
 */
export const FeaturedArtwork: React.FC<FeaturedArtworkProps> = ({
  featuredArtworks,
  totalPublishedCount,
  currency,
  isLoading,
  isError,
  onSelectArtwork,
}) => {
  return (
    <section
      id="featured-collection"
      className="py-12 sm:py-20 bg-[#EFE1D0]/35 overflow-hidden"
    >
      <div className="studio-container">
        <AnimatedSection
          mode="headline-reveal"
          className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 space-y-3"
        >
          <div className="flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-[#A85F48]/45" aria-hidden="true" />
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">
              Featured Collection
            </p>
            <span className="h-px w-8 bg-[#A85F48]/45" aria-hidden="true" />
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#3A281F]">
            A Little World of Art
          </h2>
          <p className="text-sm sm:text-base text-[#54362B] leading-relaxed">
            Every artwork tells a different story. Step closer to the featured works before
            exploring the complete collection below.
          </p>
        </AnimatedSection>

        {isError && featuredArtworks.length === 0 ? (
          <EditorialEmptyState
            title="Collection Temporarily Unavailable"
            description="We could not load the featured artworks right now. Please refresh or return shortly."
          />
        ) : isLoading && featuredArtworks.length === 0 ? (
          <StudioSpinner label="Arranging featured works" />
        ) : featuredArtworks.length === 0 ? (
          <EditorialEmptyState
            title="Gallery Opening Soon"
            description="Handmade drawings and portraits are being prepared for public display."
          />
        ) : (
          <div className="space-y-12">
            <FloatingGalleryDeck
              artworks={featuredArtworks}
              currency={currency}
              onSelectArtwork={onSelectArtwork}
            />

            <div className="text-center pt-2">
              <MagneticButton to="/gallery" variant="outline">
                Explore All {totalPublishedCount > 0 ? `${totalPublishedCount} ` : ''}Artworks{' '}
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
