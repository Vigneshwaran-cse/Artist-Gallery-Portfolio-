import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import {
  formatArtworkPrice,
  type ArtworkWithDetails,
  type SupportedCurrency,
} from '@atelier/shared-types';
import { AvailabilityBadge } from '@atelier/shared-ui';
import { getArtworkImageSrc, getArtworkThumbnailSrc } from '../lib/supabase';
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
  compactMobile?: boolean;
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
  compactMobile = false,
  priorityBadge,
}) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 30 });

  const enableTilt = !isMobile && !prefersReducedMotion;
  const presentationPath = artwork.preview_image_path || artwork.original_image_path;
  const imageSrc = getArtworkThumbnailSrc(presentationPath);
  const fallbackSrc = getArtworkImageSrc(presentationPath);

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
      className={`perspective-card group relative flex flex-col ${compactMobile ? 'h-full' : ''} ${className}`}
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
          <div
            className={`relative w-full ${
              compactMobile ? 'flex items-center justify-center' : ''
            }`}
          >
            <ExhibitionFrame
              src={imageSrc}
              fallbackSrc={fallbackSrc}
              alt={artwork.alt_text || artwork.title}
              frameStyle={artwork.frame_style}
              imageWidth={artwork.image_width}
              imageHeight={artwork.image_height}
              loading={loading}
              fetchPriority={fetchPriority}
              maxHeightPx={compactMobile && isMobile ? 200 : MAX_HEIGHT_PX[sizeVariant]}
              compactMobile={compactMobile}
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
          <div
            className={`mt-2.5 sm:mt-4 studio-glass rounded-xl transition-all duration-200 group-hover:border-[#A85F48]/40 w-full ${
              compactMobile
                ? 'flex-1 flex flex-col justify-between px-2.5 py-2 sm:px-4 sm:py-3.5 gap-1.5'
                : 'px-4 py-3.5 space-y-1.5'
            }`}
          >
            <div className={compactMobile ? 'space-y-1 sm:space-y-1.5' : 'space-y-1.5'}>
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 flex-wrap">
                <span
                  className={`text-[9.5px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.14em] truncate max-w-full transition-colors duration-200 ${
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
                    ? 'text-[17px] sm:text-3xl'
                    : compactMobile
                      ? 'text-[15px] sm:text-[1.35rem]'
                      : 'text-xl sm:text-[1.35rem]'
                } ${hovered ? 'text-[#A85F48]' : ''}`}
              >
                {artwork.title}
              </h3>

              {showDescription && artwork.description && (
                <p
                  className={`text-xs sm:text-sm text-[#54362B] leading-relaxed line-clamp-2 ${
                    compactMobile ? 'hidden sm:block' : ''
                  }`}
                >
                  {artwork.description}
                </p>
              )}
            </div>

            <div
              className={`pt-1.5 sm:pt-1 border-t border-[#704638]/12 text-[11px] sm:text-xs text-[#704638] ${
                compactMobile
                  ? 'flex flex-col items-start gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3'
                  : 'flex items-center justify-between gap-3'
              }`}
            >
              <span className="truncate max-w-full">{artwork.medium || 'Original Work'}</span>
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
