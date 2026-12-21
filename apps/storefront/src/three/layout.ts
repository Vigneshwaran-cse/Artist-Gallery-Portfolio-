import type { ArtworkWithDetails, Category } from '@atelier/shared-types';

/** All distances are in metres. The hall runs along -Z; "d" is distance walked from the entrance. */
export const HALL = {
  halfWidth: 3.2,
  height: 4.4,
  eyeY: 1.62,
  paintingCenterY: 1.72,
  spacing: 3.0,
  roomPad: 2.7,
  entrance: 0,
  maxFrameWidth: 2.3,
  maxFrameHeight: 2.1,
  area: 1.9,
} as const;

export const ROOM_TINTS = ['#EFD9C4', '#ECD2C4', '#E8DAC5', '#EED3BE', '#E4D6C8', '#F0DBC9', '#E9D5C0', '#EAD8CB'] as const;
export const ROOM_ACCENTS = ['#C9785F', '#B5694F', '#89917A', '#A85F48', '#8C7A6B', '#C98E6E', '#A07A5C', '#B98A78'] as const;

export interface PlacedWork {
  artwork: ArtworkWithDetails;
  index: number; // global walking order
  roomIndex: number;
  side: 1 | -1; // +1 = right wall, -1 = left wall
  x: number;
  y: number;
  z: number;
  d: number; // distance along the hall
  w: number;
  h: number;
  rotY: number;
}

export interface Room {
  id: string;
  slug: string;
  name: string;
  d0: number;
  d1: number;
  tint: string;
  accent: string;
  works: PlacedWork[];
}

export interface HallLayout {
  rooms: Room[];
  works: PlacedWork[];
  length: number;
}

/** Frame size (artwork only) from aspect ratio, keeping a constant visual weight on the wall. */
export function frameSize(
  aspect: number,
  area: number = HALL.area,
  maxW: number = HALL.maxFrameWidth,
  maxH: number = HALL.maxFrameHeight,
): { w: number; h: number } {
  const a = Number.isFinite(aspect) && aspect > 0.2 && aspect < 5 ? aspect : 0.78;
  let h = Math.sqrt(area / a);
  let w = h * a;
  if (w > maxW) {
    w = maxW;
    h = w / a;
  }
  if (h > maxH) {
    h = maxH;
    w = h * a;
  }
  return { w, h };
}

export function artworkAspect(a: Pick<ArtworkWithDetails, 'image_width' | 'image_height'>): number {
  return a.image_width && a.image_height ? a.image_width / a.image_height : 0.78;
}

/** Groups works into one room per category (category order preserved) and hangs them on alternating walls. */
export function buildHallLayout(artworks: ArtworkWithDetails[], categories: Category[]): HallLayout {
  const orderedCats = [...categories].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
  const byCat = new Map<string, ArtworkWithDetails[]>();
  const uncategorised: ArtworkWithDetails[] = [];
  for (const art of artworks) {
    if (art.category_id && orderedCats.some((c) => c.id === art.category_id)) {
      const list = byCat.get(art.category_id) ?? [];
      list.push(art);
      byCat.set(art.category_id, list);
    } else {
      uncategorised.push(art);
    }
  }
  const groups: { id: string; slug: string; name: string; items: ArtworkWithDetails[] }[] = [];
  for (const c of orderedCats) {
    const items = byCat.get(c.id);
    if (items && items.length > 0) {
      groups.push({ id: c.id, slug: c.slug, name: c.name, items: [...items].sort((a, b) => (a.gallery_order ?? 0) - (b.gallery_order ?? 0)) });
    }
  }
  if (uncategorised.length > 0) groups.push({ id: 'more', slug: 'more-works', name: 'More from the Studio', items: uncategorised });

  const rooms: Room[] = [];
  const works: PlacedWork[] = [];
  let cursor: number = HALL.entrance;
  groups.forEach((g, roomIndex) => {
    const pairs = Math.ceil(g.items.length / 2);
    const length = HALL.roomPad * 2 + Math.max(0, pairs - 1) * HALL.spacing;
    const room: Room = {
      id: g.id,
      slug: g.slug,
      name: g.name,
      d0: cursor,
      d1: cursor + length,
      tint: ROOM_TINTS[roomIndex % ROOM_TINTS.length]!,
      accent: ROOM_ACCENTS[roomIndex % ROOM_ACCENTS.length]!,
      works: [],
    };
    g.items.forEach((artwork, i) => {
      const pair = Math.floor(i / 2);
      const side: 1 | -1 = i % 2 === 0 ? -1 : 1;
      const { w, h } = frameSize(artworkAspect(artwork));
      const d = room.d0 + HALL.roomPad + pair * HALL.spacing;
      const placed: PlacedWork = {
        artwork,
        index: works.length,
        roomIndex,
        side,
        x: side * (HALL.halfWidth - 0.02),
        y: HALL.paintingCenterY,
        z: -d,
        d,
        w,
        h,
        rotY: side === 1 ? -Math.PI / 2 : Math.PI / 2,
      };
      works.push(placed);
      room.works.push(placed);
    });
    rooms.push(room);
    cursor = room.d1;
  });
  return { rooms, works, length: cursor };
}

export function roomIndexAt(layout: HallLayout, d: number): number {
  for (let i = 0; i < layout.rooms.length; i += 1) {
    if (d < layout.rooms[i]!.d1) return i;
  }
  return Math.max(0, layout.rooms.length - 1);
}

export interface FocusPose {
  camera: [number, number, number];
  look: [number, number, number];
  fov: number;
}

/** Camera pose for standing in front of a painting. `wide` = desktop (info card on the right). */
export function focusPose(work: PlacedWork, aspect: number, wide: boolean): FocusPose {
  const fov = aspect < 0.8 ? 58 : 42;
  const tan = Math.tan((fov * Math.PI) / 360);
  const share = wide ? 0.54 : 0.42;
  const distH = work.h / (share * 2 * tan);
  const distW = work.w / (0.62 * 2 * tan * aspect);
  const dist = Math.min(5.6, Math.max(1.7, distH, distW));
  const lateral = wide ? dist * 0.2 : 0;
  const camX = work.x - work.side * dist;
  const camZ = work.z + work.side * lateral;
  const lookY = wide ? work.y : work.y - work.h * 0.3;
  return { camera: [camX, work.y + 0.04, camZ], look: [work.x, lookY, camZ], fov };
}
