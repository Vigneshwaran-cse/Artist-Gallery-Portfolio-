import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

gsap.registerPlugin(ScrollTrigger);

export type AnimatedSectionMode =
  | 'stagger-children'
  | 'headline-reveal'
  | 'gentle-rise';

interface AnimatedSectionProps {
  children: React.ReactNode;
  mode?: AnimatedSectionMode;
  staggerSelector?: string;
  triggerKey?: string | number;
  className?: string;
  id?: string;
}

/**
 * Scroll-choreographed container using GSAP ScrollTrigger without hijacking native scroll.
 * Ensures elements already near/inside the viewport or updated dynamically remain visible.
 */
export const AnimatedSection: React.FC<AnimatedSectionProps> = ({
  children,
  mode = 'gentle-rise',
  staggerSelector = '[data-exhibition-stagger]',
  triggerKey,
  className = '',
  id,
}) => {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const { prefersReducedMotion } = useResponsiveExhibition();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const inViewNow = el.getBoundingClientRect().top < window.innerHeight * 0.92;

      if (mode === 'stagger-children') {
        const targets = el.querySelectorAll(staggerSelector);
        if (targets.length > 0) {
          gsap.fromTo(
            targets,
            { opacity: 0, y: 20, scale: 0.98 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.6,
              stagger: 0.06,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              ...(inViewNow
                ? {}
                : {
                    scrollTrigger: {
                      trigger: el,
                      start: 'top 90%',
                      once: true,
                    },
                  }),
            },
          );
          ScrollTrigger.refresh();
          return;
        }
      }

      gsap.fromTo(
        el,
        { opacity: 0, y: mode === 'headline-reveal' ? 20 : 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          ...(inViewNow
            ? {}
            : {
                scrollTrigger: {
                  trigger: el,
                  start: 'top 90%',
                  once: true,
                },
              }),
        },
      );
      ScrollTrigger.refresh();
    }, sectionRef);

    return () => ctx.revert();
  }, [mode, staggerSelector, triggerKey, prefersReducedMotion]);

  return (
    <div ref={sectionRef} id={id} className={className}>
      {children}
    </div>
  );
};
