import React, { useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

interface PetalSpriteConfig {
  id: number;
  src: string;
  left: string;
  top: string;
  mobileLeft?: string;
  mobileTop?: string;
  sizeDesktop: number;
  sizeMobile: number;
  depthFactor: number;
  driftX: number;
  driftY: number;
  startRotate: number;
  rotateSweep: number;
  duration: number;
  delay: number;
  opacityRange: [number, number];
  blurPx: number;
  showOnMobile: boolean;
  scope: 'hero' | 'featured';
}

const PETAL_SPRITES: PetalSpriteConfig[] = [
  // Hero peripheral floating petals entering gently from outer edge/top
  {
    id: 1,
    src: '/images/petals/petal-1.webp',
    left: '44%',
    top: '18%',
    mobileLeft: '90%',
    mobileTop: '36%',
    sizeDesktop: 26,
    sizeMobile: 19,
    depthFactor: 24,
    driftX: 28,
    driftY: 42,
    startRotate: -16,
    rotateSweep: 32,
    duration: 14.5,
    delay: 0.2,
    opacityRange: [0.54, 0.82],
    blurPx: 0.4,
    showOnMobile: true,
    scope: 'hero',
  },
  {
    id: 2,
    src: '/images/petals/petal-2.webp',
    left: '91%',
    top: '54%',
    mobileLeft: '88%',
    mobileTop: '68%',
    sizeDesktop: 31,
    sizeMobile: 20,
    depthFactor: -30,
    driftX: -24,
    driftY: 46,
    startRotate: 28,
    rotateSweep: -36,
    duration: 16.2,
    delay: 1.3,
    opacityRange: [0.58, 0.85],
    blurPx: 0,
    showOnMobile: true,
    scope: 'hero',
  },
  {
    id: 3,
    src: '/images/petals/petal-3.webp',
    left: '47%',
    top: '76%',
    mobileLeft: '6%',
    mobileTop: '72%',
    sizeDesktop: 22,
    sizeMobile: 16,
    depthFactor: 18,
    driftX: 22,
    driftY: 32,
    startRotate: 12,
    rotateSweep: 24,
    duration: 13.0,
    delay: 2.0,
    opacityRange: [0.46, 0.74],
    blurPx: 0.8,
    showOnMobile: true,
    scope: 'hero',
  },
  {
    id: 4,
    src: '/images/petals/petal-4.webp',
    left: '94%',
    top: '36%',
    sizeDesktop: 24,
    sizeMobile: 18,
    depthFactor: -20,
    driftX: -20,
    driftY: 36,
    startRotate: -24,
    rotateSweep: 28,
    duration: 15.0,
    delay: 0.8,
    opacityRange: [0.48, 0.78],
    blurPx: 0.7,
    showOnMobile: false,
    scope: 'hero',
  },

  // Featured desk exhibition perimeter petals
  {
    id: 5,
    src: '/images/petals/petal-2.webp',
    left: '21%',
    top: '22%',
    mobileLeft: '7%',
    mobileTop: '22%',
    sizeDesktop: 24,
    sizeMobile: 16,
    depthFactor: 22,
    driftX: 22,
    driftY: 36,
    startRotate: -20,
    rotateSweep: 28,
    duration: 14.0,
    delay: 0.4,
    opacityRange: [0.46, 0.75],
    blurPx: 0.5,
    showOnMobile: true,
    scope: 'featured',
  },
  {
    id: 6,
    src: '/images/petals/petal-1.webp',
    left: '77%',
    top: '44%',
    mobileLeft: '90%',
    mobileTop: '24%',
    sizeDesktop: 27,
    sizeMobile: 17,
    depthFactor: -24,
    driftX: -20,
    driftY: 40,
    startRotate: 16,
    rotateSweep: -30,
    duration: 15.5,
    delay: 1.6,
    opacityRange: [0.5, 0.78],
    blurPx: 0.3,
    showOnMobile: true,
    scope: 'featured',
  },
  {
    id: 7,
    src: '/images/petals/petal-4.webp',
    left: '24%',
    top: '78%',
    sizeDesktop: 21,
    sizeMobile: 15,
    depthFactor: 16,
    driftX: 18,
    driftY: 28,
    startRotate: 32,
    rotateSweep: -22,
    duration: 12.6,
    delay: 2.2,
    opacityRange: [0.42, 0.68],
    blurPx: 0.9,
    showOnMobile: false,
    scope: 'featured',
  },
];

interface RosePetalNodeProps {
  petal: PetalSpriteConfig;
  isMobile: boolean;
  scrollY?: ReturnType<typeof useScroll>['scrollY'];
}

const RosePetalScrollShiftNode: React.FC<{
  petal: PetalSpriteConfig;
  scrollY: ReturnType<typeof useScroll>['scrollY'];
  children: React.ReactNode;
}> = ({ petal, scrollY, children }) => {
  const scrollShiftY = useTransform(scrollY, [0, 1400], [0, petal.depthFactor]);

  return (
    <motion.div
      style={{
        position: 'absolute',
        left: petal.left,
        top: petal.top,
        width: petal.sizeDesktop,
        height: petal.sizeDesktop,
        y: scrollShiftY,
        willChange: 'transform',
      }}
      initial={{ opacity: 0, y: -26, x: petal.driftX > 0 ? -18 : 18 }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.9, delay: petal.delay * 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
};

const RosePetalNode: React.FC<RosePetalNodeProps> = ({ petal, isMobile, scrollY }) => {
  const size = isMobile ? petal.sizeMobile : petal.sizeDesktop;

  const sprite = (
    <motion.div
      style={{
        width: '100%',
        height: '100%',
        backgroundImage: `url('${petal.src}')`,
        backgroundSize: 'contain',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
        filter: `${petal.blurPx > 0 ? `blur(${petal.blurPx}px) ` : ''}drop-shadow(0 6px 8px rgba(56, 36, 25, 0.16))`,
      }}
      initial={{
        opacity: petal.opacityRange[0],
        rotate: petal.startRotate,
        x: 0,
        y: 0,
      }}
      animate={{
        opacity: [petal.opacityRange[0], petal.opacityRange[1], petal.opacityRange[0]],
        x: [0, isMobile ? petal.driftX * 0.55 : petal.driftX, petal.driftX * 0.35, 0],
        y: [0, petal.driftY * 0.45, isMobile ? petal.driftY * 0.65 : petal.driftY, 0],
        rotate: [
          petal.startRotate,
          petal.startRotate + petal.rotateSweep,
          petal.startRotate - petal.rotateSweep * 0.35,
          petal.startRotate,
        ],
      }}
      transition={{
        duration: petal.duration * (isMobile ? 1.15 : 1),
        delay: petal.delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    />
  );

  if (!isMobile && scrollY) {
    return (
      <RosePetalScrollShiftNode petal={petal} scrollY={scrollY}>
        {sprite}
      </RosePetalScrollShiftNode>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: isMobile ? (petal.mobileLeft ?? petal.left) : petal.left,
        top: isMobile ? (petal.mobileTop ?? petal.top) : petal.top,
        width: size,
        height: size,
      }}
    >
      {sprite}
    </div>
  );
};

const DesktopPetalLayerInner: React.FC<{ petals: PetalSpriteConfig[] }> = ({ petals }) => {
  const { scrollY } = useScroll();
  return (
    <>
      {petals.map((petal) => (
        <RosePetalNode key={petal.id} petal={petal} isMobile={false} scrollY={scrollY} />
      ))}
    </>
  );
};

export interface RosePetalLayerProps {
  scope?: 'hero' | 'featured';
}

/**
 * Ambient photorealistic rose petals drifting softly through perimeter exhibition space
 * with non-synchronized paths, desktop scroll-depth parallax, lightweight mobile motion,
 * and automatic opt-out when tabs are hidden or `prefers-reduced-motion` is set.
 */
export const RosePetalLayer: React.FC<RosePetalLayerProps> = ({ scope = 'hero' }) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  if (prefersReducedMotion || tabHidden) return null;

  const scoped = PETAL_SPRITES.filter((p) => p.scope === scope);
  const visiblePetals = isMobile ? scoped.filter((p) => p.showOnMobile) : scoped;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden z-10"
    >
      {isMobile ? (
        visiblePetals.map((petal) => (
          <RosePetalNode key={petal.id} petal={petal} isMobile />
        ))
      ) : (
        <DesktopPetalLayerInner petals={visiblePetals} />
      )}
    </div>
  );
};
