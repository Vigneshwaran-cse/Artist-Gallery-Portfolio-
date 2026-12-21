import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { moteTexture } from './textures';

/** Deterministic pseudo-random so scenes look identical between renders. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Golden dust motes drifting through the sunlight; the cloud follows the camera along the hall. */
export const DustMotes: React.FC<{ count?: number; follow?: boolean; spread?: [number, number, number]; size?: number }> = ({
  count = 220,
  follow = true,
  spread = [3, 4, 11],
  size = 0.09,
}) => {
  const { camera } = useThree();
  const points = useRef<THREE.Points>(null);
  const tex = useMemo(() => moteTexture(), []);
  const base = useMemo(() => {
    const r = rng(7);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = (r() * 2 - 1) * spread[0];
      arr[i * 3 + 1] = r() * spread[1];
      arr[i * 3 + 2] = (r() * 2 - 1) * spread[2];
    }
    return arr;
  }, [count, spread]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
    return g;
  }, [base]);

  useFrame(({ clock }) => {
    const p = points.current;
    if (!p) return;
    const t = clock.elapsedTime;
    const attr = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i += 1) {
      attr.setXYZ(
        i,
        base[i * 3]! + Math.sin(t * 0.15 + i) * 0.25,
        (base[i * 3 + 1]! + t * 0.03 * (1 + (i % 5) * 0.2)) % spread[1],
        base[i * 3 + 2]! + Math.cos(t * 0.12 + i * 1.7) * 0.25,
      );
    }
    attr.needsUpdate = true;
    if (follow) p.position.z = camera.position.z;
  });

  return (
    <points ref={points} geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={size} sizeAttenuation transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.75} color="#ffe6bd" />
    </points>
  );
};

function petalShape(): THREE.ShapeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(0.55, -0.35, 0.5, 0.45, 0, 0.62);
  s.bezierCurveTo(-0.5, 0.45, -0.55, -0.35, 0, -0.5);
  return new THREE.ShapeGeometry(s, 8);
}

/** Rose petals tumbling slowly down through the air. */
export const Petals: React.FC<{ count?: number; follow?: boolean; area?: [number, number, number]; scale?: number }> = ({
  count = 30,
  follow = true,
  area = [3, 4.4, 9],
  scale = 0.11,
}) => {
  const { camera } = useThree();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => petalShape(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => {
    const r = rng(21);
    return Array.from({ length: count }, () => ({
      x: (r() * 2 - 1) * area[0],
      y: r() * area[1],
      z: (r() * 2 - 1) * area[2],
      fall: 0.12 + r() * 0.16,
      sway: 0.3 + r() * 0.6,
      phase: r() * Math.PI * 2,
      spin: new THREE.Vector3(0.4 + r(), 0.3 + r(), 0.3 + r()),
      s: 0.7 + r() * 0.9,
    }));
  }, [count, area]);

  React.useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const palette = ['#D9A092', '#C97C6B', '#E7BBAA', '#B9604F'].map((c) => new THREE.Color(c));
    seeds.forEach((_, i) => m.setColorAt(i, palette[i % palette.length]!));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [seeds]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime;
    seeds.forEach((p, i) => {
      const y = area[1] - ((p.y + t * p.fall) % area[1]);
      dummy.position.set(p.x + Math.sin(t * p.sway + p.phase) * 0.5, y, p.z + Math.cos(t * p.sway * 0.8 + p.phase) * 0.4);
      dummy.rotation.set(t * p.spin.x + p.phase, t * p.spin.y, t * p.spin.z);
      dummy.scale.setScalar(scale * p.s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (follow) m.position.z = camera.position.z;
  });

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, count]} frustumCulled={false}>
      <meshLambertMaterial side={THREE.DoubleSide} transparent opacity={0.92} />
    </instancedMesh>
  );
};
