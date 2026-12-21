import React, { useMemo } from 'react';
import * as THREE from 'three';
import { HALL, type HallLayout, type Room } from './layout';
import { woodTexture, windowLightTexture } from './textures';

const W = HALL.halfWidth;
const H = HALL.height;
const VESTIBULE = 7;

/** Wall with an arched doorway cut out of it (spans the full hall cross-section). */
function useArchGeometry(): THREE.ExtrudeGeometry {
  return useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-W, 0);
    shape.lineTo(W, 0);
    shape.lineTo(W, H);
    shape.lineTo(-W, H);
    shape.lineTo(-W, 0);
    const hole = new THREE.Path();
    const hw = 2.05;
    const spring = 2.35;
    hole.moveTo(-hw, 0);
    hole.lineTo(-hw, spring);
    hole.absellipse(0, spring, hw, 1.25, Math.PI, 0, true, 0);
    hole.lineTo(hw, 0);
    hole.lineTo(-hw, 0);
    shape.holes.push(hole);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: false, curveSegments: 28 });
  }, []);
}

const Portal: React.FC<{ d: number; color: string; geometry: THREE.ExtrudeGeometry }> = ({ d, color, geometry }) => (
  <mesh geometry={geometry} position={[0, 0, -d + 0.21]}>
    <meshLambertMaterial color={color} />
  </mesh>
);

const RoomShell: React.FC<{ room: Room }> = ({ room }) => {
  const len = room.d1 - room.d0;
  const zc = -(room.d0 + room.d1) / 2;
  const dado = useMemo(() => new THREE.Color(room.tint).multiplyScalar(0.86), [room.tint]);
  return (
    <group position={[0, 0, zc]}>
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * W, 0, 0]} rotation={[0, side === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}>
          <mesh position={[0, H / 2, 0]}>
            <planeGeometry args={[len, H]} />
            <meshLambertMaterial color={room.tint} />
          </mesh>
          {/* low skirting band + baseboard (kept below the lowest frame edge) */}
          <mesh position={[0, 0.12, 0.004]}>
            <planeGeometry args={[len, 0.24]} />
            <meshLambertMaterial color={dado} />
          </mesh>
          <mesh position={[0, 0.08, 0.025]}>
            <boxGeometry args={[len, 0.16, 0.05]} />
            <meshLambertMaterial color="#F3EBDD" />
          </mesh>
          {/* cornice */}
          <mesh position={[0, H - 0.1, 0.07]}>
            <boxGeometry args={[len, 0.2, 0.14]} />
            <meshLambertMaterial color="#F7F1E8" />
          </mesh>
          {/* warm cove light under the cornice */}
          <mesh position={[0, H - 0.23, 0.04]}>
            <boxGeometry args={[len, 0.03, 0.03]} />
            <meshBasicMaterial color={room.accent} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* ceiling light bars */}
      {Array.from({ length: Math.max(1, Math.floor(len / 3)) }).map((_, i, arr) => (
        <mesh key={i} position={[0, H - 0.03, (i - (arr.length - 1) / 2) * 3]}>
          <boxGeometry args={[1.6, 0.04, 0.5]} />
          <meshBasicMaterial color="#fff1d6" toneMapped={false} />
        </mesh>
      ))}
      {/* sunlight through the high windows, falling on the boards */}
      {room.works.length > 0 && (
        <>
          <SunPatch z={-len * 0.18} x={-1.1} />
          <SunPatch z={len * 0.2} x={1.2} />
        </>
      )}
    </group>
  );
};

const SunPatch: React.FC<{ x: number; z: number }> = ({ x, z }) => {
  const tex = useMemo(() => windowLightTexture(), []);
  return (
    <mesh position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0.5]} renderOrder={1}>
      <planeGeometry args={[2.5, 4.8]} />
      <meshBasicMaterial map={tex} transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
};

/** Floor, ceiling, walls, doorways and light — one shell per category room, plus the entrance vestibule. */
export const HallArchitecture: React.FC<{ layout: HallLayout; logoTexture?: THREE.Texture | null }> = ({ layout, logoTexture }) => {
  const arch = useArchGeometry();
  const floorTex = useMemo(() => {
    const t = woodTexture().clone();
    t.needsUpdate = true;
    t.repeat.set(2 * W / 2.4, (layout.length + VESTIBULE + 6) / 2.4);
    return t;
  }, [layout.length]);
  const total = layout.length + VESTIBULE + 3;
  const zc = -(layout.length - VESTIBULE + 3) / 2;

  return (
    <group>
      {/* floor & ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zc]}>
        <planeGeometry args={[W * 2, total]} />
        <meshStandardMaterial map={floorTex} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, zc]}>
        <planeGeometry args={[W * 2, total]} />
        <meshLambertMaterial color="#F5ECDD" />
      </mesh>

      {/* entrance vestibule */}
      <RoomShell room={{ id: 'vestibule', slug: 'vestibule', name: '', d0: -VESTIBULE, d1: 0, tint: '#EFE3D3', accent: '#D8B6A5', works: [] }} />
      <mesh position={[0, H / 2, VESTIBULE]}>
        <planeGeometry args={[W * 2, H]} />
        <meshLambertMaterial color="#EFE3D3" side={THREE.DoubleSide} />
      </mesh>
      {logoTexture &&
        ([-1, 1] as const).map((side) => (
          <mesh key={side} position={[side * (W - 0.03), 2.15, 3.4]} rotation={[0, side === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}>
            <planeGeometry args={[2.7, 0.9]} />
            <meshBasicMaterial map={logoTexture} toneMapped={false} />
          </mesh>
        ))}

      {/* rooms + doorways */}
      {layout.rooms.map((room) => (
        <React.Fragment key={room.id}>
          <RoomShell room={room} />
          <Portal d={room.d0} color={room.tint} geometry={arch} />
        </React.Fragment>
      ))}

      {/* closing wall */}
      <mesh position={[0, H / 2, -(layout.length + 0.4)]}>
        <planeGeometry args={[W * 2, H]} />
        <meshLambertMaterial color="#EAD8CB" />
      </mesh>
      <mesh position={[0, 1.9, -(layout.length + 0.38)]}>
        <planeGeometry args={[3.4, 3.8]} />
        <meshBasicMaterial color="#ffe9c9" transparent opacity={0.16} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};
