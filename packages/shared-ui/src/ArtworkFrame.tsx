import React from 'react';
import type { FrameStyle } from '@atelier/shared-types';

export interface ArtworkFrameProps {
  src: string;
  alt: string;
  frameStyle?: FrameStyle;
  imageWidth?: number | null;
  imageHeight?: number | null;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  sizes?: string;
  className?: string;
  matPaddingClassName?: string;
  maxImageClassName?: string;
  interactiveHover?: boolean;
}

const FRAME_PALETTES: Record<
  FrameStyle,
  {
    outerFrame: string;
    outerBevel: string;
    mat: string;
    fillet: string;
    shadow: string;
  }
> = {
  classic_espresso: {
    outerFrame: 'bg-[#3A281F] border-[#261913]',
    outerBevel: 'ring-1 ring-inset ring-[#8C614D]/45',
    mat: 'bg-[#FAF5EC]',
    fillet: 'border-[#704638]/40',
    shadow:
      'shadow-[0_18px_36px_-14px_rgba(58,40,31,0.3),0_4px_12px_-4px_rgba(58,40,31,0.16)]',
  },
  soft_terracotta: {
    outerFrame: 'bg-[#704638] border-[#533227]',
    outerBevel: 'ring-1 ring-inset ring-[#D8B6A5]/50',
    mat: 'bg-[#FAF5EC]',
    fillet: 'border-[#A85F48]/45',
    shadow:
      'shadow-[0_18px_36px_-14px_rgba(112,70,56,0.3),0_4px_12px_-4px_rgba(58,40,31,0.14)]',
  },
  botanical_sage: {
    outerFrame: 'bg-[#28382D] border-[#1B271F]',
    outerBevel: 'ring-1 ring-inset ring-[#89917A]/45',
    mat: 'bg-[#FAF5EC]',
    fillet: 'border-[#89917A]/50',
    shadow:
      'shadow-[0_18px_36px_-14px_rgba(40,56,45,0.3),0_4px_12px_-4px_rgba(40,56,45,0.16)]',
  },
};

/**
 * Museum-grade physical frame whose dimensions wrap snugly around the painting's exact
 * orientation and aspect ratio, preserving uncropped artwork and ~86-90% inner frame fill.
 */
export const ArtworkFrame: React.FC<ArtworkFrameProps> = ({
  src,
  alt,
  frameStyle = 'classic_espresso',
  imageWidth,
  imageHeight,
  loading = 'lazy',
  fetchPriority = 'auto',
  sizes,
  className = '',
  matPaddingClassName = 'p-2 sm:p-2.5',
  maxImageClassName = '',
  interactiveHover = false,
}) => {
  const palette = FRAME_PALETTES[frameStyle] ?? FRAME_PALETTES.classic_espresso;
  const aspectStyle =
    imageWidth && imageHeight && imageWidth > 0 && imageHeight > 0
      ? { aspectRatio: `${imageWidth} / ${imageHeight}` }
      : undefined;

  return (
    <div className="w-full flex justify-center">
      <div
        className={`relative inline-block max-w-full w-fit border-[5px] sm:border-[7px] ${palette.outerFrame} ${palette.outerBevel} ${palette.shadow} rounded-[2px] transition-shadow duration-300 ${
          interactiveHover
            ? 'group-hover:shadow-[0_26px_48px_-14px_rgba(58,40,31,0.38),0_8px_20px_-6px_rgba(58,40,31,0.2)]'
            : ''
        } ${className}`}
      >
        {/* Proportionally balanced 4-5% archival mount board */}
        <div
          className={`${palette.mat} ${matPaddingClassName} shadow-[inset_0_1px_4px_rgba(58,40,31,0.12)]`}
        >
          {/* Thin recessed bevel fillet hugging artwork cleanly */}
          <div className={`relative border ${palette.fillet} bg-white p-[1px] shadow-[inset_0_1px_3px_rgba(58,40,31,0.14)] overflow-hidden`}>
            <img
              src={src}
              alt={alt}
              width={imageWidth ?? undefined}
              height={imageHeight ?? undefined}
              loading={loading}
              {...(fetchPriority !== 'auto'
                ? ({ fetchpriority: fetchPriority } as Record<string, string>)
                : {})}
              sizes={sizes}
              style={aspectStyle}
              className={`block w-auto max-w-full h-auto object-contain select-none ${maxImageClassName}`}
              draggable={false}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.03] to-white/[0.12]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
