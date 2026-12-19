import React, { useEffect, useRef } from 'react';
import { motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { useResponsiveExhibition } from '../../hooks/useResponsiveExhibition';
import type { StudioDecorSpec } from './decorManifest';

export interface StudioDecorPieceProps {
  spec: StudioDecorSpec;
}

interface MountedDecorPieceProps {
  spec: StudioDecorSpec;
  isMobile: boolean;
  isCompactStage: boolean;
  prefersReducedMotion: boolean;
}

/**
 * Desktop parallax wrapper isolated so `useScroll({ target })` never runs on hidden mobile elements
 * or mobile viewports (prevents Framer Motion target-ref warnings and reduces mobile scroll work).
 */
const DesktopParallaxDecorMotion: React.FC<{
  spec: StudioDecorSpec;
  children: React.ReactNode;
}> = ({ spec, children }) => {
  const localRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: localRef,
    offset: ['start end', 'end start'],
    layoutEffect: false,
  });
  const parallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    [Math.abs(spec.parallaxY) * 0.45, spec.parallaxY],
  );

  return (
    <motion.div
      ref={localRef}
      style={{ y: parallaxY, width: '100%', height: '100%', position: 'relative', willChange: 'transform' }}
      initial={
        spec.aboveFold
          ? false
          : {
              opacity: 0,
              x: spec.entranceX,
              y: spec.entranceY,
              rotate: spec.entranceRotate,
              scale: 0.94,
            }
      }
      whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.78,
        delay: spec.entranceDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
};

const StudioDecorPieceMounted: React.FC<MountedDecorPieceProps> = ({
  spec,
  isMobile,
  isCompactStage,
  prefersReducedMotion,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const isNearViewport = useInView(rootRef, { once: true, amount: 0.05 });
  const shouldLoadAsset = Boolean(spec.aboveFold || isNearViewport);

  // Subtle organic breeze + desktop pointer flex for botanical assets only
  const hasBreeze = Boolean(spec.breezeAmplitudeDeg && !prefersReducedMotion);
  const pointerShiftDeg = useMotionValue(0);
  const smoothPointerDeg = useSpring(pointerShiftDeg, { stiffness: 70, damping: 16 });

  useEffect(() => {
    if (!hasBreeze || isMobile || prefersReducedMotion) {
      pointerShiftDeg.set(0);
      return;
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!rootRef.current) return;
      const rect = rootRef.current.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > window.innerHeight + 80) return;

      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (dist > 230) {
        pointerShiftDeg.set(0);
        return;
      }
      const strength = Math.pow(1 - dist / 230, 1.4);
      const dir = e.clientX < cx ? 1 : -1;
      pointerShiftDeg.set(dir * 3.6 * strength);
    };

    const onMouseLeave = () => pointerShiftDeg.set(0);

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [hasBreeze, isMobile, prefersReducedMotion, pointerShiftDeg]);

  const compactScaleWidth =
    spec.mobileWidth && !isMobile
      ? `${Math.round(parseFloat(spec.mobileWidth) * 1.32)}px`
      : spec.mobileWidth;

  const posStyle: React.CSSProperties = {
    position: 'absolute',
    width: isCompactStage ? (compactScaleWidth ?? spec.desktopWidth) : spec.desktopWidth,
    aspectRatio: `${spec.natWidth} / ${spec.natHeight}`,
    zIndex: spec.zIndex,
    pointerEvents: 'none',
    ...(isCompactStage
      ? {
          top: spec.mobileTop,
          bottom: spec.mobileBottom,
          left: spec.mobileLeft,
          right: spec.mobileRight,
        }
      : {
          top: spec.desktopTop,
          bottom: spec.desktopBottom,
          left: spec.desktopLeft,
          right: spec.desktopRight,
        }),
  };

  const innerArt = (
    <motion.div
      style={{
        width: '100%',
        height: '100%',
        rotate: hasBreeze && !isMobile ? smoothPointerDeg : 0,
        transformOrigin: spec.side === 'right' ? '85% 10%' : '15% 85%',
        willChange: hasBreeze ? 'transform' : 'auto',
      }}
      animate={
        hasBreeze && !isMobile
          ? {
              rotate: [
                0,
                spec.breezeAmplitudeDeg ?? 1.2,
                -0.7 * (spec.breezeAmplitudeDeg ?? 1.2),
                0,
              ],
            }
          : hasBreeze && isMobile
            ? {
                rotate: [
                  0,
                  0.45 * (spec.breezeAmplitudeDeg ?? 1.0),
                  -0.3 * (spec.breezeAmplitudeDeg ?? 1.0),
                  0,
                ],
              }
            : undefined
      }
      transition={
        hasBreeze
          ? {
              duration: (spec.breezePeriodSec ?? 7.5) * (isMobile ? 1.2 : 1),
              repeat: Infinity,
              ease: 'easeInOut',
            }
          : undefined
      }
    >
      <div
        className="w-full h-full"
        style={{
          backgroundImage: shouldLoadAsset ? `url('/images/decor/${spec.filename}')` : undefined,
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          filter: isMobile
            ? 'drop-shadow(0 6px 12px rgba(56, 36, 25, 0.12))'
            : 'drop-shadow(0 10px 18px rgba(56, 36, 25, 0.14))',
        }}
      />
    </motion.div>
  );

  const enableDesktopParallax = !isMobile && !prefersReducedMotion;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-decor-id={spec.id}
      style={posStyle}
      className="select-none pointer-events-none"
    >
      {enableDesktopParallax ? (
        <DesktopParallaxDecorMotion spec={spec}>
          {innerArt}
        </DesktopParallaxDecorMotion>
      ) : (
        <motion.div
          style={{ width: '100%', height: '100%' }}
          initial={prefersReducedMotion || spec.aboveFold ? false : { opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: 'easeOut' }}
        >
          {innerArt}
        </motion.div>
      )}
    </div>
  );
};

/**
 * Renders one isolated transparent PNG studio prop from the supplied 14-asset set.
 * - Avoids mounting hidden elements or calling `useScroll` on mobile viewports.
 * - Desktop keeps full GPU scroll-linked depth parallax + edge slide-in entrances.
 * - Never intercepts pointer events (`pointer-events: none`).
 */
export const StudioDecorPiece: React.FC<StudioDecorPieceProps> = ({ spec }) => {
  const { isMobile, isCompactStage, prefersReducedMotion } = useResponsiveExhibition();

  if (isCompactStage && !spec.mobileVisible) {
    return null;
  }

  return (
    <StudioDecorPieceMounted
      spec={spec}
      isMobile={isMobile}
      isCompactStage={isCompactStage}
      prefersReducedMotion={prefersReducedMotion}
    />
  );
};
