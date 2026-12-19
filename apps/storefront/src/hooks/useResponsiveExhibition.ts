import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export function useResponsiveExhibition() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [viewportState, setViewportState] = useState<{
    isMobile: boolean;
    isCompactStage: boolean;
    isWideDesktop: boolean;
  }>(() => {
    if (typeof window === 'undefined') {
      return { isMobile: false, isCompactStage: false, isWideDesktop: false };
    }
    return {
      isMobile: window.innerWidth < 768,
      isCompactStage: window.innerWidth < 1024,
      isWideDesktop: window.innerWidth >= 1280,
    };
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqMobile = window.matchMedia('(max-width: 767px)');
    const mqCompact = window.matchMedia('(max-width: 1023px)');
    const mqWide = window.matchMedia('(min-width: 1280px)');

    const update = () =>
      setViewportState({
        isMobile: mqMobile.matches,
        isCompactStage: mqCompact.matches,
        isWideDesktop: mqWide.matches,
      });

    update();
    mqMobile.addEventListener('change', update);
    mqCompact.addEventListener('change', update);
    mqWide.addEventListener('change', update);
    return () => {
      mqMobile.removeEventListener('change', update);
      mqCompact.removeEventListener('change', update);
      mqWide.removeEventListener('change', update);
    };
  }, []);

  return {
    isMobile: viewportState.isMobile,
    isCompactStage: viewportState.isCompactStage,
    isWideDesktop: viewportState.isWideDesktop,
    prefersReducedMotion,
  };
}
