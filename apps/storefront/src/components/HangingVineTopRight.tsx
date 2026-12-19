import React from 'react';
import { motion } from 'framer-motion';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { useBotanicalFoliage } from './botanical/useBotanicalFoliage';
import { InteractiveLeaf, type BotanicalLeafSprite } from './InteractiveLeaf';

interface SubBranchLeafSpec {
  id: string;
  anchorX: number; // % along stem (0..100)
  anchorY: number; // % matching stem centerline (0..100)
  sizePct: number; // leaf width % relative to parent stem length
  baseRotate: number; // deg in stem's local coordinate frame
  sprite: BotanicalLeafSprite;
  flipX?: boolean;
  idleAmp: number;
  idlePeriod: number;
  idlePhase: number;
  opacity?: number;
  brightness?: number;
  hideOnMobile?: boolean;
}

/**
 * Primary long downward-trailing pothos/ivy vine cascading along upper-right corner.
 * Stem length spans 100% of sub-branch box rotated ~94deg clockwise (pointing straight down).
 */
const PRIMARY_TRAILING_LEAVES: SubBranchLeafSpec[] = [
  { id: 'pt-1', anchorX: 16, anchorY: 42, sizePct: 21, baseRotate: 92, sprite: 'pothos_variegated', idleAmp: 2.3, idlePeriod: 6.8, idlePhase: 0.4, brightness: 0.94 },
  { id: 'pt-2', anchorX: 29, anchorY: 27, sizePct: 22, baseRotate: 128, sprite: 'ficus_sunlit', flipX: true, idleAmp: 2.7, idlePeriod: 6.1, idlePhase: 1.2 },
  { id: 'pt-3', anchorX: 43, anchorY: 34, sizePct: 20, baseRotate: 64, sprite: 'ivy_1', idleAmp: 2.9, idlePeriod: 6.5, idlePhase: 2.1, brightness: 0.92, hideOnMobile: true },
  { id: 'pt-4', anchorX: 57, anchorY: 56, sizePct: 20, baseRotate: 112, sprite: 'pothos_fresh', flipX: true, idleAmp: 3.1, idlePeriod: 5.7, idlePhase: 0.9 },
  { id: 'pt-5', anchorX: 70, anchorY: 70, sizePct: 18, baseRotate: 72, sprite: 'ficus_deep', idleAmp: 3.4, idlePeriod: 5.4, idlePhase: 2.8, brightness: 0.95 },
  { id: 'pt-6', anchorX: 83, anchorY: 64, sizePct: 16, baseRotate: -52, sprite: 'ivy_2', idleAmp: 3.6, idlePeriod: 5.1, idlePhase: 1.6, hideOnMobile: true },
  { id: 'pt-7', anchorX: 94, anchorY: 36, sizePct: 15, baseRotate: 88, sprite: 'pothos_variegated', idleAmp: 3.9, idlePeriod: 4.8, idlePhase: 3.2, brightness: 1.05 },
];

/**
 * Secondary outer-right foliage cascade behind the right edge of hero arch.
 */
const OUTER_CASCADE_LEAVES: SubBranchLeafSpec[] = [
  { id: 'oc-1', anchorX: 18, anchorY: 36, sizePct: 24, baseRotate: 80, sprite: 'ficus_deep', idleAmp: 2.1, idlePeriod: 7.2, idlePhase: 1.1, opacity: 0.92 },
  { id: 'oc-2', anchorX: 36, anchorY: 34, sizePct: 23, baseRotate: 118, sprite: 'pothos_variegated', flipX: true, idleAmp: 2.5, idlePeriod: 6.4, idlePhase: 2.5 },
  { id: 'oc-3', anchorX: 54, anchorY: 61, sizePct: 20, baseRotate: 92, sprite: 'ficus_sunlit', idleAmp: 2.9, idlePeriod: 5.9, idlePhase: 0.3, hideOnMobile: true },
  { id: 'oc-4', anchorX: 73, anchorY: 71, sizePct: 18, baseRotate: 108, sprite: 'pothos_fresh', idleAmp: 3.2, idlePeriod: 5.3, idlePhase: 1.8 },
  { id: 'oc-5', anchorX: 89, anchorY: 46, sizePct: 16, baseRotate: 84, sprite: 'ficus_sunlit', flipX: true, idleAmp: 3.5, idlePeriod: 4.9, idlePhase: 3.5, brightness: 1.04 },
];

/**
 * Upper-right diagonal spray peeking lightly from top ceiling corner.
 */
const CROWN_SPRAY_LEAVES: SubBranchLeafSpec[] = [
  { id: 'cs-1', anchorX: 28, anchorY: 28, sizePct: 23, baseRotate: 104, sprite: 'pothos_fresh', idleAmp: 2.2, idlePeriod: 6.7, idlePhase: 0.7 },
  { id: 'cs-2', anchorX: 54, anchorY: 54, sizePct: 20, baseRotate: -58, sprite: 'ivy_2', flipX: true, idleAmp: 2.7, idlePeriod: 5.8, idlePhase: 2.0, hideOnMobile: true },
  { id: 'cs-3', anchorX: 82, anchorY: 64, sizePct: 18, baseRotate: 98, sprite: 'ficus_sunlit', idleAmp: 3.1, idlePeriod: 5.2, idlePhase: 1.3 },
];

export interface HangingVineTopRightProps {
  className?: string;
}

/**
 * Realistic upper-right cascading botanical vines assembled from photographed transparent stems
 * and independently articulated leaf sprites. Gently sways in ambient air and responds softly
 * to desktop pointer proximity without React re-renders.
 */
export const HangingVineTopRight: React.FC<HangingVineTopRightProps> = ({ className = '' }) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();

  const { registerLeaf, branchRotateMv, branchXMv } = useBotanicalFoliage({
    enableIdleWind: !prefersReducedMotion,
    enableCursor: !isMobile && !prefersReducedMotion,
    influenceRadiusPx: 180,
    maxCursorDeg: 7.5,
  });

  const renderLeaves = (specs: SubBranchLeafSpec[], indexOffset: number) =>
    specs
      .filter((leaf) => !(isMobile && leaf.hideOnMobile))
      .map((leaf, i) => (
        <InteractiveLeaf
          key={leaf.id}
          index={indexOffset + i}
          registerLeaf={registerLeaf}
          anchorX={leaf.anchorX}
          anchorY={leaf.anchorY}
          sizePct={leaf.sizePct}
          baseRotate={leaf.baseRotate}
          sprite={leaf.sprite}
          flipX={leaf.flipX}
          idleAmp={isMobile ? leaf.idleAmp * 0.65 : leaf.idleAmp}
          idlePeriod={leaf.idlePeriod}
          idlePhase={leaf.idlePhase}
          opacity={leaf.opacity}
          brightness={leaf.brightness}
          shadowOffsetX={3}
          shadowOffsetY={6}
        />
      ));

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute top-0 right-0 z-10 w-[130px] sm:w-[275px] lg:w-[395px] xl:w-[445px] h-[165px] sm:h-[380px] lg:h-[510px] overflow-visible ${className}`}
    >
      <motion.div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformOrigin: '86% 0%',
          rotate: prefersReducedMotion ? 0 : branchRotateMv,
          x: prefersReducedMotion ? 0 : branchXMv,
          willChange: 'transform',
        }}
      >
        {/* Stem 3 — Upper ceiling spray angling down-left gently (hidden on narrow mobile to keep copy spotless) */}
        <div
          className="hidden sm:block"
          style={{
            position: 'absolute',
            left: '64%',
            top: '-2%',
            width: '62%',
            aspectRatio: '880 / 128',
            transformOrigin: '0% 50%',
            transform: 'rotate(138deg)',
          }}
        >
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "url('/images/botanical/stem-vine-1.webp')",
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
              filter: 'drop-shadow(3px 5px 5px rgba(48, 30, 18, 0.18))',
            }}
          />
          {renderLeaves(CROWN_SPRAY_LEAVES, 0)}
        </div>

        {/* Stem 1 — Main signature graceful descending vine */}
        <div
          style={{
            position: 'absolute',
            left: isMobile ? '82%' : '74%',
            top: '-4%',
            width: '92%',
            aspectRatio: '880 / 128',
            transformOrigin: '0% 50%',
            transform: isMobile ? 'rotate(94deg)' : 'rotate(98deg)',
          }}
        >
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "url('/images/botanical/stem-vine-1.webp')",
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
              filter: 'drop-shadow(4px 6px 6px rgba(48, 30, 18, 0.18))',
            }}
          />
          {renderLeaves(PRIMARY_TRAILING_LEAVES, 20)}
        </div>

        {/* Stem 2 — Dense sunlit right-margin cascade */}
        <div
          style={{
            position: 'absolute',
            left: '90%',
            top: '-3%',
            width: '76%',
            aspectRatio: '880 / 164',
            transformOrigin: '0% 50%',
            transform: 'rotate(92deg)',
          }}
        >
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "url('/images/botanical/stem-vine-2.webp')",
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
              filter: 'drop-shadow(4px 6px 6px rgba(48, 30, 18, 0.18))',
            }}
          />
          {renderLeaves(OUTER_CASCADE_LEAVES, 40)}
        </div>
      </motion.div>
    </div>
  );
};
