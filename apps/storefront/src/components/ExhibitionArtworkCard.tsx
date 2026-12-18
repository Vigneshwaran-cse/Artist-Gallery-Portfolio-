import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import {
  formatArtworkPrice,
  type ArtworkWithDetails,
  type SupportedCurrency,
} from '@atelier/shared-types';
import { AvailabilityBadge } from '@atelier/shared-ui';
import { getArtworkImageSrc } from '../lib/supabase';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { ExhibitionFrame } from './ExhibitionFrame';

export interface ExhibitionArtworkCardProps {
  artwork: ArtworkWithDetails;
  currency: SupportedCurrency;
  onSelect: (artwork: ArtworkWithDetails) => void;
  sizeVariant?: 'featured' | 'medium' | 'standard';
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  className?: string;
  showDescription?: boolean;
  priorityBadge?: string;
}

const MAX_HEIGHT_PX: Record<NonNullable<ExhibitionArtworkCardProps['sizeVariant']>, number> = {
  featured: 470,
  medium: 310,
  standard: 295,
};

/**
 * Interactive 2.5D exhibition card featuring realistic multi-layer frame shadows,
 * spring pointer-tilt, specular frame glare, and crisp museum plaque captions.
 */
export const ExhibitionArtworkCard: React.FC<ExhibitionArtworkCardProps> = ({
  artwork,
  currency,
  onSelect,
  sizeVariant = 'standard',
  loading = 'lazy',
  fetchPriority = 'auto',
  className = '',
  showDescription = false,
  priorityBadge,
}) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 30 });

  const enableTilt = !isMobile && !prefersReducedMotion;
  const imageSrc = getArtworkImageSrc(
    artwork.preview_image_path || artwork.original_image_path,
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;

    const rotateY = (xPct - 0.5) * 8.5;
    const rotateX = (0.5 - yPct) * 7.5;

    setTilt({
      rotateX: Math.max(-4.2, Math.min(4.2, rotateX)),
      rotateY: Math.max(-4.2, Math.min(4.2, rotateY)),
      glareX: xPct * 100,
      glareY: yPct * 100,
    });
  };

  return (
    <article
      ref={cardRef}
      data-exhibition-stagger
      className={`perspective-card group relative flex flex-col ${className}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 30 });
      }}
    >
      <motion.div
        animate={
          enableTilt
            ? {
                y: hovered ? -10 : 0,
                rotateX: hovered ? tilt.rotateX : 0,
                rotateY: hovered ? tilt.rotateY : 0,
              }
            : undefined
        }
        whileTap={prefersReducedMotion ? undefined : { scale: 0.985, y: -2 }}
        transition={{ type: 'spring', stiffness: 250, damping: 22, mass: 0.65 }}
        style={enableTilt ? { transformStyle: 'preserve-3d' } : undefined}
        className="relative flex flex-col h-full"
      >
        <button
          type="button"
          onClick={() => onSelect(artwork)}
          aria-label={`View ${artwork.title}`}
          className="relative flex flex-col flex-1 w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] rounded-[4px]"
        >
          {/* Floating Physical Frame Directly Over Sunlit Studio Wall */}
          <div className="relative w-full">
            <ExhibitionFrame
              src={imageSrc}
              alt={artwork.alt_text || artwork.title}
              frameStyle={artwork.frame_style}
              imageWidth={artwork.image_width}
              imageHeight={artwork.image_height}
              loading={loading}
              fetchPriority={fetchPriority}
              maxHeightPx={MAX_HEIGHT_PX[sizeVariant]}
              hovered={hovered}
              scaleOnHover={enableTilt}
              glarePosition={enableTilt ? { x: tilt.glareX, y: tilt.glareY } : null}
            />

            {/* Floating "Inspect Artwork" Glass Badge on Desktop Hover */}
            <div
              aria-hidden="true"
              className={`pointer-events-none hidden sm:inline-flex items-center gap-1 absolute bottom-4 right-4 studio-glass px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.14em] text-[#3A281F] transition-all duration-300 ${
                hovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
              }`}
            >
              <span>Inspect Artwork</span>
              <ArrowUpRight className="h-3 w-3 text-[#A85F48]" />
            </div>
          </div>

          {/* Crisp Aligned Wall Plaque Below Frame */}
          <div className="mt-4 studio-glass rounded-xl px-4 py-3.5 space-y-1.5 transition-all duration-200 group-hover:border-[#A85F48]/40 w-full">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[10px] sm:text-[11px] uppercase tracking-[0.14em] truncate transition-colors duration-200 ${
                  hovered ? 'text-[#A85F48]' : 'text-[#704638]'
                }`}
              >
                {priorityBadge ? `${priorityBadge} · ` : ''}
                {artwork.category?.name || 'Handmade Art'}
              </span>
              <AvailabilityBadge availability={artwork.availability} className="shrink-0" />
            </div>

            <h3
              className={`font-serif font-medium text-[#3A281F] transition-colors duration-200 leading-snug ${
                sizeVariant === 'featured'
                  ? 'text-2xl sm:text-3xl'
                  : 'text-xl sm:text-[1.35rem]'
              } ${hovered ? 'text-[#A85F48]' : ''}`}
            >
              {artwork.title}
            </h3>

            {showDescription && artwork.description && (
              <p className="text-xs sm:text-sm text-[#54362B] leading-relaxed line-clamp-2">
                {artwork.description}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#704638]/12 text-xs text-[#704638]">
              <span className="truncate">{artwork.medium || 'Original Work'}</span>
              <span className="font-medium text-[#3A281F] shrink-0">
                {formatArtworkPrice(artwork.price, artwork.price_on_request, currency)}
              </span>
            </div>
          </div>
        </button>
      </motion.div>
    </article>
  );
};
