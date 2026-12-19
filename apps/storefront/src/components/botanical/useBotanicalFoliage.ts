import { useCallback, useEffect, useRef } from 'react';
import { type MotionValue, useMotionValue } from 'framer-motion';

export interface LeafPhysicsNode {
  index: number;
  el: HTMLDivElement | null;
  baseRotate: number;
  idleAmp: number;
  idlePeriod: number;
  idlePhase: number;
  axisAngleRad: number;
  rotateMv: MotionValue<number>;
  xMv: MotionValue<number>;
  yMv: MotionValue<number>;
}

interface BranchEngineOptions {
  enableIdleWind: boolean;
  enableCursor: boolean;
  influenceRadiusPx?: number;
  maxCursorDeg?: number;
}

/**
 * Shared frame-driven botanical controller for a whole vine or branch.
 * Drives organic per-leaf wind phases and pointer-proximity leaf bending via
 * Framer Motion `MotionValue`s — zero React state updates during pointer travel.
 */
export function useBotanicalFoliage({
  enableIdleWind,
  enableCursor,
  influenceRadiusPx = 175,
  maxCursorDeg = 8.2,
}: BranchEngineOptions) {
  const nodesRef = useRef<Map<number, LeafPhysicsNode>>(new Map());
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const branchRotateMv = useMotionValue(0);
  const branchXMv = useMotionValue(0);

  const registerLeaf = useCallback((node: LeafPhysicsNode) => {
    nodesRef.current.set(node.index, node);
    return () => {
      nodesRef.current.delete(node.index);
    };
  }, []);

  useEffect(() => {
    if (!enableIdleWind && !enableCursor) {
      branchRotateMv.set(0);
      branchXMv.set(0);
      nodesRef.current.forEach((node) => {
        node.rotateMv.set(node.baseRotate);
        node.xMv.set(0);
        node.yMv.set(0);
      });
      return;
    }

    let rafId = 0;
    let isTabHidden = typeof document !== 'undefined' && document.hidden;
    const cursorOffsets = new Map<number, { deg: number; dx: number; dy: number }>();

    const updateCursorTargets = () => {
      if (!enableCursor || !pointerRef.current.active || isTabHidden) {
        cursorOffsets.clear();
        return;
      }

      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const directHits = new Map<number, { deg: number; dx: number; dy: number }>();

      nodesRef.current.forEach((node, idx) => {
        if (!node.el) return;
        const rect = node.el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        // Ignore leaves well outside viewport to skip unnecessary geometry math
        if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const vx = cx - px;
        const vy = cy - py;
        const dist = Math.hypot(vx, vy);

        if (dist >= influenceRadiusPx) return;

        const strength = Math.pow(1 - dist / influenceRadiusPx, 1.55);
        // Tangential sign pushes leaf away cleanly relative to its orientation axis
        const ax = Math.cos(node.axisAngleRad);
        const ay = Math.sin(node.axisAngleRad);
        const cross = vx * ay - vy * ax;
        const sign = cross >= 0 ? 1 : -1;

        const safeDist = Math.max(dist, 18);
        const deg = sign * maxCursorDeg * strength;
        const pushPx = 4.5 * strength;

        directHits.set(idx, {
          deg,
          dx: (vx / safeDist) * pushPx,
          dy: (vy / safeDist) * pushPx,
        });
      });

      // Combine direct proximity response with subtle neighbor sympathetic flex (~32%)
      cursorOffsets.clear();
      nodesRef.current.forEach((_node, idx) => {
        const direct = directHits.get(idx);
        const prev = directHits.get(idx - 1);
        const next = directHits.get(idx + 1);

        let deg = direct?.deg ?? 0;
        let dx = direct?.dx ?? 0;
        let dy = direct?.dy ?? 0;

        if (prev) {
          deg += prev.deg * 0.3;
          dx += prev.dx * 0.28;
          dy += prev.dy * 0.28;
        }
        if (next) {
          deg += next.deg * 0.3;
          dx += next.dx * 0.28;
          dy += next.dy * 0.28;
        }

        if (deg !== 0 || dx !== 0 || dy !== 0) {
          cursorOffsets.set(idx, { deg, dx, dy });
        }
      });
    };

    const tick = (nowMs: number) => {
      if (!isTabHidden) {
        const t = nowMs / 1000;

        // Slower organic primary branch breathing than individual leaf flutter
        if (enableIdleWind) {
          branchRotateMv.set(Math.sin(t * 0.52) * 1.1 + Math.cos(t * 0.31) * 0.45);
          branchXMv.set(Math.sin(t * 0.44 + 0.9) * 2.1);
        }

        nodesRef.current.forEach((node, idx) => {
          let idleDeg = 0;
          if (enableIdleWind) {
            const omega = (Math.PI * 2) / node.idlePeriod;
            idleDeg =
              Math.sin(t * omega + node.idlePhase) * node.idleAmp +
              Math.cos(t * omega * 0.63 + node.idlePhase * 1.7) * (node.idleAmp * 0.34);
          }

          const cursor = cursorOffsets.get(idx);
          node.rotateMv.set(node.baseRotate + idleDeg + (cursor?.deg ?? 0));
          node.xMv.set(cursor?.dx ?? 0);
          node.yMv.set(cursor?.dy ?? 0);
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const handleMouseMove = (e: MouseEvent) => {
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      pointerRef.current.active = true;
      updateCursorTargets();
    };

    const handleMouseLeave = () => {
      pointerRef.current.active = false;
      cursorOffsets.clear();
    };

    const handleVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (isTabHidden) cursorOffsets.clear();
    };

    if (enableCursor) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.addEventListener('mouseleave', handleMouseLeave);
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (enableCursor) {
        window.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseleave', handleMouseLeave);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    branchRotateMv,
    branchXMv,
    enableCursor,
    enableIdleWind,
    influenceRadiusPx,
    maxCursorDeg,
  ]);

  return { registerLeaf, branchRotateMv, branchXMv };
}
