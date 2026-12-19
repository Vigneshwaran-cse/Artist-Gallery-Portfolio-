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
import { getArtworkImageSrc, getArtworkThumbnailSrc } from '../lib/supabase';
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
  const { isMobile, isWideDesktop, prefersReducedMotion } = useResponsiveExhibition();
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
      {/* Mobile presentation: Dominant centered artwork with smaller flanking background pieces behind it */}
      {isMobile ? (
        <div
          className="relative py-2"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="perspective-gallery relative mx-auto h-[296px] flex items-center justify-center overflow-visible">
            {artworks.map((item, idx) => {
              const slot = getRelativeSlot(idx);
              if (slot === 'hidden') return null;

              const isCenter = slot === 'center';
              const isPrev = slot === 'prev';
              const xOffset = isCenter ? 0 : isPrev ? -80 : 80;
              const yOffset = isCenter ? 0 : 14;
              const rotate = prefersReducedMotion ? 0 : isCenter ? 0 : isPrev ? -5.5 : 5.5;
              const scale = isCenter ? 1 : 0.74;
              const zIndex = isCenter ? 30 : isPrev ? 14 : 16;

              return (
                <motion.div
                  key={item.id}
                  data-slot={slot}
                  initial={false}
                  animate={{
                    x: xOffset,
                    y: yOffset,
                    rotate,
                    scale,
                    opacity: isCenter ? 1 : 0.94,
                  }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.65,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ zIndex }}
                  className="perspective-card absolute w-[206px]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isCenter) {
                        onSelectArtwork(item);
                      } else {
                        setIsPaused(true);
                        setActiveIndex(idx);
                      }
                    }}
                    aria-label={
                      isCenter ? `Open ${item.title}` : `Bring ${item.title} to center`
                    }
                    className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] rounded-[2px]"
                  >
                    <ExhibitionFrame
                      src={getArtworkThumbnailSrc(item.preview_image_path || item.original_image_path)}
                      fallbackSrc={getArtworkImageSrc(item.preview_image_path || item.original_image_path)}
                      alt={item.alt_text || item.title}
                      frameStyle={item.frame_style}
                      imageWidth={item.image_width}
                      imageHeight={item.image_height}
                      hovered={isCenter}
                      loading="eager"
                      maxHeightPx={isCenter ? 255 : 215}
                    />
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Desktop & Tablet spatial 2.5D perspective stage (uses X/Y/scale/rotateY + zIndex without negative translateZ so background cards remain 100% clickable) */
        <div className="perspective-gallery relative mx-auto h-[435px] lg:h-[465px] xl:h-[525px] flex items-center justify-center overflow-visible">
          {artworks.map((item, idx) => {
            const slot = getRelativeSlot(idx);
            if (slot === 'hidden') return null;

            const isCenter = slot === 'center';
            const isPrev = slot === 'prev';
            const rotateY = prefersReducedMotion ? 0 : isCenter ? 0 : isPrev ? 4.5 : -4.5;
            const sidePct = isWideDesktop ? '56%' : '48%';
            const translateX = isCenter ? '0%' : isPrev ? `-${sidePct}` : sidePct;
            const translateY = isCenter ? 0 : 12;
            const scale = isCenter ? 1 : 0.72;
            const opacity = isCenter ? 1 : 0.94;
            const zIndex = isCenter ? 30 : 15;

            return (
              <motion.div
                key={item.id}
                data-slot={slot}
                initial={false}
                animate={{
                  x: translateX,
                  y: translateY,
                  rotateY,
                  scale,
                  opacity,
                }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.85,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ zIndex }}
                className="perspective-card absolute w-[290px] sm:w-[330px] lg:w-[345px] xl:w-[430px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isCenter) {
                      onSelectArtwork(item);
                    } else {
                      setIsPaused(true);
                      setActiveIndex(idx);
                    }
                  }}
                  aria-label={
                    isCenter
                      ? `Open ${item.title}`
                      : `Bring ${item.title} to center`
                  }
                  className="group block w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] rounded-[2px]"
                >
                  <ExhibitionFrame
                    src={getArtworkThumbnailSrc(item.preview_image_path || item.original_image_path)}
                    fallbackSrc={getArtworkImageSrc(item.preview_image_path || item.original_image_path)}
                    alt={item.alt_text || item.title}
                    frameStyle={item.frame_style}
                    imageWidth={item.image_width}
                    imageHeight={item.image_height}
                    hovered={isCenter}
                    loading="eager"
                    maxHeightPx={
                      isWideDesktop
                        ? isCenter
                          ? 450
                          : 365
                        : isCenter
                          ? 390
                          : 320
                    }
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
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {activeArtwork.category && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-[0.14em] bg-[#F8EFDF]/90 border border-[#79563E]/20 text-[#79563E]">
                {activeArtwork.category.name}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-[0.14em] bg-[#F8EFDF]/90 border border-[#79563E]/20 text-[#79563E]">
              {activeArtwork.artwork_type === 'digital' ? 'Digital Edition' : 'Original Art'}
            </span>
            <AvailabilityBadge availability={activeArtwork.availability} />
          </div>
          <h3 className="font-serif text-2xl sm:text-3xl text-[#382419] font-semibold">
            {activeArtwork.title}
          </h3>
          <p className="text-sm text-[#79563E]">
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
              className="!rounded-full !border-[#79563E]/40 !bg-[#F8EFDF]/90 hover:!bg-[#382419] hover:!text-[#F8EFDF]"
              onClick={() => onSelectArtwork(activeArtwork)}
            >
              View Artwork
            </StudioButton>
          </div>
        </motion.div>

        {count > 1 && (
          <div className="mt-5 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                setIsPaused(true);
                goPrev();
              }}
              aria-label="Previous artwork"
              className="studio-glass inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#79563E]/30 text-[#382419] hover:bg-[#382419] hover:text-[#F8EFDF] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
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
                      active ? 'w-7 bg-[#A85F48]' : 'w-2 bg-[#79563E]/30 hover:bg-[#79563E]/55'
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
              className="studio-glass inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#79563E]/30 text-[#382419] hover:bg-[#382419] hover:text-[#F8EFDF] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {count > 1 && (
          <div className="mt-4 sm:mt-5 w-full flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap sm:justify-center items-center gap-2 max-w-3xl mx-auto pl-1 pr-6 sm:px-1 [mask-image:linear-gradient(to_right,black_88%,transparent_100%)] sm:[mask-image:none]">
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
                  className={`shrink-0 px-3 py-1.5 sm:py-1 rounded-full text-[11px] tracking-[0.06em] transition-colors border ${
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
