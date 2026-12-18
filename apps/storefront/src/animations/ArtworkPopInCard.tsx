import React from 'react';
import { motion } from 'framer-motion';
import {
  formatArtworkPrice,
  type ArtworkWithDetails,
  type SupportedCurrency,
} from '@atelier/shared-types';
import { ArtworkFrame, AvailabilityBadge } from '@atelier/shared-ui';
import { getArtworkImageSrc } from '../lib/supabase';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

interface ArtworkPopInCardProps {
  artwork: ArtworkWithDetails;
  index: number;
  currency: SupportedCurrency;
  onSelect: (artwork: ArtworkWithDetails) => void;
  className?: string;
}

export const ArtworkPopInCard: React.FC<ArtworkPopInCardProps> = ({
  artwork,
  index,
  currency,
  onSelect,
  className = '',
}) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const staggerDelay = prefersReducedMotion ? 0 : Math.min(index % 8, 7) * 0.07;

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95, y: 24 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.65,
        delay: staggerDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={
        isMobile || prefersReducedMotion
          ? undefined
          : {
              y: -5,
              rotateX: 1.4,
              rotateY: -1.4,
              transition: { duration: 0.28, ease: 'easeOut' },
            }
      }
      style={isMobile || prefersReducedMotion ? undefined : { transformPerspective: 1100 }}
      className={`group flex flex-col ${className}`}
    >
      <button
        type="button"
        onClick={() => onSelect(artwork)}
        className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] rounded-[2px]"
      >
        <ArtworkFrame
          src={getArtworkImageSrc(artwork.preview_image_path || artwork.original_image_path)}
          alt={artwork.alt_text || artwork.title}
          frameStyle={artwork.frame_style}
          imageWidth={artwork.image_width}
          imageHeight={artwork.image_height}
          loading={index < 2 ? 'eager' : 'lazy'}
          interactiveHover
        />

        <div className="mt-3.5 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif text-lg sm:text-xl font-medium text-[#3A281F] leading-snug transition-colors duration-200 group-hover:text-[#A85F48]">
              {artwork.title}
            </h3>
            <AvailabilityBadge
              availability={artwork.availability}
              className="shrink-0 mt-0.5"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs sm:text-sm text-[#704638]">
            <span>{artwork.medium || artwork.category?.name || 'Original Study'}</span>
            <span className="font-medium text-[#3A281F]">
              {formatArtworkPrice(artwork.price, artwork.price_on_request, currency)}
            </span>
          </div>
        </div>
      </button>
    </motion.article>
  );
};
