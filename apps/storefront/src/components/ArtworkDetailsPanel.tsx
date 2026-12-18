import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  ARTWORK_TYPE_LABELS,
  formatArtworkPrice,
  type ArtworkWithDetails,
  type SupportedCurrency,
} from '@atelier/shared-types';
import { AvailabilityBadge, StudioButton } from '@atelier/shared-ui';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { MagneticButton } from './MagneticButton';

interface ArtworkDetailsPanelProps {
  artwork: ArtworkWithDetails;
  currency: SupportedCurrency;
  onRequestPurchase: (artwork: ArtworkWithDetails) => void;
  onNavigateFullPage?: () => void;
}

/**
 * Staggered curatorial details panel inside the interactive exhibition viewer.
 */
export const ArtworkDetailsPanel: React.FC<ArtworkDetailsPanelProps> = ({
  artwork,
  currency,
  onRequestPurchase,
  onNavigateFullPage,
}) => {
  const { prefersReducedMotion } = useResponsiveExhibition();

  const isUnavailableForOrder =
    artwork.availability === 'sold' ||
    artwork.availability === 'reserved' ||
    artwork.availability === 'needs_confirmation';

  const displayArtistCredit =
    artwork.artist_credit && !/no clearly legible.*signature/i.test(artwork.artist_credit)
      ? artwork.artist_credit
      : 'Atelier Noire Studio';

  const reveal = (index: number) =>
    prefersReducedMotion
      ? undefined
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.42, delay: 0.08 + index * 0.06, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <div className="space-y-5">
      <motion.div {...reveal(0)} className="flex flex-wrap items-center gap-2.5">
        {artwork.category && (
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#A85F48] font-medium">
            {artwork.category.name}
          </span>
        )}
        <AvailabilityBadge availability={artwork.availability} />
      </motion.div>

      <motion.h2
        {...reveal(1)}
        className="font-serif text-3xl sm:text-4xl font-medium text-[#3A281F] leading-tight"
      >
        {artwork.title}
      </motion.h2>

      <motion.p {...reveal(2)} className="font-serif text-2xl text-[#704638]">
        {formatArtworkPrice(artwork.price, artwork.price_on_request, currency)}
      </motion.p>

      {artwork.description && (
        <motion.p
          {...reveal(3)}
          className="text-sm text-[#3A281F]/90 leading-relaxed whitespace-pre-line"
        >
          {artwork.description}
        </motion.p>
      )}

      <motion.dl
        {...reveal(4)}
        className="grid grid-cols-2 gap-x-4 gap-y-3 pt-4 border-t border-[#704638]/15 text-xs"
      >
        {artwork.medium && (
          <div>
            <dt className="uppercase tracking-[0.12em] text-[#704638]">Medium</dt>
            <dd className="mt-0.5 text-sm text-[#3A281F]">{artwork.medium}</dd>
          </div>
        )}
        {artwork.dimensions && (
          <div>
            <dt className="uppercase tracking-[0.12em] text-[#704638]">Dimensions</dt>
            <dd className="mt-0.5 text-sm text-[#3A281F]">{artwork.dimensions}</dd>
          </div>
        )}
        <div>
          <dt className="uppercase tracking-[0.12em] text-[#704638]">Edition</dt>
          <dd className="mt-0.5 text-sm text-[#3A281F]">
            {ARTWORK_TYPE_LABELS[artwork.artwork_type]}
          </dd>
        </div>
        <div>
          <dt className="uppercase tracking-[0.12em] text-[#704638]">Artist</dt>
          <dd className="mt-0.5 text-sm text-[#3A281F]">{displayArtistCredit}</dd>
        </div>
      </motion.dl>

      <motion.div
        {...reveal(5)}
        className="pt-3 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center"
      >
        {isUnavailableForOrder ? (
          <StudioButton variant="primary" disabled className="flex-1 whitespace-nowrap">
            {artwork.availability === 'sold'
              ? 'Collected'
              : artwork.availability === 'reserved'
                ? 'Currently Reserved'
                : 'Enquire to Purchase'}
          </StudioButton>
        ) : (
          <MagneticButton
            variant="primary"
            onClick={() => onRequestPurchase(artwork)}
            className="w-full sm:w-auto sm:flex-1 whitespace-nowrap"
          >
            Enquire to Purchase
          </MagneticButton>
        )}

        <Link
          to={`/artwork/${artwork.slug}`}
          onClick={onNavigateFullPage}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 border border-[#704638]/35 text-[#3A281F] hover:bg-[#F3EBDD] text-xs uppercase tracking-[0.12em] rounded-full transition-colors min-h-[46px] whitespace-nowrap shrink-0"
        >
          Full Page <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </motion.div>
    </div>
  );
};
