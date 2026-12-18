import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { ArrowRight, Layers, Palette, Sparkles } from 'lucide-react';
import type { ArtworkWithDetails, StudioCopyContent } from '@atelier/shared-types';
import { BotanicalDivider, StudioSpinner } from '@atelier/shared-ui';
import { getArtworkImageSrc, isStorefrontConfigured } from '../lib/supabase';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { ExhibitionFrame } from './ExhibitionFrame';
import { FloatingPetalsOverlay } from './FloatingPetalsOverlay';
import { MagneticButton } from './MagneticButton';

gsap.registerPlugin(ScrollTrigger);

interface HeroExperienceProps {
  studioCopy?: StudioCopyContent;
  featuredArtworks: ArtworkWithDetails[];
  totalPublishedCount: number;
  isLoading: boolean;
  onSelectArtwork: (artwork: ArtworkWithDetails) => void;
}

function renderEditorialHeadline(text: string): React.ReactNode {
  const lines = text.split('\n').filter(Boolean);
  if (lines.length >= 2) {
    return (
      <>
        <span className="block">{lines.slice(0, -1).join(' ')}</span>
        <span className="block italic text-[#A85F48] font-normal mt-0.5">
          {lines[lines.length - 1]}
        </span>
      </>
    );
  }
  const words = text.trim().split(/\s+/);
  if (words.length > 4) {
    const lead = words.slice(0, -2).join(' ');
    const emphasis = words.slice(-2).join(' ');
    return (
      <>
        {lead} <span className="italic text-[#A85F48] font-normal">{emphasis}</span>
      </>
    );
  }
  return text;
}

/**
 * Sunlit cream plaster gallery hero flowing continuously into the gallery below,
 * featuring foreground 2.5D cursor depth, subtle ScrollTrigger elevation, hanging vines,
 * and low-density drifting petals.
 */
export const HeroExperience: React.FC<HeroExperienceProps> = ({
  studioCopy,
  featuredArtworks,
  totalPublishedCount,
  isLoading,
  onSelectArtwork,
}) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const sectionRef = useRef<HTMLElement | null>(null);
  const heroWallParallaxRef = useRef<HTMLDivElement | null>(null);
  const [cursorDepth, setCursorDepth] = useState({ x: 0, y: 0 });

  const enableDepth = !isMobile && !prefersReducedMotion;
  const heroPrimary = featuredArtworks[0] ?? null;
  const heroLeftWall = featuredArtworks[1] ?? null;
  const heroRightWall = featuredArtworks[2] ?? null;

  useEffect(() => {
    if (!enableDepth || !sectionRef.current || !heroWallParallaxRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(heroWallParallaxRef.current, {
        y: -22,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [enableDepth]);

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!enableDepth || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    setCursorDepth({
      x: Math.max(-1, Math.min(1, normX * 2)),
      y: Math.max(-1, Math.min(1, normY * 2)),
    });
  };

  const displayHeadline =
    studioCopy?.hero_headline ?? "Art is more than what you see.\nIt's what you feel.";

  return (
    <section
      ref={sectionRef}
      onMouseMove={handlePointerMove}
      onMouseLeave={() => setCursorDepth({ x: 0, y: 0 })}
      className="relative overflow-hidden pt-10 pb-10 sm:pt-16 sm:pb-14 -mt-[64px] sm:-mt-[76px]"
    >
      {/* Layer 1 & 2: Supplied Sunlit Plaster + Vines Wallpaper Seamlessly Blended */}
      <motion.div
        aria-hidden="true"
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.75 }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div
          className={`absolute inset-0 bg-cover bg-center bg-no-repeat ${
            prefersReducedMotion ? '' : 'animate-plaster-drift'
          }`}
          style={{ backgroundImage: "url('/brand/hero-sunlit-vines.webp')" }}
        />
        {/* Soft left contrast veil so typography reads crisply over window beam */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_76%_at_24%_52%,rgba(247,236,222,0.78)_0%,rgba(244,230,213,0.28)_55%,transparent_84%)]" />
        {/* Seamless blend from Hero wall into translucent gallery stream below */}
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#EFE1D0]/65" />
      </motion.div>

      <FloatingPetalsOverlay />

      <div className="studio-container relative z-10 pt-[64px] sm:pt-[76px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Typography & Actions */}
          <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.55, delay: 0.1 }}
              className="flex items-center gap-3"
            >
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A85F48] font-medium">
                {studioCopy?.hero_eyebrow ?? 'Atelier Noire Studio'}
              </p>
              <span className="h-px w-8 bg-[#A85F48]/50" aria-hidden="true" />
            </motion.div>

            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.72,
                delay: 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="font-serif text-4xl sm:text-5xl lg:text-[3.75rem] font-medium text-[#3A281F] leading-[1.06]"
            >
              {renderEditorialHeadline(displayHeadline)}
            </motion.h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.65,
                delay: 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="text-base sm:text-lg text-[#54362B] leading-relaxed max-w-xl whitespace-pre-line"
            >
              {studioCopy?.hero_subheadline ??
                'Every piece has a story, every stroke holds an emotion. Discover a collection of handmade drawings, portraits and illustrations, created with passion and imagination.'}
            </motion.p>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.6, delay: 0.42 }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <MagneticButton to="/gallery" variant="primary">
                Explore the Gallery <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <MagneticButton to="/commissions" variant="glass">
                Request Custom Artwork
              </MagneticButton>
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.6, delay: 0.52 }}
              className="pt-4 grid grid-cols-3 gap-3 sm:gap-5 max-w-md border-t border-[#704638]/18"
            >
              <div className="flex items-start gap-2 pt-3">
                <Palette className="h-4 w-4 text-[#A85F48] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-serif text-base sm:text-lg font-medium text-[#3A281F] leading-none">
                    {totalPublishedCount > 0 ? `${totalPublishedCount}+` : 'Original'}
                  </p>
                  <p className="text-[11px] text-[#54362B] mt-1">Handmade Art</p>
                </div>
              </div>
              <div className="flex items-start gap-2 pt-3">
                <Layers className="h-4 w-4 text-[#A85F48] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-serif text-base sm:text-lg font-medium text-[#3A281F] leading-none">
                    Diverse
                  </p>
                  <p className="text-[11px] text-[#54362B] mt-1">Art Styles</p>
                </div>
              </div>
              <div className="flex items-start gap-2 pt-3">
                <Sparkles className="h-4 w-4 text-[#A85F48] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-serif text-base sm:text-lg font-medium text-[#3A281F] leading-none">
                    Custom
                  </p>
                  <p className="text-[11px] text-[#54362B] mt-1">Artwork Requests</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Layer 4: Sunlit Gallery Alcove Frames (#1 Priority Artwork Lead) */}
          <div ref={heroWallParallaxRef} className="lg:col-span-6 order-1 lg:order-2 flex justify-center">
            {isLoading && featuredArtworks.length === 0 ? (
              <StudioSpinner label="Opening gallery wall" />
            ) : heroPrimary ? (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.85,
                  delay: 0.24,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative w-full max-w-[540px] py-3 sm:py-5 perspective-gallery"
              >
                {/* Soft Architectural Gallery Arch behind center frame */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none hidden sm:block absolute inset-x-14 top-0 bottom-6 rounded-t-full bg-gradient-to-b from-white/35 via-[#F7EBDD]/20 to-transparent border-t border-x border-white/45"
                />

                <div className="relative flex items-center justify-center">
                  {/* Lead Foreground Framed Artwork (First in DOM & Visual Hierarchy) */}
                  <motion.div
                    animate={
                      enableDepth
                        ? {
                            x: cursorDepth.x * 11,
                            y: cursorDepth.y * 8,
                            rotateY: -3 + cursorDepth.x * 3.5,
                            rotateX: -cursorDepth.y * 2.5,
                          }
                        : undefined
                    }
                    transition={{ type: 'spring', stiffness: 150, damping: 20 }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="relative z-20 w-full max-w-[345px] sm:max-w-[375px]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectArtwork(heroPrimary)}
                      aria-label={`Inspect ${heroPrimary.title}`}
                      className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
                    >
                      <ExhibitionFrame
                        src={getArtworkImageSrc(
                          heroPrimary.preview_image_path || heroPrimary.original_image_path,
                        )}
                        alt={heroPrimary.alt_text || heroPrimary.title}
                        frameStyle={heroPrimary.frame_style}
                        imageWidth={heroPrimary.image_width}
                        imageHeight={heroPrimary.image_height}
                        loading="eager"
                        fetchPriority="high"
                        maxHeightPx={420}
                        hovered
                        scaleOnHover={enableDepth}
                      />

                      <div className="mt-4 flex items-baseline justify-between gap-2 px-1">
                        <span className="font-serif text-xl sm:text-2xl text-[#3A281F] group-hover:text-[#A85F48] transition-colors truncate">
                          {heroPrimary.title}
                        </span>
                        <span className="text-[11px] uppercase tracking-[0.12em] text-[#54362B] shrink-0">
                          {heroPrimary.category?.name || 'Handmade Art'}
                        </span>
                      </div>
                    </button>
                  </motion.div>

                  {/* Recessed Left Depth Frame */}
                  {heroLeftWall && (
                    <motion.div
                      animate={
                        enableDepth
                          ? {
                              x: cursorDepth.x * -10,
                              y: cursorDepth.y * -7,
                              rotateY: 6 + cursorDepth.x * 2,
                            }
                          : undefined
                      }
                      transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                      className="hidden sm:block absolute -left-2 lg:-left-3 top-6 w-[36%] z-10 opacity-92"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectArtwork(heroLeftWall)}
                        aria-label={`Inspect ${heroLeftWall.title}`}
                        className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
                      >
                        <ExhibitionFrame
                          src={getArtworkImageSrc(
                            heroLeftWall.preview_image_path || heroLeftWall.original_image_path,
                          )}
                          alt={heroLeftWall.alt_text || heroLeftWall.title}
                          frameStyle={heroLeftWall.frame_style}
                          imageWidth={heroLeftWall.image_width}
                          imageHeight={heroLeftWall.image_height}
                          loading="eager"
                          maxHeightPx={195}
                        />
                      </button>
                    </motion.div>
                  )}

                  {/* Recessed Right Depth Frame */}
                  {heroRightWall && (
                    <motion.div
                      animate={
                        enableDepth
                          ? {
                              x: cursorDepth.x * -12,
                              y: cursorDepth.y * 8,
                              rotateY: -6 + cursorDepth.x * 2,
                            }
                          : undefined
                      }
                      transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                      className="hidden sm:block absolute -right-2 lg:-right-3 bottom-10 w-[34%] z-10 opacity-92"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectArtwork(heroRightWall)}
                        aria-label={`Inspect ${heroRightWall.title}`}
                        className="group block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
                      >
                        <ExhibitionFrame
                          src={getArtworkImageSrc(
                            heroRightWall.preview_image_path || heroRightWall.original_image_path,
                          )}
                          alt={heroRightWall.alt_text || heroRightWall.title}
                          frameStyle={heroRightWall.frame_style}
                          imageWidth={heroRightWall.image_width}
                          imageHeight={heroRightWall.image_height}
                          loading="eager"
                          maxHeightPx={185}
                        />
                      </button>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ) : (
              <div className="w-full max-w-[430px] studio-glass p-8 text-center rounded-xl">
                <BotanicalDivider className="mb-4" />
                <p className="font-serif text-2xl text-[#3A281F] mb-2">
                  New Works Arriving Soon
                </p>
                <p className="text-sm text-[#54362B] leading-relaxed">
                  {isStorefrontConfigured
                    ? 'The artist is preparing handmade drawings and portraits for public view.'
                    : 'Studio catalog awaiting connection settings.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Scroll Indicator Pill Matching Reference Capsule */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.7, delay: 0.7 }}
          className="mt-6 sm:mt-8 flex justify-center"
        >
          <a
            href="#featured-collection"
            aria-label="Scroll to Featured Collection"
            className="inline-flex flex-col items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#54362B] hover:text-[#A85F48] transition-colors"
          >
            <span className="inline-flex h-7 w-4 items-start justify-center rounded-full border border-[#704638]/55 pt-1.5">
              <span className="h-1.5 w-0.5 rounded-full bg-[#704638]" />
            </span>
            <span>Scroll</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
};
