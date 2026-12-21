import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ArtworkWithDetails } from '@atelier/shared-types';
import { getArtworkThumbnailSrc } from '../lib/supabase';
import { DustMotes, Petals } from './Atmosphere';
import { Frame3D } from './Frame3D';
import { artworkAspect } from './layout';

export interface HeroPointer {
  x: number;
  y: number;
}

export interface HeroDeckCanvasProps {
  artworks: ArtworkWithDetails[];
  active: number;
  pointer: HeroPointer;
  tier: 'low' | 'high';
  compact: boolean;
  onFrameClick: (index: number) => void;
}

/** Signed, wrapped distance of slot `j` from the active slot. */
export function deckOffset(j: number, active: number, n: number): number {
  const half = Math.floor(n / 2);
  return ((((j - active + half) % n) + n) % n) - half;
}

const DeckItem: React.FC<{
  art: ArtworkWithDetails;
  index: number;
  active: number;
  count: number;
  compact: boolean;
  anisotropy: number;
  onFrameClick: (i: number) => void;
}> = ({ art, index, active, count, compact, anisotropy, onFrameClick }) => {
  const group = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const offset = deckOffset(index, active, count);
  const abs = Math.abs(offset);
  const spread = compact ? 1.7 : 2.45;

  useEffect(() => {
    document.body.style.cursor = hover ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover]);

  useFrame(({ clock }, dtRaw) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    const visible = abs <= 2;
    const front = offset === 0;
    const tx = offset * spread;
    const ty = (front ? 0.08 : -abs * 0.08) + Math.sin(t * 0.8 + index * 1.3) * (front ? 0.05 : 0.03);
    const tz = front ? 0.7 : -abs * 1.6;
    const tr = -offset * 0.3;
    const ts = visible ? (front ? 1 : 0.8 - (abs - 1) * 0.12) : 0.001;
    const lam = 3.2; // ~0.9s settle
    g.position.x = THREE.MathUtils.damp(g.position.x, tx, lam, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, ty, lam, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, tz, lam, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, tr + Math.sin(t * 0.5 + index) * 0.012, lam, dt);
    const s = THREE.MathUtils.damp(g.scale.x, ts, lam, dt);
    g.scale.setScalar(s);
    g.visible = s > 0.02;
  });

  return (
    <group ref={group} scale={0.001}>
      <Frame3D
        url={getArtworkThumbnailSrc(art.preview_image_path || art.original_image_path)}
        metaAspect={artworkAspect(art)}
        frameStyle={art.frame_style}
        area={compact ? 3.6 : 7.0}
        maxW={compact ? 2.8 : 3.6}
        maxH={compact ? 3.5 : 4.2}
        anisotropy={anisotropy}
        mode="float"
        hovered={hover && offset === 0}
        onHover={setHover}
        onSelect={() => onFrameClick(index)}
      />
    </group>
  );
};

const Rig: React.FC<{ pointer: HeroPointer; children: React.ReactNode }> = ({ pointer, children }) => {
  const g = useRef<THREE.Group>(null);
  const { camera } = useThree();
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    if (g.current) {
      g.current.rotation.y = THREE.MathUtils.damp(g.current.rotation.y, pointer.x * 0.16, 3, dt);
      g.current.rotation.x = THREE.MathUtils.damp(g.current.rotation.x, -pointer.y * 0.08, 3, dt);
    }
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.5, 2.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, -pointer.y * 0.3, 2.5, dt);
    camera.lookAt(0, 0, 0);
  });
  return <group ref={g}>{children}</group>;
};

const Scene: React.FC<HeroDeckCanvasProps> = ({ artworks, active, pointer, tier, compact, onFrameClick }) => {
  const { gl } = useThree();
  const anisotropy = Math.min(tier === 'high' ? 8 : 2, gl.capabilities.getMaxAnisotropy());
  return (
    <>
      <ambientLight intensity={2.2} color="#fff3e4" />
      <directionalLight position={[-3, 5, 6]} intensity={1.7} color="#ffe4c4" />
      <directionalLight position={[4, -1, 4]} intensity={0.6} color="#ffd2b8" />
      <Rig pointer={pointer}>
        {artworks.map((art, i) => (
          <DeckItem key={art.id} art={art} index={i} active={active} count={artworks.length} compact={compact} anisotropy={anisotropy} onFrameClick={onFrameClick} />
        ))}
        <group position={[0, -2.6, 0.5]}>
          <Petals follow={false} count={tier === 'high' ? 20 : 9} area={[4.6, 5.2, 3.2]} scale={0.17} />
          <DustMotes follow={false} count={tier === 'high' ? 120 : 50} spread={[4.2, 5, 3]} size={0.14} />
        </group>
      </Rig>
    </>
  );
};

const HeroDeckCanvas: React.FC<HeroDeckCanvasProps> = (props) => (
  <Canvas
    flat
    dpr={[1, props.tier === 'high' ? 2 : 1.5]}
    camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0, 10] }}
    gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    style={{ touchAction: 'pan-y' }}
  >
    <Scene {...props} />
  </Canvas>
);

export default HeroDeckCanvas;
