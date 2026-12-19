import React, { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import type { LeafPhysicsNode } from './botanical/useBotanicalFoliage';

export type BotanicalLeafSprite =
  | 'pothos_variegated'
  | 'pothos_fresh'
  | 'ficus_deep'
  | 'ficus_sunlit'
  | 'ivy_1'
  | 'ivy_2';

export interface InteractiveLeafProps {
  index: number;
  registerLeaf: (node: LeafPhysicsNode) => () => void;
  /** Stem attachment coordinate inside parent branch box in % (0–100) */
  anchorX: number;
  anchorY: number;
  /** Width relative to parent branch container in % (ensures identical proportions mobile->desktop) */
  sizePct: number;
  baseRotate: number;
  sprite: BotanicalLeafSprite;
  flipX?: boolean;
  idleAmp?: number;
  idlePeriod?: number;
  idlePhase?: number;
  opacity?: number;
  brightness?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
}

const LEAF_SPRITE_META: Record<
  BotanicalLeafSprite,
  { src: string; aspect: number; pivotX: number; pivotY: number }
> = {
  pothos_variegated: {
    src: '/images/botanical/leaf-pothos-variegated.webp',
    aspect: 227 / 252,
    pivotX: 4,
    pivotY: 87,
  },
  pothos_fresh: {
    src: '/images/botanical/leaf-pothos-fresh.webp',
    aspect: 197 / 244,
    pivotX: 4,
    pivotY: 84,
  },
  ficus_deep: {
    src: '/images/botanical/leaf-ficus-deep.webp',
    aspect: 220 / 254,
    pivotX: 4,
    pivotY: 96,
  },
  ficus_sunlit: {
    src: '/images/botanical/leaf-ficus-sunlit.webp',
    aspect: 205 / 252,
    pivotX: 4,
    pivotY: 96,
  },
  ivy_1: {
    src: '/images/botanical/leaf-ivy-1.webp',
    aspect: 218 / 225,
    pivotX: 15,
    pivotY: 94,
  },
  ivy_2: {
    src: '/images/botanical/leaf-ivy-2.webp',
    aspect: 209 / 217,
    pivotX: 78,
    pivotY: 5,
  },
};

/**
 * Single photorealistic transparent botanical leaf sprite attached cleanly at its real
 * petiole stem junction onto a swaying vine branch, with independent wind turbulence
 * and damped spring pointer-proximity response.
 */
export const InteractiveLeaf: React.FC<InteractiveLeafProps> = ({
  index,
  registerLeaf,
  anchorX,
  anchorY,
  sizePct,
  baseRotate,
  sprite,
  flipX = false,
  idleAmp = 3.1,
  idlePeriod = 6.2,
  idlePhase = 0,
  opacity = 0.98,
  brightness = 1,
  shadowOffsetX = 4,
  shadowOffsetY = 7,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);

  const rawRotate = useMotionValue(baseRotate);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const smoothRotate = useSpring(rawRotate, { stiffness: 76, damping: 14, mass: 0.72 });
  const smoothX = useSpring(rawX, { stiffness: 76, damping: 15, mass: 0.72 });
  const smoothY = useSpring(rawY, { stiffness: 76, damping: 15, mass: 0.72 });

  useEffect(() => {
    const rad = ((baseRotate + 45) * Math.PI) / 180;
    return registerLeaf({
      index,
      el: outerRef.current,
      baseRotate,
      idleAmp,
      idlePeriod,
      idlePhase,
      axisAngleRad: rad,
      rotateMv: rawRotate,
      xMv: rawX,
      yMv: rawY,
    });
  }, [index, baseRotate, idleAmp, idlePeriod, idlePhase, registerLeaf, rawRotate, rawX, rawY]);

  const meta = LEAF_SPRITE_META[sprite];
  const actualPivotX = flipX ? 100 - meta.pivotX : meta.pivotX;
  const actualPivotY = meta.pivotY;

  return (
    <div
      ref={outerRef}
      style={{
        position: 'absolute',
        left: `${anchorX}%`,
        top: `${anchorY}%`,
        width: `${sizePct}%`,
        aspectRatio: `1 / ${meta.aspect.toFixed(4)}`,
        transform: `translate(-${actualPivotX}%, -${actualPivotY}%)`,
        pointerEvents: 'none',
      }}
    >
      <motion.div
        style={{
          width: '100%',
          height: '100%',
          transformOrigin: `${actualPivotX}% ${actualPivotY}%`,
          rotate: smoothRotate,
          x: smoothX,
          y: smoothY,
          willChange: 'transform',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            backgroundImage: `url('${meta.src}')`,
            backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
            opacity,
            transform: flipX ? 'scaleX(-1)' : undefined,
            filter: `brightness(${brightness}) drop-shadow(${shadowOffsetX}px ${shadowOffsetY}px 6px rgba(48, 30, 18, 0.22))`,
          }}
        />
      </motion.div>
    </div>
  );
};
