import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

gsap.registerPlugin(ScrollTrigger);

export interface SunlitArchBackgroundProps {
  /** Optional outer container ref for bounded scroll-linked architectural depth */
  sectionRef: React.RefObject<HTMLElement | null>;
}

/**
 * Architectural hero backdrop using the supplied warm sunlit plaster interior with
 * a sculpted rounded arch on the right and clear window-lit plaster on the left.
 * Bridges smoothly into the textured warm cream gallery flow below without repeating or stretching.
 */
export const SunlitArchBackground: React.FC<SunlitArchBackgroundProps> = ({ sectionRef }) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const backdropParallaxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || isMobile || !sectionRef.current || !backdropParallaxRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.to(backdropParallaxRef.current, {
        y: -18,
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
  }, [isMobile, prefersReducedMotion, sectionRef]);

  return (
    <motion.div
      aria-hidden="true"
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.7 }}
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {/* True-aspect sunlit plaster interior & sculpted arch — positioned to frame right artwork stack */}
      <div
        ref={backdropParallaxRef}
        className="absolute -inset-x-[1%] -top-[3%] -bottom-[5%] will-change-transform bg-cover bg-no-repeat bg-[72%_bottom] lg:bg-[78%_bottom]"
        style={{ backgroundImage: "url('/images/atelier-arch-background.png')" }}
      />

      {/* Gentle warm ivory atmospheric veil behind left typography only so heavy espresso headline stays razor-sharp */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_56%_76%_at_21%_50%,rgba(247,236,222,0.58)_0%,rgba(244,230,213,0.18)_58%,transparent_84%)]" />

      {/* Mobile vertical readability glaze */}
      <div className="lg:hidden absolute inset-0 bg-gradient-to-b from-transparent via-[#F5E7D7]/28 to-[#EFE1D0]/82" />

      {/* Seamless floor-to-plaster transition into the lower exhibition collections */}
      <div className="absolute inset-x-0 bottom-0 h-28 sm:h-36 bg-gradient-to-b from-transparent via-[#EFE1D0]/48 to-[#EFE1D0]/40" />
    </motion.div>
  );
};
