import React, { useEffect, useState } from 'react';
import type { ArtworkWithDetails, SupportedCurrency } from '@atelier/shared-types';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { AnimatedSection } from './AnimatedSection';
import { ExhibitionArtworkCard } from './ExhibitionArtworkCard';

interface ArtworkGalleryProps {
  artworks: ArtworkWithDetails[];
  currency: SupportedCurrency;
  onSelectArtwork: (artwork: ArtworkWithDetails) => void;
}

/**
 * Art-directed exhibition layout:
 * - Mobile / Tablet (`<1024px`): Unified responsive grid (2-column across 375px–1023px,
 *   1-column below 370px) with zero orphan block gaps and 1:1 DOM parity.
 * - Desktop (`>=1024px`): Repeating asymmetric architectural wings & 3-across rows.
 */
export const ArtworkGallery: React.FC<ArtworkGalleryProps> = ({
  artworks,
  currency,
  onSelectArtwork,
}) => {
  const { isCompactStage } = useResponsiveExhibition();
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(100);
        return;
      }
      setScrollProgress(
        Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100))),
      );
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    return () => window.removeEventListener('scroll', updateProgress);
  }, [artworks.length]);

  // Split desktop gallery deterministically into 3-work architectural blocks so every row aligns cleanly
  const blocks: ArtworkWithDetails[][] = [];
  for (let i = 0; i < artworks.length; i += 3) {
    blocks.push(artworks.slice(i, i + 3));
  }

  return (
    <div className="space-y-8 sm:space-y-12">
      {/* Gallery Progress Header */}
      <div className="flex items-center justify-between gap-4 text-[11px] uppercase tracking-[0.14em] text-[#54362B]">
        <span>
          Showing {artworks.length} {artworks.length === 1 ? 'Work' : 'Works'}
        </span>
        <div className="flex items-center gap-3 min-w-[140px] sm:min-w-[210px]">
          <span className="hidden sm:inline">Exhibition Progress</span>
          <div className="h-1 flex-1 bg-[#E9DCCE] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#A85F48] transition-all duration-150"
              style={{ width: `${Math.max(8, scrollProgress)}%` }}
            />
          </div>
        </div>
      </div>

      {isCompactStage ? (
        <AnimatedSection
          key={`compact-gallery-${artworks.length}`}
          triggerKey={artworks.map((a) => a.id).join(',')}
          mode="stagger-children"
          className="grid grid-cols-1 min-[370px]:grid-cols-2 gap-3.5 sm:gap-6 items-stretch [&>*:last-child:nth-child(odd)]:min-[370px]:col-span-2 [&>*:last-child:nth-child(odd)]:min-[370px]:w-[calc(50%-0.45rem)] [&>*:last-child:nth-child(odd)]:min-[370px]:mx-auto"
        >
          {artworks.map((artwork, i) => (
            <ExhibitionArtworkCard
              key={artwork.id}
              artwork={artwork}
              currency={currency}
              onSelect={onSelectArtwork}
              sizeVariant="standard"
              compactMobile
              loading={i < 2 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'auto'}
            />
          ))}
        </AnimatedSection>
      ) : (
        /* Desktop Asymmetric Exhibition Wing Composition */
        <div className="space-y-14 sm:space-y-16">
        {blocks.map((block, blockIdx) => {
          const blockTriggerKey = block.map((b) => b.id).join(',');

          // 1 or 2 trailing/filtered items render in a clean balanced symmetric row
          if (block.length < 3) {
            return (
              <AnimatedSection
                key={`block-tail-${blockIdx}`}
                triggerKey={blockTriggerKey}
                mode="stagger-children"
                className={`grid grid-cols-1 ${
                  block.length === 2 ? 'sm:grid-cols-2 max-w-4xl mx-auto' : 'max-w-lg mx-auto'
                } gap-8 lg:gap-10 items-start`}
              >
                {block.map((artwork, i) => (
                  <ExhibitionArtworkCard
                    key={artwork.id}
                    artwork={artwork}
                    currency={currency}
                    onSelect={onSelectArtwork}
                    sizeVariant={block.length === 1 ? 'featured' : 'medium'}
                    loading={blockIdx === 0 && i < 2 ? 'eager' : 'lazy'}
                    fetchPriority={blockIdx === 0 && i === 0 ? 'high' : 'auto'}
                    showDescription={block.length === 1}
                  />
                ))}
              </AnimatedSection>
            );
          }

          // Block 0: Large Featured Left (7 cols) + Vertical Pair Right (5 cols)
          if (blockIdx === 0) {
            const [lead, second, third] = block as [
              ArtworkWithDetails,
              ArtworkWithDetails,
              ArtworkWithDetails,
            ];
            return (
              <AnimatedSection
                key={`block-hero-${blockIdx}`}
                triggerKey={blockTriggerKey}
                mode="stagger-children"
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
              >
                <div className="lg:col-span-7">
                  <ExhibitionArtworkCard
                    artwork={lead}
                    currency={currency}
                    onSelect={onSelectArtwork}
                    sizeVariant="featured"
                    loading="eager"
                    fetchPriority="high"
                    showDescription
                  />
                </div>
                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-8 lg:gap-10 items-start">
                  <ExhibitionArtworkCard
                    artwork={second}
                    currency={currency}
                    onSelect={onSelectArtwork}
                    sizeVariant="medium"
                    loading="eager"
                    fetchPriority="auto"
                    showDescription
                  />
                  <ExhibitionArtworkCard
                    artwork={third}
                    currency={currency}
                    onSelect={onSelectArtwork}
                    sizeVariant="medium"
                    loading="eager"
                    fetchPriority="auto"
                    showDescription
                  />
                </div>
              </AnimatedSection>
            );
          }

          // Alternating Even Asymmetric Reversed Wing (Vertical Pair Left + Featured Right)
          if (blockIdx % 2 === 0) {
            const [first, second, feature] = block as [
              ArtworkWithDetails,
              ArtworkWithDetails,
              ArtworkWithDetails,
            ];
            return (
              <AnimatedSection
                key={`block-mirror-${blockIdx}`}
                triggerKey={blockTriggerKey}
                mode="stagger-children"
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pt-4 border-t border-[#704638]/10"
              >
                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-8 lg:gap-10 items-start order-2 lg:order-1">
                  <ExhibitionArtworkCard
                    artwork={first}
                    currency={currency}
                    onSelect={onSelectArtwork}
                    sizeVariant="medium"
                  />
                  <ExhibitionArtworkCard
                    artwork={second}
                    currency={currency}
                    onSelect={onSelectArtwork}
                    sizeVariant="medium"
                  />
                </div>
                <div className="lg:col-span-7 order-1 lg:order-2">
                  <ExhibitionArtworkCard
                    artwork={feature}
                    currency={currency}
                    onSelect={onSelectArtwork}
                    sizeVariant="featured"
                    showDescription
                  />
                </div>
              </AnimatedSection>
            );
          }

          // Odd Blocks: Balanced 3-Across Horizontal Gallery Trio
          return (
            <AnimatedSection
              key={`block-trio-${blockIdx}`}
              triggerKey={blockTriggerKey}
              mode="stagger-children"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10 items-start pt-4 border-t border-[#704638]/10"
            >
              {block.map((artwork) => (
                <ExhibitionArtworkCard
                  key={artwork.id}
                  artwork={artwork}
                  currency={currency}
                  onSelect={onSelectArtwork}
                  sizeVariant="standard"
                />
              ))}
            </AnimatedSection>
          );
        })}
        </div>
      )}
    </div>
  );
};
