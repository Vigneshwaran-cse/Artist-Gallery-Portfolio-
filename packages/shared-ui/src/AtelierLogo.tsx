import React from 'react';
import { BRAND_NAME } from '@atelier/shared-types';

export interface AtelierLogoProps {
  variant?: 'blend' | 'plaque';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  src?: string;
}

const SIZE_CLASSES: Record<NonNullable<AtelierLogoProps['size']>, string> = {
  sm: 'h-9 sm:h-10',
  md: 'h-11 sm:h-12',
  lg: 'h-14 sm:h-16',
  xl: 'h-16 sm:h-20',
};

export const AtelierLogo: React.FC<AtelierLogoProps> = ({
  variant = 'blend',
  size = 'md',
  className = '',
  src = '/brand/atelier-noire-logo.webp',
}) => {
  if (variant === 'plaque') {
    return (
      <span
        className={`inline-flex items-center justify-center bg-[#FDF5EA] px-3 py-1.5 border border-[#704638]/25 shadow-sm rounded-[2px] ${className}`}
      >
        <img
          src={src}
          alt={BRAND_NAME}
          width={720}
          height={240}
          loading="eager"
          decoding="sync"
          {...({ fetchpriority: 'high' } as Record<string, string>)}
          className={`${SIZE_CLASSES[size]} w-auto aspect-[3/1] object-contain select-none`}
          draggable={false}
        />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={BRAND_NAME}
      width={720}
      height={240}
      loading="eager"
      decoding="sync"
      {...({ fetchpriority: 'high' } as Record<string, string>)}
      className={`${SIZE_CLASSES[size]} w-auto aspect-[3/1] object-contain mix-blend-multiply select-none ${className}`}
      draggable={false}
    />
  );
};
