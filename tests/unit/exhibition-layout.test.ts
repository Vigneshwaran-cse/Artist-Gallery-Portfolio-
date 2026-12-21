import { describe, expect, it } from 'vitest';
import type { ArtworkWithDetails, Category } from '@atelier/shared-types';
import { HALL, buildHallLayout, focusPose, frameSize, roomIndexAt } from '../../apps/storefront/src/three/layout';

const cat = (id: string, order: number): Category =>
  ({ id, name: `Room ${id}`, slug: `room-${id}`, display_order: order, is_active: true } as unknown as Category);
const art = (id: string, category_id: string | null, w = 800, h = 1000): ArtworkWithDetails =>
  ({ id, title: id, slug: id, category_id, image_width: w, image_height: h, gallery_order: 0 } as unknown as ArtworkWithDetails);

describe('exhibition hall layout', () => {
  const cats = [cat('b', 2), cat('a', 1)];
  const layout = buildHallLayout([art('1', 'a'), art('2', 'a'), art('3', 'a'), art('4', 'b'), art('5', null)], cats);

  it('creates one room per non-empty category in display order, plus a room for uncategorised work', () => {
    expect(layout.rooms.map((r) => r.id)).toEqual(['a', 'b', 'more']);
    expect(layout.works).toHaveLength(5);
  });
  it('alternates walls and never overlaps rooms', () => {
    const a = layout.rooms[0]!;
    expect(a.works.map((w) => w.side)).toEqual([-1, 1, -1]);
    for (let i = 1; i < layout.rooms.length; i += 1) expect(layout.rooms[i]!.d0).toBe(layout.rooms[i - 1]!.d1);
    expect(layout.length).toBe(layout.rooms.at(-1)!.d1);
  });
  it('keeps paintings on the walls facing into the hall', () => {
    for (const w of layout.works) {
      expect(Math.abs(w.x)).toBeLessThanOrEqual(HALL.halfWidth);
      expect(w.rotY).toBe(w.side === 1 ? -Math.PI / 2 : Math.PI / 2);
    }
  });
  it('finds the room at a distance', () => {
    expect(roomIndexAt(layout, 0.1)).toBe(0);
    expect(roomIndexAt(layout, layout.rooms[1]!.d0 + 0.1)).toBe(1);
    expect(roomIndexAt(layout, 9999)).toBe(2);
  });
  it('sizes frames by aspect without exceeding limits or distorting', () => {
    for (const aspect of [0.5, 0.78, 1, 1.5, 2.4]) {
      const { w, h } = frameSize(aspect);
      expect(w).toBeLessThanOrEqual(HALL.maxFrameWidth + 1e-9);
      expect(h).toBeLessThanOrEqual(HALL.maxFrameHeight + 1e-9);
      expect(w / h).toBeCloseTo(aspect, 5);
    }
  });
  it('places the focus camera inside the hall, facing the painting', () => {
    for (const wide of [true, false]) {
      for (const w of layout.works) {
        const p = focusPose(w, wide ? 1.7 : 0.5, wide);
        expect(Math.abs(p.camera[0])).toBeLessThan(HALL.halfWidth);
        expect(Math.sign(p.look[0] - p.camera[0])).toBe(w.side);
      }
    }
  });
});
