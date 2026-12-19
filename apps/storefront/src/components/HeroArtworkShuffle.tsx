import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ArtworkWithDetails } from '@atelier/shared-types';
import { BotanicalDivider } from '@atelier/shared-ui';
import { isStorefrontConfigured } from '../lib/supabase';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { HeroArtworkFrame } from './HeroArtworkFrame';

export interface HeroArtworkShuffleProps {
  featuredArtworks: ArtworkWithDetails[];
  isLoading: boolean;
  isInspecting?: boolean;
  rotationIntervalMs?: number;
}

type ShuffleSlot = 'front' | 'behind-right' | 'behind-left';

/**
 * Selects up to 3 published artworks starting strictly with primary featured priority (#1),
 * preferring varied artistic subjects across slots 2 and 3 when available.
 */
function selectHeroTrio(artworks: ArtworkWithDetails[]): ArtworkWithDetails[] {
  if (artworks.length <= 3) return artworks;

  const picked: ArtworkWithDetails[] = [artworks[0]!];
  const usedCategories = new Set<string>(
    artworks[0]?.category_id ? [artworks[0].category_id] : [],
  );

  for (let i = 1; i < artworks.length && picked.length < 3; i++) {
    const candidate = artworks[i]!;
    if (!candidate.category_id || !usedCategories.has(candidate.category_id)) {
      picked.push(candidate);
      if (candidate.category_id) usedCategories.add(candidate.category_id);
    }
  }

  for (let i = 1; i < artworks.length && picked.length < 3; i++) {
    const candidate = artworks[i]!;
    if (!picked.some((p) => p.id === candidate.id)) {
      picked.push(candidate);
    }
  }

  return picked;
}

/**
 * Overlapping three-artwork hero carousel seated inside the architectural arch.
 * - Clicking a background artwork promotes it smoothly to the front without navigating.
 * - Clicking the active front artwork opens its dedicated detail view.
 * - Single controlled rotation timer pauses cleanly on interaction, focus, or reduced motion.
 */
export const HeroArtworkShuffle: React.FC<HeroArtworkShuffleProps> = ({
  featuredArtworks,
  isLoading,
  isInspecting = false,
  rotationIntervalMs = 5200,
}) => {
  const navigate = useNavigate();
  const { isMobile, isWideDesktop, prefersReducedMotion } = useResponsiveExhibition();
  const stackRef = useRef<HTMLDivElement | null>(null);
  const swipeStartX = useRef<number | null>(null);

  const trio = useMemo(() => selectHeroTrio(featuredArtworks), [featuredArtworks]);
  const count = trio.length;

  const [frontIndex, setFrontIndex] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isGroupHovered, setIsGroupHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  const [isCooldownPaused, setIsCooldownPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [cardTilt, setCardTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 32 });

  const cooldownTimerRef = useRef<number | null>(null);
  const pointerDownRef = useRef(false);

  useEffect(() => {
    setFrontIndex(0);
  }, [count]);

  useEffect(() => {
    const handleVisibility = () => setIsTabHidden(document.hidden);
    handleVisibility();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current !== null) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const triggerResumeCooldown = useCallback(() => {
    if (cooldownTimerRef.current !== null) {
      window.clearTimeout(cooldownTimerRef.current);
    }
    setIsCooldownPaused(true);
    cooldownTimerRef.current = window.setTimeout(() => {
      setIsCooldownPaused(false);
      cooldownTimerRef.current = null;
    }, 2400);
  }, []);

  const promoteArtwork = useCallback(
    (targetIdx: number) => {
      if (count <= 1) return;
      triggerResumeCooldown();
      setFrontIndex(((targetIdx % count) + count) % count);
    },
    [count, triggerResumeCooldown],
  );

  const stepNext = useCallback(() => {
    if (count <= 1) return;
    setFrontIndex((prev) => (prev + 1) % count);
  }, [count]);

  const stepPrev = useCallback(() => {
    if (count <= 1) return;
    setFrontIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const isPaused =
    count <= 1 ||
    prefersReducedMotion ||
    isGroupHovered ||
    isFocusedWithin ||
    isInspecting ||
    isCooldownPaused ||
    isTabHidden;

  useEffect(() => {
    if (isPaused) return undefined;
    const intervalId = window.setInterval(stepNext, rotationIntervalMs);
    return () => window.clearInterval(intervalId);
  }, [isPaused, stepNext, rotationIntervalMs]);

  const getSlotForIndex = (idx: number): ShuffleSlot => {
    if (count === 1 || idx === frontIndex) return 'front';
    if (count === 2) return 'behind-right';
    const rel = (idx - frontIndex + count) % count;
    return rel === 1 ? 'behind-right' : 'behind-left';
  };

  const handleFrontMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isMobile || prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    setCardTilt({
      rotateY: Math.max(-4.5, Math.min(4.5, (xPct - 0.5) * 9)),
      rotateX: Math.max(-3.5, Math.min(3.5, (0.5 - yPct) * 7)),
      glareX: xPct * 100,
      glareY: yPct * 100,
    });
  };

  const resetTilt = () => {
    setHoveredIdx(null);
    setCardTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 32 });
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    swipeStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (swipeStartX.current === null || count <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? swipeStartX.current;
    const deltaX = endX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(deltaX) > 36) {
      triggerResumeCooldown();
      if (deltaX < 0) stepNext();
      else stepPrev();
    }
  };

  if (isLoading && featuredArtworks.length === 0) {
    return (
      <div
        aria-hidden="true"
        className="lg:col-span-7 order-2 flex flex-col items-center pt-1 lg:pt-0"
      >
        <div className="relative w-full max-w-[700px] h-[290px] sm:h-[445px] lg:h-[515px] xl:h-[550px] flex items-center justify-center">
          <div
            className="absolute w-[150px] sm:w-[228px] lg:w-[265px] xl:w-[296px] aspect-[3/4] rounded-[3px] border-[7px] sm:border-[10px] border-[#382318]/90 bg-[#F7EEDB] shadow-[0_18px_36px_-16px_rgba(32,18,12,0.35)]"
            style={{ transform: 'translateX(-110px) translateY(12px) rotate(-6.5deg)' }}
          />
          <div
            className="absolute w-[150px] sm:w-[228px] lg:w-[265px] xl:w-[296px] aspect-[3/4] rounded-[3px] border-[7px] sm:border-[10px] border-[#382318]/90 bg-[#F7EEDB] shadow-[0_18px_36px_-16px_rgba(32,18,12,0.35)]"
            style={{ transform: 'translateX(110px) translateY(18px) rotate(6.5deg)' }}
          />
          <div className="relative z-10 w-[205px] sm:w-[305px] lg:w-[355px] xl:w-[395px] aspect-[3/4] rounded-[3px] border-[9px] sm:border-[12px] border-[#382318] bg-[#FBF6EE] shadow-[0_28px_54px_-16px_rgba(32,18,12,0.45)] p-3 sm:p-4">
            <div className="h-full w-full border border-[#C6A26F]/45 bg-gradient-to-br from-[#F2E7D8] via-[#F8F1E7] to-[#E9D9C6]" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 h-9 w-52 rounded-full bg-[#F5EDE1]/80 border border-[#704638]/15" />
      </div>
    );
  }

  if (trio.length === 0) {
    return (
      <div className="lg:col-span-7 order-2 flex justify-center">
        <div className="w-full max-w-[430px] studio-glass p-7 sm:p-8 text-center rounded-2xl">
          <BotanicalDivider className="mb-4" />
          <p className="font-serif text-2xl text-[#3A281F] mb-2">New Works Arriving Soon</p>
          <p className="text-sm text-[#54362B] leading-relaxed">
            {isStorefrontConfigured
              ? 'The artist is preparing handmade drawings and portraits for public view.'
              : 'Studio catalog awaiting connection settings.'}
          </p>
        </div>
      </div>
    );
  }

  const activeArtwork = trio[frontIndex] ?? trio[0]!;
  const sideOffsetX = isMobile ? 76 : isWideDesktop ? 166 : 130;

  return (
    <div
      ref={stackRef}
      onMouseEnter={() => setIsGroupHovered(true)}
      onMouseLeave={() => {
        setIsGroupHovered(false);
        resetTilt();
        triggerResumeCooldown();
      }}
      onPointerDownCapture={() => {
        pointerDownRef.current = true;
      }}
      onFocusCapture={(e) => {
        if (pointerDownRef.current) {
          pointerDownRef.current = false;
          return;
        }
        const target = e.target as HTMLElement | null;
        if (!target || typeof target.matches !== 'function' || target.matches(':focus-visible')) {
          setIsFocusedWithin(true);
        }
      }}
      onBlurCapture={(e) => {
        pointerDownRef.current = false;
        if (!stackRef.current?.contains(e.relatedTarget as Node | null)) {
          setIsFocusedWithin(false);
          triggerResumeCooldown();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          triggerResumeCooldown();
          stepPrev();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          triggerResumeCooldown();
          stepNext();
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-roledescription="carousel"
      aria-label="Hero artwork showcase shuffle"
      className="lg:col-span-7 order-2 flex flex-col items-center pt-1 lg:pt-0"
    >
      {/* Overlapping Three-Artwork Arch Stack */}
      <div className="relative w-full max-w-[700px] h-[290px] sm:h-[445px] lg:h-[515px] xl:h-[550px] flex items-center justify-center perspective-gallery overflow-visible">
        {trio.map((artwork, idx) => {
          const slot = getSlotForIndex(idx);
          const isFront = slot === 'front';
          const isHoveredCard = hoveredIdx === idx;

          const baseTransform =
            slot === 'front'
              ? { x: 0, y: -4, scale: 1, rotate: 0, rotateY: 0, zIndex: 30, opacity: 1 }
              : slot === 'behind-right'
                ? {
                    x: sideOffsetX,
                    y: isMobile ? 12 : 22,
                    scale: isMobile ? 0.75 : 0.75,
                    rotate: 6.5,
                    rotateY: -8,
                    zIndex: isHoveredCard ? 26 : 16,
                    opacity: 0.97,
                  }
                : {
                    x: -sideOffsetX,
                    y: isMobile ? 10 : 14,
                    scale: isMobile ? 0.75 : 0.75,
                    rotate: -6.5,
                    rotateY: 8,
                    zIndex: isHoveredCard ? 26 : 14,
                    opacity: 0.97,
                  };

          const hoverLiftY = !isMobile && !prefersReducedMotion && isHoveredCard ? -10 : 0;
          const hoverScaleBump = !isMobile && !prefersReducedMotion && isHoveredCard ? 0.024 : 0;

          return (
            <motion.div
              key={artwork.id}
              data-slot={slot}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={resetTilt}
              onMouseMove={isFront ? handleFrontMouseMove : undefined}
              animate={{
                x: baseTransform.x,
                y: baseTransform.y + hoverLiftY,
                scale: baseTransform.scale + hoverScaleBump,
                rotate: baseTransform.rotate,
                rotateY:
                  isFront && !isMobile && !prefersReducedMotion && isHoveredCard
                    ? cardTilt.rotateY
                    : baseTransform.rotateY,
                rotateX:
                  isFront && !isMobile && !prefersReducedMotion && isHoveredCard
                    ? cardTilt.rotateX
                    : 0,
                opacity: baseTransform.opacity,
              }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : {
                      type: 'spring',
                      stiffness: 112,
                      damping: 18,
                      mass: 0.88,
                    }
              }
              style={{ zIndex: baseTransform.zIndex }}
              className="perspective-card absolute w-[205px] sm:w-[305px] lg:w-[355px] xl:w-[395px] will-change-transform"
            >
              <button
                type="button"
                onClick={() => {
                  if (isFront) {
                    navigate(`/artwork/${artwork.slug}`);
                  } else {
                    promoteArtwork(idx);
                  }
                }}
                aria-label={
                  isFront
                    ? `View details for ${artwork.title}`
                    : `Bring ${artwork.title} to front`
                }
                className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] rounded-[3px]"
              >
                <HeroArtworkFrame
                  artwork={artwork}
                  isFront={isFront}
                  hovered={isFront || isHoveredCard}
                  scaleOnHover={isFront && !isMobile && !prefersReducedMotion}
                  maxHeightPx={
                    isMobile
                      ? isFront
                        ? 250
                        : 215
                      : isWideDesktop
                        ? isFront
                          ? 455
                          : 375
                        : isFront
                          ? 410
                          : 345
                  }
                  fetchPriority={isFront ? 'high' : 'auto'}
                  glarePosition={
                    isFront && isHoveredCard
                      ? { x: cardTilt.glareX, y: cardTilt.glareY }
                      : null
                  }
                />
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Active Frame Caption & Keyboard/Pointer Carousel Controls */}
      <div className="mt-2 sm:mt-3 flex items-center justify-center gap-2.5 sm:gap-3.5 px-2 max-w-full">
        {count > 1 && (
          <button
            type="button"
            onClick={() => promoteArtwork(frontIndex - 1)}
            aria-label="Previous hero artwork"
            className="studio-glass inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#3A281F] hover:bg-[#3A281F] hover:text-[#F7F1E8] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate(`/artwork/${activeArtwork.slug}`)}
          aria-label={`Open ${activeArtwork.title} details`}
          className="studio-glass rounded-full px-3.5 sm:px-4 py-1.5 inline-flex items-baseline gap-2 text-left max-w-[235px] sm:max-w-none hover:border-[#A85F48]/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
        >
          <span className="font-serif text-base sm:text-lg font-medium text-[#2B1C14] truncate">
            {activeArtwork.title}
          </span>
          <span className="hidden sm:inline text-[10px] uppercase tracking-[0.14em] text-[#9A4F38] shrink-0">
            {activeArtwork.category?.name || 'Handmade Art'}
          </span>
        </button>

        {count > 1 && (
          <button
            type="button"
            onClick={() => promoteArtwork(frontIndex + 1)}
            aria-label="Next hero artwork"
            className="studio-glass inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#3A281F] hover:bg-[#3A281F] hover:text-[#F7F1E8] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {count > 1 && (
        <div
          className="mt-2.5 flex items-center gap-1.5"
          role="tablist"
          aria-label="Hero artwork slides"
        >
          {trio.map((art, idx) => {
            const active = idx === frontIndex;
            return (
              <button
                key={art.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Select ${art.title}`}
                onClick={() => promoteArtwork(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  active ? 'w-6 bg-[#A85F48]' : 'w-1.5 bg-[#704638]/30 hover:bg-[#704638]/60'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
