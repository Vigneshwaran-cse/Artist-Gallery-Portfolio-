import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import type { ArtworkWithDetails, StudioCopyContent } from '@atelier/shared-types';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { DecorativeCanvas } from './decor/DecorativeCanvas';
import { HeroArtworkShuffle } from './HeroArtworkShuffle';
import { HeroTypography } from './HeroTypography';
import { RosePetalLayer } from './RosePetalLayer';
import { SunlitArchBackground } from './SunlitArchBackground';

export interface HeroExperienceProps {
  studioCopy?: StudioCopyContent;
  featuredArtworks: ArtworkWithDetails[];
  totalPublishedCount: number;
  isLoading: boolean;
  isInspecting?: boolean;
}

/**
 * Architectural hero experience seamlessly layering:
 * 1. Sunlit plaster architectural arch backdrop (`SunlitArchBackground`)
 * 2. Supplied right hanging vine (`DecorativeCanvas` -> `09_right_top_hanging_vine.png`)
 * 3. Independent macro rose petals (`RosePetalLayer`)
 * 4. Confident editorial typography (`HeroTypography`) + 3-card hero carousel (`HeroArtworkShuffle`).
 */
export const HeroExperience: React.FC<HeroExperienceProps> = ({
  studioCopy,
  featuredArtworks,
  totalPublishedCount,
  isLoading,
  isInspecting = false,
}) => {
  const { prefersReducedMotion } = useResponsiveExhibition();
  const sectionRef = useRef<HTMLElement | null>(null);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-x-clip pt-7 pb-8 sm:pt-14 sm:pb-16 lg:pb-24 -mt-[64px] sm:-mt-[76px]"
    >
      {/* Layer 1: Architectural sunlit plaster + recessed gallery arch */}
      <SunlitArchBackground sectionRef={sectionRef} />

      {/* Layer 2: Hero edge studio decoration (09_right_top_hanging_vine.png) */}
      <DecorativeCanvas band="hero" />

      {/* Layer 2b: Suspended macro rose petals drifting gently in open sunlit air */}
      <RosePetalLayer scope="hero" />

      {/* Layers 3–4: Editorial Typography (mobile-first top / desktop-left) & Overlapping Carousel */}
      <div className="studio-container relative z-20 pt-[62px] sm:pt-[86px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-9 lg:gap-8 xl:gap-12 items-center">
          <HeroTypography
            studioCopy={studioCopy}
            totalPublishedCount={totalPublishedCount}
          />

          <HeroArtworkShuffle
            featuredArtworks={featuredArtworks}
            isLoading={isLoading}
            isInspecting={isInspecting}
          />
        </div>

        {/* Scroll Indicator Capsule */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.7, delay: 0.65 }}
          className="mt-4 sm:mt-8 flex justify-center"
        >
          <a
            href="#featured-collection"
            aria-label="Scroll to Featured Collection"
            className="inline-flex flex-col items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#79563E] hover:text-[#A85F48] transition-colors"
          >
            <span className="inline-flex h-7 w-4 items-start justify-center rounded-full border border-[#79563E]/55 pt-1.5">
              <span className="h-1.5 w-0.5 rounded-full bg-[#79563E]" />
            </span>
            <span>Scroll</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
};
