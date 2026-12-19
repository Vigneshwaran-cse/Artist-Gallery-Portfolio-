import React from 'react';
import type { ArtworkWithDetails } from '@atelier/shared-types';
import { getArtworkImageSrc, getArtworkThumbnailSrc } from '../lib/supabase';
import { PremiumArtworkFrame } from './PremiumArtworkFrame';

export interface HeroArtworkFrameProps {
  artwork: ArtworkWithDetails;
  isFront: boolean;
  hovered?: boolean;
  scaleOnHover?: boolean;
  maxHeightPx?: number;
  fetchPriority?: 'high' | 'low' | 'auto';
  glarePosition?: { x: number; y: number } | null;
}

/**
 * Hero exhibition frame composed directly from `PremiumArtworkFrame`
 * (dark walnut molding, fine champagne-gold inner border, cream archival mat,
 * uncropped `object-fit: contain` artwork preserving original proportions & signatures)
 * paired with arch-anchored ambient grounding shadow.
 */
export const HeroArtworkFrame: React.FC<HeroArtworkFrameProps> = ({
  artwork,
  isFront,
  hovered = false,
  scaleOnHover = false,
  maxHeightPx = 385,
  fetchPriority = 'auto',
  glarePosition = null,
}) => {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-3 inset-x-4 h-5 rounded-full blur-lg transition-opacity duration-500 ${
          isFront ? 'bg-[#362216]/36 opacity-90' : 'bg-[#362216]/22 opacity-55'
        }`}
      />
      <PremiumArtworkFrame
        src={getArtworkThumbnailSrc(artwork.preview_image_path || artwork.original_image_path)}
        fallbackSrc={getArtworkImageSrc(artwork.preview_image_path || artwork.original_image_path)}
        alt={artwork.alt_text || artwork.title}
        frameStyle={artwork.frame_style}
        imageWidth={artwork.image_width}
        imageHeight={artwork.image_height}
        loading="eager"
        fetchPriority={fetchPriority}
        maxHeightPx={maxHeightPx}
        hovered={hovered}
        scaleOnHover={scaleOnHover}
        glarePosition={glarePosition}
      />
    </div>
  );
};
