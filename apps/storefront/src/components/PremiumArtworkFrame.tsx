import React from 'react';
import { motion } from 'framer-motion';
import type { FrameStyle } from '@atelier/shared-types';
import { ProgressiveArtworkImage } from './ProgressiveArtworkImage';

export interface PremiumArtworkFrameProps {
  src: string;
  fallbackSrc?: string;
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
  compactMobile?: boolean;
  glarePosition?: { x: number; y: number } | null;
}

const FRAME_MOLDINGS: Record<
  FrameStyle,
  {
    woodGradient: string;
    woodOuterRing: string;
    woodBevel: string;
    goldTrim: string;
    matTone: string;
    filletTone: string;
  }
> = {
  // Warm dark walnut & espresso molding with thin antique-gold inner fillet
  classic_espresso: {
    woodGradient: 'linear-gradient(142deg, #6E4935 0%, #4C2F21 44%, #311C12 100%)',
    woodOuterRing: 'border-[#382419]',
    woodBevel: 'ring-1 ring-inset ring-[#B48A6A]/45',
    goldTrim: 'linear-gradient(135deg, #DFC394 0%, #A9834D 48%, #D8BA87 100%)',
    matTone: 'bg-gradient-to-br from-[#FBF5EA] via-[#F7EFE2] to-[#EFE1CD]',
    filletTone: 'border-[#96734C]/45',
  },
  // Warm bronze rosewood molding paired with soft antique-gold accent
  soft_terracotta: {
    woodGradient: 'linear-gradient(142deg, #8B5B44 0%, #6B4230 48%, #47291D 100%)',
    woodOuterRing: 'border-[#4A2B1E]',
    woodBevel: 'ring-1 ring-inset ring-[#DEC0A8]/50',
    goldTrim: 'linear-gradient(135deg, #E2C79A 0%, #B48D56 50%, #DCB984 100%)',
    matTone: 'bg-gradient-to-br from-[#FBF5EA] via-[#F7EFE2] to-[#EFE1CD]',
    filletTone: 'border-[#A67F54]/45',
  },
  // Botanical olive-walnut molding paired with antique-gold accent
  botanical_sage: {
    woodGradient: 'linear-gradient(142deg, #4B5B42 0%, #34412E 48%, #222B1E 100%)',
    woodOuterRing: 'border-[#253121]',
    woodBevel: 'ring-1 ring-inset ring-[#AEB69A]/45',
    goldTrim: 'linear-gradient(135deg, #DBD0AE 0%, #A9986A 50%, #D5C59A 100%)',
    matTone: 'bg-gradient-to-br from-[#FBF5EA] via-[#F7EFE2] to-[#EFE1CD]',
    filletTone: 'border-[#8D8963]/50',
  },
};

/**
 * Museum-grade physical exhibition frame with dark walnut/bronze outer molding,
 * fine champagne-gold inner border, subtle chamfered bevel, tight cream archival mat
 * (~78–90% inner artwork occupancy), layered ambient & contact shadows, and strict
 * uncropped `object-fit: contain` aspect locking for portrait, landscape, and square works.
 */
export const PremiumArtworkFrame: React.FC<PremiumArtworkFrameProps> = ({
  src,
  fallbackSrc,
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
  compactMobile = false,
  glarePosition = null,
}) => {
  const palette = FRAME_MOLDINGS[frameStyle] ?? FRAME_MOLDINGS.classic_espresso;
  const hasDimensions = Boolean(imageWidth && imageHeight && imageWidth > 0 && imageHeight > 0);
  const ratio = hasDimensions ? imageWidth! / imageHeight! : 0.8;

  // Vary outer walnut molding thickness, gold slip weight & archival mat bevel subtly by artwork presentation size
  const isHeroOrLarge = maxHeightPx >= 410;
  const isMediumSize = maxHeightPx >= 330 && !isHeroOrLarge;
  const outerBorderClass = compactMobile
    ? 'border-[4px] sm:border-[7px]'
    : isHeroOrLarge
      ? 'border-[8px] sm:border-[12px]'
      : isMediumSize
        ? 'border-[7px] sm:border-[9px]'
        : 'border-[5px] sm:border-[7px]';
  const goldTrimPadding = isHeroOrLarge ? 'p-[2px]' : compactMobile ? 'p-[1px] sm:p-[1.5px]' : 'p-[1.5px]';

  // Keep mat tight so artwork commands ~78–90% of the inner opening without large blank margins
  const matPaddingClass = compactMobile
    ? 'p-[2px] sm:p-2'
    : ratio > 1.25
      ? 'p-1.5 sm:p-2'
      : isHeroOrLarge
        ? 'p-2.5 sm:p-3'
        : 'p-1.5 sm:p-2.5';

  const canvasBoxStyle: React.CSSProperties = hasDimensions
    ? {
        width: `${Math.round(maxHeightPx * ratio)}px`,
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
        {/* 1. Directional Sunlight Ambient Wall Shadow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-5 left-3 -right-4 top-4 rounded-[6px] transition-all duration-300 ${
            hovered
              ? 'bg-[#362216]/36 blur-xl translate-x-2 translate-y-2.5 scale-[1.018]'
              : 'bg-[#362216]/24 blur-md translate-x-1 translate-y-1'
          }`}
        />

        {/* 2. Physical Contact Shadow Along Lower Molding */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-2 -bottom-2 h-3.5 rounded-full bg-[#2B1910]/32 blur-[5px] transition-opacity duration-300 ${
            hovered ? 'opacity-95' : 'opacity-70'
          }`}
        />

        {/* 3. Multi-Bevel Dark Walnut / Warm Bronze Outer Molding + Subtle Wood-Grain Highlight */}
        <div
          style={{ backgroundImage: palette.woodGradient }}
          className={`relative max-w-full ${outerBorderClass} ${palette.woodOuterRing} ${palette.woodBevel} rounded-[2px] transition-shadow duration-300 ${
            hovered
              ? 'shadow-[0_30px_58px_-14px_rgba(44,27,18,0.46),0_12px_26px_-8px_rgba(44,27,18,0.26),inset_0_0_0_1.5px_rgba(29,15,9,0.52)]'
              : 'shadow-[0_16px_30px_-10px_rgba(44,27,18,0.32),0_5px_12px_-4px_rgba(44,27,18,0.18),inset_0_0_0_1.5px_rgba(29,15,9,0.42)]'
          }`}
        >
          {/* Subtle wood-grain satin sheen overlay */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-22 mix-blend-soft-light bg-[repeating-linear-gradient(92deg,rgba(255,244,228,0.2)_0px,rgba(255,244,228,0.2)_2px,transparent_2px,transparent_7px)]"
          />

          {/* 4. Stepped Antique-Gold Inner Slip Fillet */}
          <div style={{ backgroundImage: palette.goldTrim }} className={`relative ${goldTrimPadding} shadow-[inset_0_0_0_1px_rgba(62,40,22,0.28)]`}>
            {/* 5. Warm Ivory Archival Bevelled Mat Board (~78–90% artwork occupancy) */}
            <div
              className={`${palette.matTone} ${matPaddingClass} border border-t-[#FFFDF8] border-l-[#FFF8EE] border-b-[#D5C3AE] border-r-[#DCCAB5] shadow-[inset_0_2px_7px_rgba(56,36,25,0.18),inset_0_-1px_3px_rgba(255,255,255,0.75)]`}
            >
              {/* 6. Crisp Mat Cut Window Bevel locking exact original aspect ratio */}
              <div
                style={canvasBoxStyle}
                className={`relative border ${palette.filletTone} bg-[#FAF5EC] p-[1px] shadow-[inset_0_1.5px_5px_rgba(58,40,31,0.22)] overflow-hidden`}
              >
                {/* 7. Decoded, uncropped artwork on a warm paper loading surface */}
                <motion.div
                  animate={scaleOnHover ? { scale: hovered ? 1.022 : 1 } : undefined}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  className={`absolute inset-0 ${maxImageClassName}`}
                >
                  <ProgressiveArtworkImage
                    src={src}
                    fallbackSrc={fallbackSrc}
                    alt={alt}
                    width={imageWidth}
                    height={imageHeight}
                    loading={loading}
                    fetchPriority={fetchPriority}
                    sizes={sizes}
                  />
                </motion.div>

                {/* 8. Museum Glazing Specular Glare */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.14] via-transparent to-white/[0.04]"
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
    </div>
  );
};
