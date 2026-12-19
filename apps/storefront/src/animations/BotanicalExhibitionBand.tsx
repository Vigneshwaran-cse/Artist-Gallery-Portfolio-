import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

interface BotanicalExhibitionBandProps {
  children: (artworkParallaxStyle: { y: unknown }) => React.ReactNode;
  className?: string;
}

const DesktopBotanicalBand: React.FC<BotanicalExhibitionBandProps> = ({
  children,
  className = '',
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
    layoutEffect: false,
  });

  const backgroundColor = useTransform(
    scrollYProgress,
    [0, 0.35, 0.7, 1],
    [
      'rgba(239, 225, 208, 0.32)',
      'rgba(234, 217, 198, 0.65)',
      'rgba(229, 209, 187, 0.72)',
      'rgba(239, 225, 208, 0.35)',
    ],
  );

  const leftStemY = useTransform(scrollYProgress, [0, 1], [-18, 18]);
  const rightStemY = useTransform(scrollYProgress, [0, 1], [16, -16]);
  const artworkY = useTransform(scrollYProgress, [0, 1], [-12, 12]);

  return (
    <motion.section
      ref={sectionRef}
      style={{ backgroundColor }}
      className={`relative overflow-hidden py-16 sm:py-24 border-y border-[#704638]/12 ${className}`}
    >
      <motion.svg
        aria-hidden="true"
        style={{ y: leftStemY }}
        viewBox="0 0 180 340"
        fill="none"
        className="pointer-events-none absolute -left-8 top-10 h-64 sm:h-80 w-auto text-[#704638]/[0.09]"
      >
        <path
          d="M45 330C55 240 82 175 95 45M95 140C65 130 42 104 35 74C68 72 90 98 95 140ZM90 215C120 205 144 182 152 150C119 149 98 173 90 215ZM95 45C84 22 96 8 96 8C96 8 108 22 95 45Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>

      <motion.svg
        aria-hidden="true"
        style={{ y: rightStemY }}
        viewBox="0 0 180 340"
        fill="none"
        className="pointer-events-none absolute -right-10 bottom-6 h-60 sm:h-76 w-auto text-[#89917A]/[0.14]"
      >
        <path
          d="M130 325C120 235 96 175 84 48M84 150C114 140 138 115 146 84C112 82 90 108 84 150ZM89 220C58 212 35 186 28 156C61 155 82 178 89 220Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>

      <div className="relative z-10">{children({ y: artworkY })}</div>
    </motion.section>
  );
};

export const BotanicalExhibitionBand: React.FC<BotanicalExhibitionBandProps> = ({
  children,
  className = '',
}) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();

  if (isMobile || prefersReducedMotion) {
    return (
      <section
        style={{ backgroundColor: 'rgba(234, 217, 198, 0.52)' }}
        className={`relative overflow-hidden py-10 sm:py-24 border-y border-[#704638]/12 ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 180 340"
          fill="none"
          className="pointer-events-none absolute -left-8 top-8 h-48 w-auto text-[#704638]/[0.07]"
        >
          <path
            d="M45 330C55 240 82 175 95 45M95 140C65 130 42 104 35 74C68 72 90 98 95 140ZM90 215C120 205 144 182 152 150C119 149 98 173 90 215ZM95 45C84 22 96 8 96 8C96 8 108 22 95 45Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="relative z-10">{children({ y: 0 })}</div>
      </section>
    );
  }

  return <DesktopBotanicalBand className={className}>{children}</DesktopBotanicalBand>;
};
