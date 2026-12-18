import React from 'react';
import { motion } from 'framer-motion';
import type { FrameStyle } from '@atelier/shared-types';

export interface ExhibitionFrameProps {
  src: string;
  alt: string;
  frameStyle?: FrameStyle;
  imageWidth?: number | null;
  imageHeight?: number | null;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  sizes?: string;
  maxHeightPx?: number;
  maxImageClassName?: string;
  className?: string;
  hovered?: boolean;
  scaleOnHover?: boolean;
  glarePosition?: { x: number; y: number } | null;
}

const FRAME_MOLDINGS: Record<
  FrameStyle,
  {
    woodGradient: string;
    woodBorder: string;
    innerBevel: string;
    matTone: string;
    filletTone: string;
  }
> = {
  classic_espresso: {
    woodGradient: 'bg-gradient-to-br from-[#52372A] via-[#3A281F] to-[#231610]',
    woodBorder: 'border-[#21150F]',
    innerBevel: 'ring-1 ring-inset ring-[#9A6D57]/45',
    matTone: 'bg-gradient-to-br from-[#FCF7F0] to-[#F3EADD]',
    filletTone: 'border-[#704638]/40',
  },
  soft_terracotta: {
    woodGradient: 'bg-gradient-to-br from-[#8B5A47] via-[#704638] to-[#4A2B20]',
    woodBorder: 'border-[#45271D]',
    innerBevel: 'ring-1 ring-inset ring-[#D8B6A5]/50',
    matTone: 'bg-gradient-to-br from-[#FCF7F0] to-[#F3EADD]',
    filletTone: 'border-[#A85F48]/45',
  },
  botanical_sage: {
    woodGradient: 'bg-gradient-to-br from-[#3B5242] via-[#28382D] to-[#17211B]',
    woodBorder: 'border-[#151F19]',
    innerBevel: 'ring-1 ring-inset ring-[#89917A]/45',
    matTone: 'bg-gradient-to-br from-[#FCF7F0] to-[#F3EADD]',
    filletTone: 'border-[#89917A]/50',
  },
};

/**
 * Physical 2.5D exhibition frame reserving exact aspect-locked painting dimensions
 * immediately (preventing lazy-load layout collapse), paired with wood molding, beveled fillet,
 * 4-5% archival mount board, uncropped `object-contain` artwork, shadows, and glass glare.
 */
export const ExhibitionFrame: React.FC<ExhibitionFrameProps> = ({
  src,
  alt,
  frameStyle = 'classic_espresso',
  imageWidth,
  imageHeight,
  loading = 'lazy',
  fetchPriority = 'auto',
  sizes,
  maxHeightPx = 380,
  maxImageClassName = '',
  className = '',
  hovered = false,
  scaleOnHover = false,
  glarePosition = null,
}) => {
  const palette = FRAME_MOLDINGS[frameStyle] ?? FRAME_MOLDINGS.classic_espresso;
  const hasDimensions =
    Boolean(imageWidth && imageHeight && imageWidth > 0 && imageHeight > 0);

  const canvasBoxStyle: React.CSSProperties = hasDimensions
    ? {
        width: `${Math.round((maxHeightPx * imageWidth!) / imageHeight!)}px`,
        maxWidth: '100%',
        aspectRatio: `${imageWidth} / ${imageHeight}`,
      }
    : {
        width: `${Math.round(maxHeightPx * 0.78)}px`,
        maxWidth: '100%',
        aspectRatio: '4 / 5',
      };

  return (
    <div className={`w-full flex justify-center ${className}`}>
      <div className="relative inline-block max-w-full">
        {/* Soft Directional Ambient Wall Shadow (upper-left sunbeam -> lower-right shadow) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-4 left-2 -right-3 top-4 rounded-[4px] transition-all duration-300 ${
            hovered
              ? 'bg-[#2C1C14]/34 blur-xl translate-x-1 translate-y-2.5 scale-[1.015]'
              : 'bg-[#2C1C14]/22 blur-md translate-x-0.5 translate-y-1'
          }`}
        />

        {/* Physical Contact Shadow Hugging Frame Bottom Edge */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-1 -bottom-1.5 h-3 rounded-full bg-[#1F130D]/30 blur-[4px] transition-opacity duration-300 ${
            hovered ? 'opacity-90' : 'opacity-65'
          }`}
        />

        {/* 1. Outer Timber Frame + 2. Inner Chamfered Bevel */}
        <div
          className={`relative max-w-full border-[6px] sm:border-[8px] ${palette.woodGradient} ${palette.woodBorder} ${palette.innerBevel} rounded-[2px] transition-shadow duration-300 ${
            hovered
              ? 'shadow-[0_28px_50px_-14px_rgba(38,25,19,0.42),0_10px_22px_-8px_rgba(38,25,19,0.24)]'
              : 'shadow-[0_14px_26px_-10px_rgba(38,25,19,0.28),0_4px_10px_-4px_rgba(38,25,19,0.16)]'
          }`}
        >
          {/* 3. Proportionally Balanced 4-5% Warm Ivory Mount Board */}
          <div
            className={`${palette.matTone} p-2 sm:p-2.5 shadow-[inset_0_2px_6px_rgba(58,40,31,0.14),inset_0_-1px_2px_rgba(255,255,255,0.65)]`}
          >
            {/* 4. Fine Recessed Fillet Bevel locking artwork box proportions cleanly */}
            <div
              style={canvasBoxStyle}
              className={`relative border ${palette.filletTone} bg-[#FAF5EC] p-[1px] shadow-[inset_0_1px_4px_rgba(58,40,31,0.18)] overflow-hidden`}
            >
              {/* 5. Uncropped Artwork Image Filling Inner Canvas */}
              <motion.img
                src={src}
                alt={alt}
                width={imageWidth ?? undefined}
                height={imageHeight ?? undefined}
                loading={loading}
                {...(fetchPriority !== 'auto'
                  ? ({ fetchpriority: fetchPriority } as Record<string, string>)
                  : {})}
                sizes={sizes}
                animate={scaleOnHover ? { scale: hovered ? 1.024 : 1 } : undefined}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                className={`block w-full h-full object-contain select-none ${maxImageClassName}`}
                draggable={false}
              />

              {/* 6. Architectural Gallery Glass Glare + Dynamic Specular Highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.15] via-transparent to-white/[0.04]"
              />
              {glarePosition && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                  style={{
                    opacity: hovered ? 1 : 0,
                    background: `radial-gradient(230px circle at ${glarePosition.x}% ${glarePosition.y}%, rgba(255, 250, 242, 0.28), transparent 68%)`,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
