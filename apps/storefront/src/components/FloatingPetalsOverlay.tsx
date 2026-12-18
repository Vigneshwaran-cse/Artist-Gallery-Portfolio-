import React from 'react';
import { motion } from 'framer-motion';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

interface FloatingPetalSpec {
  id: number;
  left: string;
  top: string;
  size: number;
  rotate: number;
  driftX: number;
  driftY: number;
  duration: number;
  delay: number;
  color: string;
}

const PETALS: FloatingPetalSpec[] = [
  { id: 1, left: '14%', top: '64%', size: 15, rotate: 28, driftX: 22, driftY: -18, duration: 11, delay: 0, color: '#D8B6A5' },
  { id: 2, left: '46%', top: '24%', size: 12, rotate: -34, driftX: 18, driftY: 20, duration: 13, delay: 1.5, color: '#C98F7C' },
  { id: 3, left: '78%', top: '72%', size: 16, rotate: 48, driftX: -20, driftY: 16, duration: 12, delay: 0.8, color: '#D8B6A5' },
  { id: 4, left: '58%', top: '82%', size: 11, rotate: 14, driftX: 15, driftY: -14, duration: 10, delay: 2.2, color: '#A85F48' },
];

/**
 * Low-density ambient dusty-rose and terracotta petals drifting gently in sunlit air.
 * Automatically omitted when visitors prefer reduced motion.
 */
export const FloatingPetalsOverlay: React.FC = () => {
  const { prefersReducedMotion } = useResponsiveExhibition();

  if (prefersReducedMotion) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      {PETALS.map((p) => (
        <motion.svg
          key={p.id}
          viewBox="0 0 24 24"
          style={{
            position: 'absolute',
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
          }}
          initial={{ opacity: 0.35, rotate: p.rotate, x: 0, y: 0 }}
          animate={{
            opacity: [0.3, 0.55, 0.3],
            x: [0, p.driftX, 0],
            y: [0, p.driftY, 0],
            rotate: [p.rotate, p.rotate + 22, p.rotate],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <path
            d="M12 2C16.8 6.4 19 11.4 16.5 16.8C14.2 21.3 8.8 21.6 6.2 17.4C3.7 13.3 7.2 6.8 12 2Z"
            fill={p.color}
            fillOpacity="0.45"
          />
        </motion.svg>
      ))}
    </div>
  );
};
