import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatArtworkPrice,
  type ArtworkWithDetails,
  type SupportedCurrency,
} from '@atelier/shared-types';
import { AvailabilityBadge, StudioButton } from '@atelier/shared-ui';
import { ExhibitionFrame } from '../components/ExhibitionFrame';
import { getArtworkImageSrc } from '../lib/supabase';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

interface FloatingGalleryDeckProps {
  artworks: ArtworkWithDetails[];
  currency: SupportedCurrency;
  onSelectArtwork: (artwork: ArtworkWithDetails) => void;
}

export const FloatingGalleryDeck: React.FC<FloatingGalleryDeckProps> = ({
  artworks,
  currency,
  onSelectArtwork,
}) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = artworks.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [count, isPaused, prefersReducedMotion]);

  if (count === 0) return null;

  const activeArtwork = artworks[safeIndex]!;
  const prevIndex = (safeIndex - 1 + count) % count;
  const nextIndex = (safeIndex + 1) % count;

  const getRelativeSlot = (idx: number): 'center' | 'prev' | 'next' | 'hidden' => {
    if (idx === safeIndex) return 'center';
    if (count === 2) return idx === nextIndex ? 'next' : 'hidden';
    if (idx === prevIndex) return 'prev';
    if (idx === nextIndex) return 'next';
    return 'hidden';
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    if (startX !== null && endX !== null) {
      const delta = endX - startX;
      if (Math.abs(delta) > 42) {
        if (delta < 0) goNext();
        else goPrev();
      }
    }
    window.setTimeout(() => setIsPaused(false), 4500);
  };

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
        }
      }}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Curated exhibition showcase"
    >
      {/* Mobile presentation: Dominant centered artwork + subtle preview of next */}
      {isMobile ? (
        <div
          className="relative overflow-hidden py-4"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="flex items-center justify-center gap-3">
            <motion.div
              key={activeArtwork.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="w-[82%] shrink-0"
            >
              <button
                type="button"
                onClick={() => onSelectArtwork(activeArtwork)}
                className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
              >
                <ExhibitionFrame
                  src={getArtworkImageSrc(
                    activeArtwork.preview_image_path || activeArtwork.original_image_path,
                  )}
                  alt={activeArtwork.alt_text || activeArtwork.title}
                  frameStyle={activeArtwork.frame_style}
                  imageWidth={activeArtwork.image_width}
                  imageHeight={activeArtwork.image_height}
                  loading="eager"
                  maxHeightPx={380}
                  hovered
                />
              </button>
            </motion.div>

            {count > 1 && (
              <button
                type="button"
                onClick={goNext}
                aria-label={`Preview next work: ${artworks[nextIndex]!.title}`}
                className="w-[26%] shrink-0 opacity-60 scale-90 transition-opacity hover:opacity-85 focus:outline-none"
              >
                <ExhibitionFrame
                  src={getArtworkImageSrc(
                    artworks[nextIndex]!.preview_image_path ||
                      artworks[nextIndex]!.original_image_path,
                  )}
                  alt={artworks[nextIndex]!.alt_text || artworks[nextIndex]!.title}
                  frameStyle={artworks[nextIndex]!.frame_style}
                  imageWidth={artworks[nextIndex]!.image_width}
                  imageHeight={artworks[nextIndex]!.image_height}
                  loading="eager"
                  maxHeightPx={250}
                />
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Desktop & Tablet spatial 3D perspective stage */
        <div
          className="perspective-gallery relative mx-auto h-[460px] lg:h-[540px] flex items-center justify-center overflow-visible"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {artworks.map((item, idx) => {
            const slot = getRelativeSlot(idx);
            if (slot === 'hidden') return null;

            const isCenter = slot === 'center';
            const isPrev = slot === 'prev';
            const rotateY = prefersReducedMotion ? 0 : isCenter ? 0 : isPrev ? 3.8 : -3.8;
            const translateX = isCenter ? '0%' : isPrev ? '-58%' : '58%';
            const translateZ = prefersReducedMotion ? 0 : isCenter ? 0 : -110;
            const scale = isCenter ? 1 : 0.78;
            const opacity = isCenter ? 1 : 0.68;
            const zIndex = isCenter ? 30 : 15;

            return (
              <motion.div
                key={item.id}
                initial={false}
                animate={{
                  x: translateX,
                  z: translateZ,
                  rotateY,
                  scale,
                  opacity,
                }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.85,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ zIndex, transformStyle: 'preserve-3d' }}
                className="absolute w-[290px] sm:w-[320px] lg:w-[360px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isCenter) onSelectArtwork(item);
                    else setActiveIndex(idx);
                  }}
                  aria-label={
                    isCenter
                      ? `Open ${item.title}`
                      : `Bring ${item.title} to center`
                  }
                  className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] rounded-[2px]"
                >
                  <ExhibitionFrame
                    src={getArtworkImageSrc(item.preview_image_path || item.original_image_path)}
                    alt={item.alt_text || item.title}
                    frameStyle={item.frame_style}
                    imageWidth={item.image_width}
                    imageHeight={item.image_height}
                    hovered={isCenter}
                    loading="eager"
                    maxHeightPx={390}
                  />
                </button>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Coordinated Artwork Details & Exhibition Controls */}
      <div className="mt-6 sm:mt-8 flex flex-col items-center text-center">
        <motion.div
          key={activeArtwork.id}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.55 }}
          className="max-w-xl space-y-2"
        >
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            {activeArtwork.category && (
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#A85F48]">
                {activeArtwork.category.name}
              </span>
            )}
            <AvailabilityBadge availability={activeArtwork.availability} />
          </div>
          <h3 className="font-serif text-2xl sm:text-3xl text-[#3A281F] font-medium">
            {activeArtwork.title}
          </h3>
          <p className="text-sm text-[#704638]">
            {[
              activeArtwork.medium,
              activeArtwork.dimensions,
              formatArtworkPrice(
                activeArtwork.price,
                activeArtwork.price_on_request,
                currency,
              ),
            ]
              .filter(Boolean)
              .join('  ·  ')}
          </p>
          <div className="pt-2">
            <StudioButton
              variant="secondary"
              size="sm"
              onClick={() => onSelectArtwork(activeArtwork)}
            >
              View Artwork
            </StudioButton>
          </div>
        </motion.div>

        {count > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                setIsPaused(true);
                goPrev();
              }}
              aria-label="Previous artwork"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#704638]/30 bg-[#F7F1E8] text-[#3A281F] hover:bg-[#E9DCCE] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2" role="tablist" aria-label="Select featured work">
              {artworks.map((work, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={work.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show ${work.title}`}
                    onClick={() => {
                      setIsPaused(true);
                      setActiveIndex(idx);
                    }}
                    className={`h-2 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] ${
                      active ? 'w-7 bg-[#A85F48]' : 'w-2 bg-[#704638]/30 hover:bg-[#704638]/55'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsPaused(true);
                goNext();
              }}
              aria-label="Next artwork"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#704638]/30 bg-[#F7F1E8] text-[#3A281F] hover:bg-[#E9DCCE] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {count > 1 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto">
            {artworks.map((work, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={`plaque-${work.id}`}
                  type="button"
                  onClick={() => {
                    setIsPaused(true);
                    setActiveIndex(idx);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] tracking-[0.06em] transition-colors border ${
                    active
                      ? 'bg-[#3A281F] text-[#F7F1E8] border-[#3A281F]'
                      : 'studio-glass text-[#54362B] hover:border-[#A85F48]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')} · {work.title}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
