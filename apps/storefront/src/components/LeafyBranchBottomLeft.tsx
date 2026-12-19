import React from 'react';
import { motion } from 'framer-motion';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { useBotanicalFoliage } from './botanical/useBotanicalFoliage';
import { InteractiveLeaf, type BotanicalLeafSprite } from './InteractiveLeaf';

interface LowerBranchLeafSpec {
  id: string;
  anchorX: number;
  anchorY: number;
  sizePct: number;
  baseRotate: number;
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
 * Ascending primary branch angled up-right (-40deg) from outer lower-left edge.
 */
const ASCENDING_STEM_LEAVES: LowerBranchLeafSpec[] = [
  { id: 'ba-1', anchorX: 20, anchorY: 28, sizePct: 26, baseRotate: -10, sprite: 'ficus_deep', idleAmp: 2.1, idlePeriod: 7.0, idlePhase: 0.4, brightness: 0.92 },
  { id: 'ba-2', anchorX: 39, anchorY: 42, sizePct: 24, baseRotate: 30, sprite: 'pothos_fresh', idleAmp: 2.5, idlePeriod: 6.2, idlePhase: 1.3 },
  { id: 'ba-3', anchorX: 57, anchorY: 64, sizePct: 22, baseRotate: -16, sprite: 'ficus_sunlit', flipX: true, idleAmp: 2.8, idlePeriod: 5.7, idlePhase: 2.4, hideOnMobile: true },
  { id: 'ba-4', anchorX: 75, anchorY: 68, sizePct: 20, baseRotate: 22, sprite: 'ivy_1', idleAmp: 3.1, idlePeriod: 5.4, idlePhase: 0.8 },
  { id: 'ba-5', anchorX: 93, anchorY: 32, sizePct: 18, baseRotate: 12, sprite: 'pothos_variegated', idleAmp: 3.4, idlePeriod: 4.9, idlePhase: 3.1, brightness: 1.04 },
];

/**
 * Secondary lower floor spray angled gently (-10deg) along outer bottom margin well clear of UI copy.
 */
const FLOOR_SPRAY_LEAVES: LowerBranchLeafSpec[] = [
  { id: 'bf-1', anchorX: 24, anchorY: 28, sizePct: 24, baseRotate: -20, sprite: 'pothos_variegated', flipX: true, idleAmp: 2.2, idlePeriod: 6.8, idlePhase: 1.7, opacity: 0.94 },
  { id: 'bf-2', anchorX: 50, anchorY: 50, sizePct: 22, baseRotate: 14, sprite: 'ficus_sunlit', idleAmp: 2.7, idlePeriod: 5.9, idlePhase: 2.9, hideOnMobile: true },
  { id: 'bf-3', anchorX: 76, anchorY: 66, sizePct: 20, baseRotate: -12, sprite: 'pothos_fresh', idleAmp: 3.1, idlePeriod: 5.2, idlePhase: 0.5 },
  { id: 'bf-4', anchorX: 94, anchorY: 34, sizePct: 17, baseRotate: 8, sprite: 'ficus_sunlit', idleAmp: 3.3, idlePeriod: 4.8, idlePhase: 2.2 },
];

export interface LeafyBranchBottomLeftProps {
  className?: string;
}

/**
 * Realistic lower-left studio foliage built from photographed stems and independent leaves.
 * Scales compactly on mobile, keeps typography completely readable, and flexes naturally
 * away from approaching desktop cursors with damped spring elasticity.
 */
export const LeafyBranchBottomLeft: React.FC<LeafyBranchBottomLeftProps> = ({
  className = '',
}) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();

  const { registerLeaf, branchRotateMv, branchXMv } = useBotanicalFoliage({
    enableIdleWind: !prefersReducedMotion,
    enableCursor: !isMobile && !prefersReducedMotion,
    influenceRadiusPx: 165,
    maxCursorDeg: 7.2,
  });

  const renderLeaves = (specs: LowerBranchLeafSpec[], offset: number) =>
    specs
      .filter((leaf) => !(isMobile && leaf.hideOnMobile))
      .map((leaf, idx) => (
        <InteractiveLeaf
          key={leaf.id}
          index={offset + idx}
          registerLeaf={registerLeaf}
          anchorX={leaf.anchorX}
          anchorY={leaf.anchorY}
          sizePct={leaf.sizePct}
          baseRotate={leaf.baseRotate}
          sprite={leaf.sprite}
          flipX={leaf.flipX}
          idleAmp={isMobile ? leaf.idleAmp * 0.6 : leaf.idleAmp}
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
      className={`pointer-events-none select-none absolute bottom-0 left-0 z-10 w-[96px] opacity-80 sm:opacity-100 sm:w-[165px] lg:w-[192px] xl:w-[218px] h-[82px] sm:h-[125px] lg:h-[140px] overflow-visible ${className}`}
    >
      <motion.div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformOrigin: '0% 96%',
          rotate: prefersReducedMotion ? 0 : branchRotateMv,
          x: prefersReducedMotion ? 0 : branchXMv,
          willChange: 'transform',
        }}
      >
        {/* Ascending outer botanical branch angled shallowly below hero metrics */}
        <div
          style={{
            position: 'absolute',
            left: '-10%',
            bottom: '4%',
            width: '92%',
            aspectRatio: '880 / 164',
            transformOrigin: '0% 50%',
            transform: 'rotate(-27deg)',
          }}
        >
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "url('/images/botanical/stem-vine-2.webp')",
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
              filter: 'drop-shadow(3px 5px 5px rgba(48, 30, 18, 0.18))',
            }}
          />
          {renderLeaves(ASCENDING_STEM_LEAVES, 0)}
        </div>

        {/* Lower horizontal branch hugging floor margin */}
        <div
          style={{
            position: 'absolute',
            left: '-8%',
            bottom: '-2%',
            width: '86%',
            aspectRatio: '880 / 128',
            transformOrigin: '0% 50%',
            transform: 'rotate(-8deg)',
          }}
        >
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "url('/images/botanical/stem-vine-1.webp')",
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
              filter: 'drop-shadow(3px 5px 5px rgba(48, 30, 18, 0.16))',
            }}
          />
          {renderLeaves(FLOOR_SPRAY_LEAVES, 20)}
        </div>
      </motion.div>
    </div>
  );
};
