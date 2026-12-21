import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { getArtworkImageSrc, getArtworkThumbnailSrc } from '../lib/supabase';
import { DustMotes, Petals } from './Atmosphere';
import { Frame3D } from './Frame3D';
import { HallArchitecture } from './HallArchitecture';
import { HALL, artworkAspect, focusPose, roomIndexAt, type HallLayout, type PlacedWork } from './layout';
import { loadArtTexture } from './textures';

/** Mutable navigation state shared with the DOM overlay (kept out of React state: it changes every frame). */
export interface NavState {
  cur: number; // damped distance walked
  target: number; // where the visitor is walking to
  px: number; // pointer parallax -1..1
  py: number;
  focus: number | null;
}

export interface ExhibitionCanvasProps {
  layout: HallLayout;
  nav: NavState;
  focusIndex: number | null;
  tier: 'low' | 'high';
  reduced: boolean;
  wide: boolean;
  onRoomChange: (roomIndex: number) => void;
  onProgress: (loaded: number, total: number) => void;
  onSelect: (index: number) => void;
}

const presentationPath = (w: PlacedWork) => w.artwork.preview_image_path || w.artwork.original_image_path;

const WallWork: React.FC<{
  work: PlacedWork;
  focused: boolean;
  anisotropy: number;
  canFull: boolean;
  onSelect: (i: number) => void;
}> = ({ work, focused, anisotropy, canFull, onSelect }) => {
  const [hover, setHover] = useState(false);
  const path = presentationPath(work);
  const url = getArtworkThumbnailSrc(path);
  const fullUrl = getArtworkImageSrc(path);
  useEffect(() => {
    document.body.style.cursor = hover ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover]);
  return (
    <group position={[work.x, work.y, work.z]} rotation={[0, work.rotY, 0]}>
      <Frame3D
        url={url}
        fullUrl={fullUrl}
        wantFull={focused && canFull}
        metaAspect={artworkAspect(work.artwork)}
        frameStyle={work.artwork.frame_style}
        area={HALL.area}
        maxW={HALL.maxFrameWidth}
        maxH={HALL.maxFrameHeight}
        anisotropy={anisotropy}
        mode="wall"
        hovered={hover || focused}
        onHover={setHover}
        onSelect={() => onSelect(work.index)}
      />
    </group>
  );
};

/** Preloads textures in walking order with limited concurrency and reports progress for the loading veil. */
const Preloader: React.FC<{ layout: HallLayout; anisotropy: number; onProgress: (l: number, t: number) => void }> = ({ layout, anisotropy, onProgress }) => {
  useEffect(() => {
    let alive = true;
    const urls = layout.works.map((w) => getArtworkThumbnailSrc(presentationPath(w)));
    const total = urls.length + 1;
    let done = 0;
    let next = 0;
    const tick = () => {
      done += 1;
      if (alive) onProgress(done, total);
    };
    loadArtTexture('/brand/atelier-noire-logo.webp', anisotropy).then(tick, tick);
    const worker = async () => {
      while (alive && next < urls.length) {
        const url = urls[next]!;
        next += 1;
        await loadArtTexture(url, anisotropy).then(tick, tick);
      }
    };
    void Promise.all([worker(), worker(), worker(), worker()]);
    if (urls.length === 0) onProgress(1, 1);
    return () => {
      alive = false;
    };
  }, [layout, anisotropy, onProgress]);
  return null;
};

const CameraRig: React.FC<{ layout: HallLayout; nav: NavState; reduced: boolean; wide: boolean; onRoomChange: (i: number) => void }> = ({
  layout,
  nav,
  reduced,
  wide,
  onRoomChange,
}) => {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(0, HALL.eyeY, -6));
  const room = useRef(-1);
  const light = useRef<THREE.PointLight>(null);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const move = reduced ? 40 : 2.4;
    const glide = reduced ? 40 : 4.2;

    nav.cur = THREE.MathUtils.damp(nav.cur, nav.target, move, dt);

    let pos: [number, number, number];
    let target: [number, number, number];
    let fov: number;
    const work = nav.focus !== null ? layout.works[nav.focus] : undefined;
    if (work) {
      const pose = focusPose(work, aspect, wide);
      pos = pose.camera;
      target = pose.look;
      fov = pose.fov;
    } else {
      const bob = reduced ? 0 : Math.sin(nav.cur * 2.3) * 0.014;
      pos = [nav.px * 0.55, HALL.eyeY + bob, -nav.cur];
      target = [nav.px * 2.8, HALL.eyeY - 0.06 + nav.py * 0.55, -nav.cur - 7];
      fov = aspect < 0.8 ? 64 : 46;
    }

    cam.position.x = THREE.MathUtils.damp(cam.position.x, pos[0], glide, dt);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, pos[1], glide, dt);
    cam.position.z = THREE.MathUtils.damp(cam.position.z, pos[2], work ? glide : 9, dt);
    look.current.x = THREE.MathUtils.damp(look.current.x, target[0], glide, dt);
    look.current.y = THREE.MathUtils.damp(look.current.y, target[1], glide, dt);
    look.current.z = THREE.MathUtils.damp(look.current.z, target[2], glide, dt);
    cam.lookAt(look.current);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = THREE.MathUtils.damp(cam.fov, fov, glide, dt);
      cam.updateProjectionMatrix();
    }
    if (light.current) light.current.position.set(cam.position.x, HALL.eyeY + 1.2, cam.position.z + 0.6);

    const r = roomIndexAt(layout, nav.cur);
    if (r !== room.current) {
      room.current = r;
      onRoomChange(r);
    }
  });

  return <pointLight ref={light} color="#ffd9aa" intensity={11} distance={11} decay={1.7} />;
};

const Scene: React.FC<ExhibitionCanvasProps> = ({ layout, nav, focusIndex, tier, reduced, wide, onRoomChange, onProgress, onSelect }) => {
  const { gl } = useThree();
  const anisotropy = Math.min(tier === 'high' ? 8 : 2, gl.capabilities.getMaxAnisotropy());
  const canFull = tier === 'high' && gl.capabilities.maxTextureSize >= 4096;
  const [logo, setLogo] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    loadArtTexture('/brand/atelier-noire-logo.webp', anisotropy).then((t) => alive && setLogo(t), () => undefined);
    return () => {
      alive = false;
    };
  }, [anisotropy]);
  const works = useMemo(() => layout.works, [layout]);

  return (
    <>
      <color attach="background" args={['#efe0cd']} />
      <fog attach="fog" args={['#efe0cd', 9, 34]} />
      <ambientLight intensity={1.55} color="#fff1e0" />
      <hemisphereLight args={['#fff6ea', '#b98f70', 1.1]} />
      <directionalLight position={[0, 5, 2]} intensity={0.9} color="#ffe2bf" />
      <CameraRig layout={layout} nav={nav} reduced={reduced} wide={wide} onRoomChange={onRoomChange} />
      <Preloader layout={layout} anisotropy={anisotropy} onProgress={onProgress} />
      <HallArchitecture layout={layout} logoTexture={logo} />
      {works.map((w) => (
        <WallWork key={w.artwork.id} work={w} focused={focusIndex === w.index} anisotropy={anisotropy} canFull={canFull} onSelect={onSelect} />
      ))}
      {!reduced && <DustMotes count={tier === 'high' ? 240 : 110} />}
      {!reduced && <Petals count={tier === 'high' ? 34 : 14} />}
    </>
  );
};

const ExhibitionCanvas: React.FC<ExhibitionCanvasProps> = (props) => (
  <Canvas
    flat
    dpr={[1, props.tier === 'high' ? 2 : 1.25]}
    camera={{ fov: 46, near: 0.1, far: 90, position: [0, HALL.eyeY, 3.5] }}
    gl={{ antialias: props.tier === 'high', powerPreference: 'high-performance', alpha: false }}
    style={{ touchAction: 'none' }}
  >
    <Scene {...props} />
  </Canvas>
);

export default ExhibitionCanvas;
