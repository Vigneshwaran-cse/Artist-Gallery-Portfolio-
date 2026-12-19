import React from 'react';
import { ARTIST_INSTAGRAM_URL } from '@atelier/shared-types';

export interface InstagramLinkProps {
  label?: string;
  variant?: 'footer' | 'editorial';
  className?: string;
}

export const InstagramLink: React.FC<InstagramLinkProps> = ({
  label = 'Follow on Instagram',
  variant = 'editorial',
  className = '',
}) => {
  const variantClass =
    variant === 'footer'
      ? 'text-[#E9DCCE]/90 hover:text-[#D8B6A5]'
      : 'text-[#3A281F] hover:text-[#A85F48]';

  return (
    <a
      href={ARTIST_INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} (opens in a new tab)`}
      className={`inline-flex items-center gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] rounded-[2px] ${variantClass} ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4 shrink-0"
      >
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.2" />
        <circle cx="12" cy="12" r="4.1" />
        <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
      </svg>
      <span>{label}</span>
    </a>
  );
};
