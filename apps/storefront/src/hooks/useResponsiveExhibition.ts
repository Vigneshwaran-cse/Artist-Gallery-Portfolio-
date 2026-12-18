import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export function useResponsiveExhibition() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return { isMobile, prefersReducedMotion };
}
