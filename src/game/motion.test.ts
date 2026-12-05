import { describe, expect, it } from 'vitest';
import { type Motion, motionForCategory, motionForScene, poseAt, sceneForCategory } from './motion';

const AREA = { w: 800, h: 400 };
const MOTIONS: Motion[] = ['swim', 'fly', 'hop'];

/** 0 から 60 秒まで 50 ミリ秒ごとの時刻 */
const TIMES = Array.from({ length: 1200 }, (_, i) => i * 50);

describe('poseAt', () => {
  it('returns the same pose for the same input', () => {
    for (const motion of MOTIONS) {
      expect(poseAt(motion, 1234, AREA, 7)).toEqual(poseAt(motion, 1234, AREA, 7));
    }
  });

  it('never leaves the area, at any time, for any seed', () => {
    for (const motion of MOTIONS) {
      for (const seed of [0, 1, 2, 3, 99, 12345]) {
        for (const t of TIMES) {
          const p = poseAt(motion, t, AREA, seed);
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x).toBeLessThanOrEqual(AREA.w);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.y).toBeLessThanOrEqual(AREA.h);
        }
      }
    }
  });

  it('swims across and turns back at the ends (flip changes)', () => {
    const poses = TIMES.map((t) => poseAt('swim', t, AREA, 3));
    expect(new Set(poses.map((p) => p.flip)).size).toBe(2);
    const xs = poses.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(AREA.w * 0.5);
    // 向きを変えるのは端のあたりだけ（flip が変わる時刻の x は端に近い）
    poses.forEach((p, i) => {
      const prev = poses[i - 1];
      if (prev && prev.flip !== p.flip) {
        const nearEdge = Math.min(p.x, AREA.w - p.x);
        expect(nearEdge).toBeLessThan(AREA.w * 0.15);
      }
    });
  });

  it('flies up and down (y changes a lot)', () => {
    const ys = TIMES.map((t) => poseAt('fly', t, AREA, 5).y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(AREA.h * 0.1);
  });

  it('hops: touches the ground and rises above it, never below the ground', () => {
    const ys = TIMES.map((t) => poseAt('hop', t, AREA, 2).y);
    expect(Math.max(...ys)).toBeLessThanOrEqual(AREA.h);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(AREA.h * 0.03);
  });

  it('puts pictures with different seeds in different places', () => {
    for (const motion of MOTIONS) {
      const a = poseAt(motion, 5000, AREA, 1);
      const b = poseAt(motion, 5000, AREA, 2);
      expect(a.x !== b.x || a.y !== b.y).toBe(true);
    }
  });

  it('keeps the angle small enough to look natural', () => {
    for (const motion of MOTIONS) {
      for (const t of TIMES) {
        expect(Math.abs(poseAt(motion, t, AREA, 4).angle)).toBeLessThanOrEqual(30);
      }
    }
  });

  it('rejects an area with no size', () => {
    expect(() => poseAt('swim', 0, { w: 0, h: 100 }, 1)).toThrow(/area/);
  });
});

describe('scenes and motions', () => {
  it('maps a scene to a motion', () => {
    expect(motionForScene('sea')).toBe('swim');
    expect(motionForScene('sky')).toBe('fly');
    expect(motionForScene('field')).toBe('hop');
  });

  it('maps a category to a motion', () => {
    expect(motionForCategory('sea')).toBe('swim');
    expect(motionForCategory('insect')).toBe('fly');
    for (const c of ['animal', 'vegetable', 'food']) expect(motionForCategory(c)).toBe('hop');
  });

  it('maps a category to a scene', () => {
    expect(sceneForCategory('sea')).toBe('sea');
    expect(sceneForCategory('insect')).toBe('sky');
    for (const c of ['animal', 'vegetable', 'food']) expect(sceneForCategory(c)).toBe('field');
  });

  it('throws for an unknown category, naming it', () => {
    expect(() => motionForCategory('robot')).toThrow(/robot/);
    expect(() => sceneForCategory('robot')).toThrow(/robot/);
  });
});
