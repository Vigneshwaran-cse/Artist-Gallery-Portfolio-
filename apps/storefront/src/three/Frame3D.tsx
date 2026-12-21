import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { FrameStyle } from '@atelier/shared-types';
import { frameSize } from './layout';
import { lightPoolTexture, sheenTexture, shadowTexture, useArtTexture } from './textures';

const FRAME_COLORS: Record<FrameStyle, { wood: string; edge: string }> = {
  classic_espresso: { wood: '#3A281F', edge: '#5b3e2f' },
  soft_terracotta: { wood: '#A85F48', edge: '#c98068' },
  botanical_sage: { wood: '#6F7A62', edge: '#93a083' },
};

export interface Frame3DProps {
  url: string;
  fullUrl?: string;
  wantFull?: boolean;
  metaAspect: number;
  frameStyle: FrameStyle;
  /** Visual weight of the painting (m²) and its max dimensions. */
  area: number;
  maxW: number;
  maxH: number;
  anisotropy: number;
  /** Wall mounted pieces get a picture lamp + wall wash; floating (hero) pieces only a soft shadow. */
  mode: 'wall' | 'float';
  hovered?: boolean;
  onSelect?: (e: ThreeEvent<MouseEvent>) => void;
  onHover?: (over: boolean) => void;
}

/**
 * A museum-style hanging frame: espresso/terracotta/sage wood, ivory mat, and the COMPLETE painting
 * (never cropped — the plane takes the image's own aspect ratio).
 */
export const Frame3D: React.FC<Frame3DProps> = ({
  url,
  fullUrl = '',
  wantFull = false,
  metaAspect,
  frameStyle,
  area,
  maxW,
  maxH,
  anisotropy,
  mode,
  hovered = false,
  onSelect,
  onHover,
}) => {
  const { texture, aspect } = useArtTexture(url, fullUrl, wantFull, anisotropy);
  const effectiveAspect = aspect ?? metaAspect;
  const { w, h } = useMemo(() => frameSize(effectiveAspect, area, maxW, maxH), [effectiveAspect, area, maxW, maxH]);
  const scale = (w + h) / 2;
  const mat = 0.06 * scale + 0.03;
  const bar = 0.032 * scale + 0.018;
  const depth = 0.07 + 0.02 * scale;
  const totalW = w + 2 * mat + 2 * bar;
  const totalH = h + 2 * mat + 2 * bar;
  const colors = FRAME_COLORS[frameStyle];

  const lift = useRef<THREE.Group>(null);
  const sheen = useRef<THREE.MeshBasicMaterial>(null);
  const art = useRef<THREE.MeshBasicMaterial>(null);
  const shadows = useMemo(() => shadowTexture(), []);
  const pool = useMemo(() => lightPoolTexture(), []);
  const sheenTex = useMemo(() => sheenTexture(), []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const g = lift.current;
    if (g) {
      const targetZ = hovered ? 0.07 : 0;
      const targetS = hovered ? 1.02 : 1;
      g.position.z = THREE.MathUtils.damp(g.position.z, targetZ, 9, dt);
      const s = THREE.MathUtils.damp(g.scale.x, targetS, 9, dt);
      g.scale.set(s, s, 1);
    }
    if (sheen.current) sheen.current.opacity = THREE.MathUtils.damp(sheen.current.opacity, hovered ? 0.3 : 0, 6, dt);
    if (art.current) {
      const c = THREE.MathUtils.damp(art.current.color.r, hovered ? 1 : 0.94, 6, dt);
      art.current.color.setRGB(c, c, c);
    }
  });

  return (
    <group
      onClick={(e) => {
        if (e.delta > 6) return; // it was a drag, not a tap
        e.stopPropagation();
        onSelect?.(e);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover?.(true);
      }}
      onPointerOut={() => onHover?.(false)}
    >
      {/* soft contact shadow on the wall */}
      <mesh position={[mode === 'wall' ? 0.03 : 0.12, mode === 'wall' ? -0.07 : -0.16, mode === 'wall' ? 0.004 : -0.35]} renderOrder={1}>
        <planeGeometry args={[totalW * (mode === 'wall' ? 1.35 : 1.5), totalH * (mode === 'wall' ? 1.3 : 1.45)]} />
        <meshBasicMaterial map={shadows} transparent depthWrite={false} opacity={mode === 'wall' ? 0.8 : 0.55} />
      </mesh>

      {mode === 'wall' && (
        <>
          {/* wash of lamp light on the wall */}
          <mesh position={[0, totalH * 0.12, 0.006]} renderOrder={2}>
            <planeGeometry args={[totalW * 2.1, totalH * 1.6]} />
            <meshBasicMaterial map={pool} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.42} />
          </mesh>
          {/* picture lamp */}
          <group position={[0, totalH / 2 + 0.2, 0]}>
            {[-0.18, 0.18].map((k) => (
              <mesh key={k} position={[k * totalW, -0.02, 0.1]}>
                <boxGeometry args={[0.014, 0.014, 0.2]} />
                <meshStandardMaterial color="#9a7442" roughness={0.45} metalness={0.3} />
              </mesh>
            ))}
            <mesh position={[0, 0, 0.2]}>
              <boxGeometry args={[totalW * 0.5, 0.03, 0.045]} />
              <meshStandardMaterial color="#9a7442" roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[0, -0.022, 0.2]}>
              <boxGeometry args={[totalW * 0.44, 0.008, 0.02]} />
              <meshBasicMaterial color="#fff0cf" toneMapped={false} />
            </mesh>
          </group>
        </>
      )}

      <group ref={lift}>
        {/* frame bars */}
        {[
          { p: [0, h / 2 + mat + bar / 2, depth / 2], s: [totalW, bar, depth] },
          { p: [0, -(h / 2 + mat + bar / 2), depth / 2], s: [totalW, bar, depth] },
          { p: [-(w / 2 + mat + bar / 2), 0, depth / 2], s: [bar, h + 2 * mat, depth] },
          { p: [w / 2 + mat + bar / 2, 0, depth / 2], s: [bar, h + 2 * mat, depth] },
        ].map((b, i) => (
          <mesh key={i} position={b.p as [number, number, number]}>
            <boxGeometry args={b.s as [number, number, number]} />
            <meshStandardMaterial color={colors.wood} roughness={0.42} metalness={0.08} emissive={hovered ? colors.edge : '#000000'} emissiveIntensity={hovered ? 0.16 : 0} />
          </mesh>
        ))}
        {/* ivory mat */}
        <mesh position={[0, 0, depth * 0.45]}>
          <planeGeometry args={[w + 2 * mat, h + 2 * mat]} />
          <meshStandardMaterial color="#F7F1E8" roughness={0.95} />
        </mesh>
        {/* thin muted-brown keyline */}
        <mesh position={[0, 0, depth * 0.45 + 0.002]}>
          <planeGeometry args={[w + 0.014, h + 0.014]} />
          <meshBasicMaterial color="#6e5446" />
        </mesh>
        {/* the painting — complete, uncropped, true colours */}
        <mesh position={[0, 0, depth * 0.45 + 0.004]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial key={texture ? "with-map" : "no-map"} ref={art} map={texture ?? undefined} color={texture ? "#f0f0f0" : "#efe4d4"} toneMapped={false} fog={false} />
        </mesh>
        {/* glass sheen on hover */}
        <mesh position={[0, 0, depth * 0.45 + 0.008]} renderOrder={3}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial ref={sheen} map={sheenTex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
