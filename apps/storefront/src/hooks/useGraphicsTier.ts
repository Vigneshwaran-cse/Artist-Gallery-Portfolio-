import { useEffect, useState } from 'react';

export type GraphicsTier = 'none' | 'low' | 'high';

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Chooses how rich the 3D experience may be. 'none' = fall back to the classic 2D gallery. */
export function detectGraphicsTier(): GraphicsTier {
  if (typeof window === 'undefined' || !hasWebGL()) return 'none';
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const weak = (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) || (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2);
  const saveData = Boolean(nav.connection?.saveData);
  const phone = window.matchMedia('(max-width: 767px)').matches || window.matchMedia('(pointer: coarse)').matches;
  if (saveData) return 'none';
  return weak || phone ? 'low' : 'high';
}

export function useGraphicsTier(): GraphicsTier {
  const [tier, setTier] = useState<GraphicsTier>(() => detectGraphicsTier());
  useEffect(() => {
    setTier(detectGraphicsTier());
  }, []);
  return tier;
}
