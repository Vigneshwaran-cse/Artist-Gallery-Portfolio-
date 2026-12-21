import { useEffect, useState } from 'react';
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
loader.setCrossOrigin('anonymous');
const cache = new Map<string, Promise<THREE.Texture>>();

/** Loads (and caches) an artwork image as a colour-accurate texture. */
export function loadArtTexture(url: string, anisotropy = 4): Promise<THREE.Texture> {
  const hit = cache.get(url);
  if (hit) return hit;
  const promise = new Promise<THREE.Texture>((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = anisotropy;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        resolve(tex);
      },
      undefined,
      (err) => {
        cache.delete(url);
        reject(err);
      },
    );
  });
  cache.set(url, promise);
  return promise;
}

export interface ArtTextureState {
  texture: THREE.Texture | null;
  aspect: number | null;
  upgraded: boolean;
}

/** Thumbnail first; optionally upgrades to the full-resolution image when `wantFull` becomes true. */
export function useArtTexture(url: string, fullUrl: string, wantFull: boolean, anisotropy: number): ArtTextureState {
  const [state, setState] = useState<ArtTextureState>({ texture: null, aspect: null, upgraded: false });

  useEffect(() => {
    let alive = true;
    if (!url) return undefined;
    loadArtTexture(url, anisotropy)
      .then((tex) => {
        if (!alive) return;
        const img = tex.image as { width: number; height: number };
        setState((prev) => (prev.upgraded ? prev : { texture: tex, aspect: img.width / img.height, upgraded: false }));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [url, anisotropy]);

  useEffect(() => {
    if (!wantFull || !fullUrl || fullUrl === url) return undefined;
    let alive = true;
    loadArtTexture(fullUrl, anisotropy)
      .then((tex) => {
        if (!alive) return;
        const img = tex.image as { width: number; height: number };
        setState({ texture: tex, aspect: img.width / img.height, upgraded: true });
      })
      .catch(() => undefined); // keep the thumbnail if the full image is unavailable
    return () => {
      alive = false;
    };
  }, [wantFull, fullUrl, url, anisotropy]);

  return state;
}

/* ---------------- Procedural textures (no network, created once) ---------------- */

const procedural = new Map<string, THREE.Texture>();

function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true): THREE.Texture {
  const hit = procedural.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  procedural.set(key, tex);
  return tex;
}

/** Soft dark blob used as the contact shadow behind every frame. */
export function shadowTexture(): THREE.Texture {
  return canvasTexture('shadow', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    g.addColorStop(0, 'rgba(40,22,12,0.62)');
    g.addColorStop(0.55, 'rgba(40,22,12,0.28)');
    g.addColorStop(1, 'rgba(40,22,12,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

/** Warm wash of light a picture lamp throws on the wall. */
export function lightPoolTexture(): THREE.Texture {
  return canvasTexture('pool', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 40, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,226,176,0.95)');
    g.addColorStop(0.5, 'rgba(255,214,160,0.35)');
    g.addColorStop(1, 'rgba(255,214,160,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

/** Diagonal sheen that appears across the glass on hover. */
export function sheenTexture(): THREE.Texture {
  return canvasTexture('sheen', 128, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,248,235,0.9)');
    g.addColorStop(0.58, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

/** Oak-style plank floor. */
export function woodTexture(): THREE.Texture {
  const tex = canvasTexture('wood', 512, 512, (ctx) => {
    const planks = 6;
    const pw = 512 / planks;
    for (let i = 0; i < planks; i += 1) {
      const tone = 150 + Math.floor(((i * 53) % 40) - 20);
      ctx.fillStyle = `rgb(${tone + 40},${tone - 6},${tone - 52})`;
      ctx.fillRect(i * pw, 0, pw, 512);
      for (let k = 0; k < 46; k += 1) {
        ctx.strokeStyle = `rgba(70,38,20,${0.05 + ((k * 7) % 10) / 120})`;
        ctx.lineWidth = 1;
        const x = i * pw + ((k * 37) % pw);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 4, 170, x - 5, 340, x + 2, 512);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(50,26,12,0.55)';
      ctx.fillRect(i * pw, 0, 1.5, 512);
      const cut = (i * 211) % 400;
      ctx.fillRect(i * pw, 80 + cut / 2, pw, 1.2);
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Sun falling through a mullioned window onto the floor. */
export function windowLightTexture(): THREE.Texture {
  return canvasTexture('window', 256, 512, (ctx) => {
    ctx.clearRect(0, 0, 256, 512);
    const panes = [
      [18, 18, 104, 232],
      [134, 18, 104, 232],
      [18, 262, 104, 232],
      [134, 262, 104, 232],
    ] as const;
    for (const [x, y, w, h] of panes) {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, 'rgba(255,236,196,0.95)');
      g.addColorStop(1, 'rgba(255,216,160,0.55)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
    }
  });
}

/** Round, soft particle sprite for dust motes. */
export function moteTexture(): THREE.Texture {
  return canvasTexture('mote', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,240,214,1)');
    g.addColorStop(0.4, 'rgba(255,228,190,0.45)');
    g.addColorStop(1, 'rgba(255,228,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}
