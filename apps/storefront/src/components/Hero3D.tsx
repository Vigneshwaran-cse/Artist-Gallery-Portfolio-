import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ArtworkWithDetails } from '@atelier/shared-types';
import { ringIndex } from '../three/ringIndex';
import { useGraphicsTier } from '../hooks/useGraphicsTier';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { HeroArtworkShuffle } from './HeroArtworkShuffle';

const HeroDeckCanvas = lazy(() => import('../three/HeroDeckCanvas'));
const AUTOPLAY_MS = 6000;

export interface Hero3DProps {
  featuredArtworks: ArtworkWithDetails[];
  isLoading: boolean;
  isInspecting?: boolean;
}

/**
 * Real-depth hero: framed paintings hang in a lit 3D space, the active piece steps forward, neighbours recede,
 * and the whole scene leans toward the pointer. Falls back to the 2D carousel when 3D isn't available.
 */
export const Hero3D: React.FC<Hero3DProps> = ({ featuredArtworks, isLoading, isInspecting = false }) => {
  const tier = useGraphicsTier();
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const navigate = useNavigate();
  const deck = useMemo(() => featuredArtworks.slice(0, 7), [featuredArtworks]);
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [interactedAt, setInteractedAt] = useState(0);
  const pointer = useRef({ x: 0, y: 0 });
  const drag = useRef<{ x: number; id: number } | null>(null);

  const go = useCallback((d: number) => setActive((i) => ringIndex(i, d, deck.length)), [deck.length]);
  const nudge = () => setInteractedAt(Date.now());

  useEffect(() => {
    if (prefersReducedMotion || hovering || isInspecting || deck.length < 2) return undefined;
    const t = window.setInterval(() => {
      if (Date.now() - interactedAt > 9000) go(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(t);
  }, [prefersReducedMotion, hovering, isInspecting, deck.length, go, interactedAt]);

  if (tier === 'none' || prefersReducedMotion || deck.length === 0) {
    return <HeroArtworkShuffle featuredArtworks={featuredArtworks} isLoading={isLoading} isInspecting={isInspecting} />;
  }

  const current = deck[Math.min(active, deck.length - 1)]!;
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.current.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (drag.current && drag.current.id === e.pointerId && Math.abs(e.clientX - drag.current.x) > 60) {
      go(e.clientX < drag.current.x ? 1 : -1);
      drag.current = { x: e.clientX, id: e.pointerId };
      nudge();
    }
  };

  return (
    <div className="lg:col-span-7 order-2 flex flex-col items-center pt-1 lg:pt-0">
      <div
        className="relative w-full h-[390px] min-[420px]:h-[460px] sm:h-[540px] lg:h-[620px] select-none [mask-image:linear-gradient(to_right,transparent,#000_9%,#000_91%,transparent)]"
        onPointerEnter={() => setHovering(true)}
        onPointerLeave={() => {
          setHovering(false);
          pointer.current.x = 0;
          pointer.current.y = 0;
          drag.current = null;
        }}
        onPointerMove={onPointerMove}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, id: e.pointerId };
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured artworks"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            go(1);
            nudge();
          }
          if (e.key === 'ArrowLeft') {
            go(-1);
            nudge();
          }
        }}
      >
        <Suspense fallback={null}>
          <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9 }}>
            <HeroDeckCanvas
              artworks={deck}
              active={active}
              pointer={pointer.current}
              tier={tier}
              compact={isMobile}
              onFrameClick={(i) => {
                if (i === active) navigate(`/artwork/${deck[i]!.slug}`);
                else {
                  setActive(i);
                  nudge();
                }
              }}
            />
          </motion.div>
        </Suspense>
      </div>

      <div className="mt-1 w-full max-w-md text-center" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div key={current.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.45 }}>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">{current.category?.name ?? 'Original artwork'}</p>
            <p className="font-serif text-2xl sm:text-3xl text-[#2B1C14] leading-tight">{current.title}</p>
          </motion.div>
        </AnimatePresence>
        {deck.length > 1 && (
          <div className="mt-3 flex items-center justify-center gap-3">
            <button type="button" aria-label="Previous artwork" onClick={() => { go(-1); nudge(); }} className="studio-glass flex h-10 w-10 items-center justify-center rounded-full text-[#3A281F]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1" role="tablist" aria-label="Choose artwork">
              {deck.map((a, i) => (
                <button key={a.id} type="button" role="tab" aria-selected={i === active} aria-label={`Show ${a.title}`} onClick={() => { setActive(i); nudge(); }} className="group flex h-8 w-5 items-center justify-center">
                  <span className={`block h-[3px] rounded-full transition-all duration-500 ${i === active ? 'w-6 bg-[#A85F48]' : 'w-2.5 bg-[#704638]/30 group-hover:bg-[#704638]/60'}`} />
                </button>
              ))}
            </div>
            <button type="button" aria-label="Next artwork" onClick={() => { go(1); nudge(); }} className="studio-glass flex h-10 w-10 items-center justify-center rounded-full text-[#3A281F]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
