import React, { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AtelierLogo, BotanicalDivider, InstagramLink } from '@atelier/shared-ui';
import { useStudioAuth } from '../context/StudioAuthContext';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { CursorLight } from '../components/CursorLight';
import { ScrollProgress } from '../components/ScrollProgress';
import { GlassNavigation, STOREFRONT_NAV_ITEMS } from '../components/GlassNavigation';

gsap.registerPlugin(ScrollTrigger);

/**
 * Storefront layout providing the 4-layer depth architecture:
 * Layer 1: Slow scroll-scrubbed sunlit cream plaster wall backdrop
 * Layer 2: Ambient sunlit leaf shadow wash drifting slightly faster
 * Layers 3-4: Page sections, foreground exhibition frames, and floating glass nav
 */
export const StorefrontLayout: React.FC = () => {
  const { isAuthenticated } = useStudioAuth();
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const location = useLocation();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const plasterLayerRef = useRef<HTMLDivElement | null>(null);
  const lightWashRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || isMobile || !wrapperRef.current || !plasterLayerRef.current) return;

    const ctx = gsap.context(() => {
      // Layer 1: Ultra-slow background plaster parallax
      gsap.to(plasterLayerRef.current, {
        yPercent: -5,
        ease: 'none',
        scrollTrigger: {
          trigger: wrapperRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.2,
        },
      });

      // Layer 2: Gentle sunlight/shadow drift layer at distinct intermediate speed
      if (lightWashRef.current) {
        gsap.to(lightWashRef.current, {
          yPercent: -10,
          ease: 'none',
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.9,
          },
        });
      }
    }, wrapperRef);

    return () => ctx.revert();
  }, [prefersReducedMotion, isMobile]);

  return (
    <div ref={wrapperRef} className="relative min-h-screen flex flex-col bg-[#F5E6D2] text-[#382419]">
      {/* Layer 1: Textured Parchment Paper Wall & Soft Warm Sunlight */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          ref={plasterLayerRef}
          className="absolute -inset-[6%] studio-plaster-wall opacity-95 will-change-transform"
        />
        <div className="absolute inset-0 studio-paper-grain opacity-85" />
        {/* Layer 2: Subtle golden window light wash */}
        <div
          ref={lightWashRef}
          className="absolute -inset-[10%] bg-[radial-gradient(58%_48%_at_76%_16%,rgba(248,239,223,0.42)_0%,transparent_72%),radial-gradient(48%_44%_at_18%_62%,rgba(216,169,154,0.16)_0%,transparent_74%)] will-change-transform"
        />
      </div>

      <ScrollProgress />
      <CursorLight />

      {/* Layer 4: Floating Liquid-Glass Navigation */}
      <GlassNavigation />

      {/* Layers 3-4: Exhibition Content */}
      <main className="relative z-10 flex-1 -mt-[64px] sm:-mt-[76px] pt-[64px] sm:pt-[76px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14, filter: 'blur(5px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Editorial Footer */}
      <footer className="relative z-10 bg-[#28382D] text-[#F7F1E8] border-t border-[#704638]/20">
        <div className="studio-container py-10 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
            <div className="md:col-span-5 space-y-5">
              <Link to="/" className="inline-block">
                <AtelierLogo variant="plaque" size="md" />
              </Link>
              <div className="space-y-2 max-w-sm">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D8B6A5]">
                  Atelier Noire
                </p>
                <p className="font-serif text-xl text-[#F7F1E8] leading-snug">
                  Art made with passion. Created to be remembered.
                </p>
                <div className="pt-1">
                  <InstagramLink
                    variant="footer"
                    label="Follow the artist on Instagram."
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#D8B6A5]">
                Navigate
              </p>
              <ul className="space-y-2 text-sm text-[#F7F1E8]/90">
                {STOREFRONT_NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="hover:text-[#D8B6A5] transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#D8B6A5]">
                Collector Access
              </p>
              <ul className="space-y-2.5 text-sm text-[#F7F1E8]/90">
                <li>
                  <Link to="/commissions" className="hover:text-[#D8B6A5] transition-colors">
                    Request Your Custom Artwork
                  </Link>
                </li>
                <li>
                  <Link
                    to={isAuthenticated ? '/account' : '/auth'}
                    className="hover:text-[#D8B6A5] transition-colors"
                  >
                    {isAuthenticated ? 'My Requests & Profile' : 'Collector Sign In'}
                  </Link>
                </li>
              </ul>
              <p className="pt-2 text-xs text-[#E9DCCE]/75 leading-relaxed">
                Every enquiry and custom request is reviewed personally by the artist before
                confirmation.
              </p>
            </div>
          </div>

          <BotanicalDivider className="my-10 opacity-40" />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#E9DCCE]/75">
            <p>© {new Date().getFullYear()} Atelier Noire. All artwork rights reserved.</p>
            <p>Art made with passion. Created to be remembered.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
