import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ArtworkWithDetails, SupportedCurrency } from '@atelier/shared-types';
import { getArtworkImageSrc } from '../lib/supabase';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { ArtworkDetailsPanel } from './ArtworkDetailsPanel';
import { ExhibitionFrame } from './ExhibitionFrame';

export interface ArtworkViewerProps {
  artwork: ArtworkWithDetails | null;
  artworks?: ArtworkWithDetails[];
  currency: SupportedCurrency;
  onClose: () => void;
  onSelectArtwork?: (artwork: ArtworkWithDetails) => void;
  onRequestPurchase: (artwork: ArtworkWithDetails) => void;
}

/**
 * Cinematic exhibition viewer expanding selected framed artwork forward over dimmed
 * architectural backdrop with keyboard support, prev/next glide, and staggered dossier.
 */
export const ArtworkViewer: React.FC<ArtworkViewerProps> = ({
  artwork,
  artworks = [],
  currency,
  onClose,
  onSelectArtwork,
  onRequestPurchase,
}) => {
  const { prefersReducedMotion } = useResponsiveExhibition();
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPath(null);
  }, [artwork?.id]);

  const currentIndex =
    artwork && artworks.length > 1
      ? artworks.findIndex((item) => item.id === artwork.id)
      : -1;
  const hasPrevNext = currentIndex >= 0 && artworks.length > 1 && Boolean(onSelectArtwork);

  const handlePrev = useCallback(() => {
    if (!hasPrevNext || !onSelectArtwork) return;
    const prevIdx = (currentIndex - 1 + artworks.length) % artworks.length;
    onSelectArtwork(artworks[prevIdx]!);
  }, [hasPrevNext, onSelectArtwork, currentIndex, artworks]);

  const handleNext = useCallback(() => {
    if (!hasPrevNext || !onSelectArtwork) return;
    const nextIdx = (currentIndex + 1) % artworks.length;
    onSelectArtwork(artworks[nextIdx]!);
  }, [hasPrevNext, onSelectArtwork, currentIndex, artworks]);

  useEffect(() => {
    if (!artwork) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [artwork, onClose, handlePrev, handleNext]);

  const primaryPath = artwork
    ? artwork.preview_image_path || artwork.original_image_path || ''
    : '';

  const galleryPaths = artwork
    ? Array.from(
        new Set(
          [
            primaryPath,
            ...(artwork.additional_images ?? [])
              .filter((img) => img.image_role === 'detail' || img.is_approved)
              .map((img) => img.storage_path),
          ].filter(Boolean),
        ),
      )
    : [];

  const activeImageSrc = artwork ? getArtworkImageSrc(selectedPath || primaryPath) : '';

  return (
    <AnimatePresence>
      {artwork && (
        <motion.div
          key="exhibition-viewer-backdrop"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.28 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#221610]/82 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={artwork.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.91, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.94 }}
            transition={{
              type: 'spring',
              stiffness: 270,
              damping: 26,
              duration: prefersReducedMotion ? 0 : undefined,
            }}
            className="relative w-full max-w-5xl max-h-[94vh] overflow-y-auto bg-[#FBF6EE]/96 text-[#3A281F] border border-white/75 rounded-2xl shadow-[0_40px_90px_-18px_rgba(18,11,7,0.68)]"
          >
            {/* Top Navigation Bar */}
            <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-8 py-3.5 bg-[#FBF6EE]/90 backdrop-blur-md border-b border-[#704638]/12">
              <div className="flex items-center gap-2">
                {hasPrevNext && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous artwork in viewer"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#704638]/25 bg-[#F3EBDD]/90 text-[#3A281F] hover:border-[#A85F48] hover:text-[#A85F48] transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next artwork in viewer"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#704638]/25 bg-[#F3EBDD]/90 text-[#3A281F] hover:border-[#A85F48] hover:text-[#A85F48] transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#704638] ml-1.5">
                      {currentIndex + 1} / {artworks.length}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close artwork viewer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#704638]/25 bg-[#F7F1E8] text-[#3A281F] hover:bg-[#E9DCCE] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 p-5 sm:p-8 lg:p-10 items-center">
              {/* Complete Framed Artwork Expanding on Selection */}
              <div className="lg:col-span-7 flex flex-col items-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={artwork.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full max-w-[490px]"
                  >
                    <ExhibitionFrame
                      src={activeImageSrc}
                      alt={artwork.alt_text || artwork.title}
                      frameStyle={artwork.frame_style}
                      imageWidth={selectedPath ? undefined : artwork.image_width}
                      imageHeight={selectedPath ? undefined : artwork.image_height}
                      loading="eager"
                      maxHeightPx={520}
                      maxImageClassName="max-h-[58vh]"
                      hovered
                    />
                  </motion.div>
                </AnimatePresence>

                {galleryPaths.length > 1 && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    {galleryPaths.map((path, idx) => {
                      const active = (selectedPath ?? primaryPath) === path;
                      return (
                        <button
                          key={`${path}-${idx}`}
                          type="button"
                          onClick={() => setSelectedPath(path)}
                          className={`h-14 w-14 p-1 bg-white border rounded-[2px] transition-all ${
                            active
                              ? 'border-[#A85F48] ring-1 ring-[#A85F48]'
                              : 'border-[#704638]/25 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={getArtworkImageSrc(path)}
                            alt={`${artwork.title} view ${idx + 1}`}
                            className="w-full h-full object-contain"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Staggered Curatorial Panel */}
              <div className="lg:col-span-5">
                <ArtworkDetailsPanel
                  key={`panel-${artwork.id}`}
                  artwork={artwork}
                  currency={currency}
                  onRequestPurchase={onRequestPurchase}
                  onNavigateFullPage={onClose}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
