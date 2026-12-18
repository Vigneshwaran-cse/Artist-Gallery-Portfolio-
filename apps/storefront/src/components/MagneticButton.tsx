import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';

export type MagneticButtonVariant = 'primary' | 'glass' | 'outline' | 'dark-glass';

interface BaseProps {
  children: React.ReactNode;
  variant?: MagneticButtonVariant;
  className?: string;
  ariaLabel?: string;
}

interface LinkVariantProps extends BaseProps {
  to: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  disabled?: never;
  type?: never;
}

interface ActionVariantProps extends BaseProps {
  to?: never;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export type MagneticButtonProps = LinkVariantProps | ActionVariantProps;

const VARIANT_CLASSES: Record<MagneticButtonVariant, string> = {
  primary:
    'bg-[#A85F48] text-[#F7F1E8] hover:bg-[#704638] border border-[#A85F48] shadow-[0_12px_26px_-10px_rgba(168,95,72,0.55)]',
  glass:
    'studio-glass text-[#3A281F] hover:bg-[#F7F1E8]/95 hover:border-[#A85F48]/45',
  outline:
    'border border-[#3A281F]/45 text-[#3A281F] hover:bg-[#3A281F] hover:text-[#F7F1E8]',
  'dark-glass':
    'studio-glass-dark text-[#F7F1E8] hover:bg-[#F7F1E8]/20',
};

/**
 * Physical pointer-reactive CTA button/link with soft spotlight sheen and touch fallback.
 */
export const MagneticButton: React.FC<MagneticButtonProps> = (props) => {
  const { children, variant = 'primary', className = '', ariaLabel } = props;
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50, active: false });

  const enableMagnetic = !isMobile && !prefersReducedMotion && !('disabled' in props && props.disabled);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableMagnetic || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const normX = (relX / rect.width - 0.5) * 2;
    const normY = (relY / rect.height - 0.5) * 2;

    setOffset({
      x: Math.max(-6, Math.min(6, normX * 6)),
      y: Math.max(-5, Math.min(5, normY * 5)),
    });
    setGlare({
      x: (relX / rect.width) * 100,
      y: (relY / rect.height) * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
    setGlare((prev) => ({ ...prev, active: false }));
  };

  const baseStyles =
    'relative overflow-hidden inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full text-xs uppercase tracking-[0.16em] font-medium transition-colors duration-200 min-h-[46px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] select-none disabled:opacity-45 disabled:cursor-not-allowed';

  const sheenOverlay = enableMagnetic ? (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 transition-opacity duration-200"
      style={{
        opacity: glare.active ? 1 : 0,
        background: `radial-gradient(circle 80px at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.28), transparent 72%)`,
      }}
    />
  ) : null;

  return (
    <motion.div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={enableMagnetic ? { x: offset.x, y: offset.y } : undefined}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.975 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24, mass: 0.45 }}
      className="inline-flex"
    >
      {typeof props.to === 'string' ? (
        <Link
          to={props.to}
          onClick={props.onClick}
          aria-label={ariaLabel}
          className={`${baseStyles} ${VARIANT_CLASSES[variant]} ${className}`}
        >
          {sheenOverlay}
          <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>
        </Link>
      ) : (
        <button
          type={props.type ?? 'button'}
          disabled={props.disabled}
          onClick={props.onClick}
          aria-label={ariaLabel}
          className={`${baseStyles} ${VARIANT_CLASSES[variant]} ${className}`}
        >
          {sheenOverlay}
          <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>
        </button>
      )}
    </motion.div>
  );
};
