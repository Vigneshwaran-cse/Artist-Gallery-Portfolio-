import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Feather, Heart, Layers } from 'lucide-react';
import type { StudioCopyContent } from '@atelier/shared-types';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { MagneticButton } from './MagneticButton';

export interface HeroTypographyProps {
  studioCopy?: StudioCopyContent;
  totalPublishedCount: number;
}

function renderEditorialHeadline(text: string): React.ReactNode {
  const lines = text.split('\n').filter(Boolean);
  if (lines.length >= 2) {
    return (
      <>
        <span className="block">{lines.slice(0, -1).join(' ')}</span>
        <span className="block italic text-[#A85F48] font-semibold mt-1">
          {lines[lines.length - 1]}
        </span>
      </>
    );
  }
  const words = text.trim().split(/\s+/);
  if (words.length > 4) {
    const lead = words.slice(0, -2).join(' ');
    const emphasis = words.slice(-2).join(' ');
    return (
      <>
        {lead} <span className="italic text-[#A85F48] font-medium">{emphasis}</span>
      </>
    );
  }
  return text;
}

/**
 * Hero left-side editorial typography block aligned with the Atelier Noire reference:
 * ATELIER NOIRE STUDIO eyebrow, confident Cormorant Garamond headline, normal-weight copy,
 * Explore Gallery / About the Artist CTAs, and three understated studio highlights.
 */
export const HeroTypography: React.FC<HeroTypographyProps> = ({
  studioCopy,
  totalPublishedCount,
}) => {
  const { prefersReducedMotion } = useResponsiveExhibition();

  const displayEyebrow =
    studioCopy?.hero_eyebrow && studioCopy.hero_eyebrow.trim().toUpperCase() !== 'ATELIER NOIRE'
      ? studioCopy.hero_eyebrow
      : 'Atelier Noire Studio';
  const displayHeadline =
    studioCopy?.hero_headline ?? "Art is more than what you see.\nIt's what you feel.";

  return (
    <div className="lg:col-span-5 space-y-3 sm:space-y-6 order-1">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, delay: 0.08 }}
        className="flex items-center gap-3"
      >
        <p className="text-[11px] sm:text-[13px] lg:text-[13.5px] uppercase tracking-[0.22em] text-[#9A4F38] font-semibold">
          {displayEyebrow}
        </p>
        <span className="h-[1.5px] w-8 sm:w-10 bg-[#A85F48]/55" aria-hidden="true" />
      </motion.div>

      <motion.h1
        initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.68,
          delay: 0.16,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="font-serif text-[clamp(1.68rem,6.7vw,2.28rem)] sm:text-[3.05rem] lg:text-[2.5rem] xl:text-[clamp(2.7rem,3.05vw,3.18rem)] font-bold text-[#382419] leading-[1.06] sm:leading-[1.04] tracking-[-0.02em]"
      >
        {renderEditorialHeadline(displayHeadline)}
      </motion.h1>

      <motion.p
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.62,
          delay: 0.28,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="text-[13.5px] sm:text-[16.5px] font-normal text-[#4E3426] leading-[1.55] sm:leading-relaxed max-w-lg whitespace-pre-line"
      >
        {studioCopy?.hero_subheadline ??
          'Every piece here is a story, drawn with emotion and intention. Discover a collection of handmade drawings, portraits, and expressive illustrations crafted by hand.'}
      </motion.p>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.58, delay: 0.38 }}
        className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 sm:gap-3 pt-0.5 sm:pt-1"
      >
        <MagneticButton
          to="/gallery"
          variant="primary"
          className="w-full sm:w-auto !py-2.5 !min-h-[44px] sm:!py-3.5 sm:!min-h-[46px]"
        >
          Explore the Gallery <ArrowRight className="h-4 w-4" />
        </MagneticButton>
        <MagneticButton
          to="/about"
          variant="glass"
          className="w-full sm:w-auto !py-2.5 !min-h-[44px] sm:!py-3.5 sm:!min-h-[46px]"
        >
          About the Artist
        </MagneticButton>
      </motion.div>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.58, delay: 0.48 }}
        className="pt-2.5 sm:pt-4 grid grid-cols-3 gap-2 sm:gap-5 max-w-md border-t border-[#79563E]/20"
      >
        <div className="flex items-start gap-1.5 sm:gap-2 pt-2 sm:pt-3">
          <Feather className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#A85F48] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-serif text-[14px] sm:text-lg font-semibold text-[#382419] leading-none">
              {totalPublishedCount > 0 ? `${totalPublishedCount}+ Original` : 'Original'}
            </p>
            <p className="text-[10.5px] sm:text-[11px] font-normal text-[#79563E] mt-1">Artworks</p>
          </div>
        </div>
        <div className="flex items-start gap-1.5 sm:gap-2 pt-2 sm:pt-3">
          <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#A85F48] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-serif text-[14px] sm:text-lg font-semibold text-[#382419] leading-none">
              Diverse
            </p>
            <p className="text-[10.5px] sm:text-[11px] font-normal text-[#79563E] mt-1">Collections</p>
          </div>
        </div>
        <div className="flex items-start gap-1.5 sm:gap-2 pt-2 sm:pt-3">
          <Heart className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#A85F48] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-serif text-[14px] sm:text-lg font-semibold text-[#382419] leading-none">
              Created
            </p>
            <p className="text-[10.5px] sm:text-[11px] font-normal text-[#79563E] mt-1">with Passion</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
