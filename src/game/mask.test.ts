import { describe, expect, it } from 'vitest';
import { MIN_SIDE, boundingBox, fillHoles, scaleToMin } from './mask';

/** 文字の絵（# が絵のある画素）からアルファの行列を作る */
function alphaFrom(
  rows: string[],
  value = 255,
): { alpha: Uint8ClampedArray; w: number; h: number } {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const alpha = new Uint8ClampedArray(w * h);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '#') alpha[y * w + x] = value;
    });
  });
  return { alpha, w, h };
}

function render(mask: Uint8Array, w: number, h: number): string[] {
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => (mask[y * w + x] ? '#' : '.')).join(''),
  );
}

describe('fillHoles', () => {
  it('puts the hole of a ring inside the shape', () => {
    const { alpha, w, h } = alphaFrom([
      '.......',
      '.#####.',
      '.#...#.',
      '.#...#.',
      '.#####.',
      '.......',
    ]);
    expect(render(fillHoles(alpha, w, h), w, h)).toEqual([
      '.......',
      '.#####.',
      '.#####.',
      '.#####.',
      '.#####.',
      '.......',
    ]);
  });

  it('does not fill a gap that is connected to the outside (a C shape)', () => {
    const { alpha, w, h } = alphaFrom([
      '.......',
      '.#####.',
      '.#.....',
      '.#.....',
      '.#####.',
      '.......',
    ]);
    expect(render(fillHoles(alpha, w, h), w, h)).toEqual([
      '.......',
      '.#####.',
      '.#.....',
      '.#.....',
      '.#####.',
      '.......',
    ]);
  });

  it('returns all zeros when there is nothing', () => {
    const { alpha, w, h } = alphaFrom(['....', '....']);
    expect([...fillHoles(alpha, w, h)]).toEqual(new Array(8).fill(0));
  });

  it('treats pixels at or below the threshold as empty', () => {
    const { alpha, w, h } = alphaFrom(['.##.'], 10);
    expect([...fillHoles(alpha, w, h, 16)]).toEqual([0, 0, 0, 0]);
    expect([...fillHoles(alpha, w, h, 5)]).toEqual([0, 1, 1, 0]);
  });

  it('fills a hole even when the shape touches the edge of the paper', () => {
    const { alpha, w, h } = alphaFrom(['#####', '#...#', '#####']);
    expect(render(fillHoles(alpha, w, h), w, h)).toEqual(['#####', '#####', '#####']);
  });

  it('rejects a matrix whose size does not match', () => {
    expect(() => fillHoles(new Uint8ClampedArray(5), 2, 3)).toThrow(/2x3/);
  });
});

describe('boundingBox', () => {
  it('returns the range of the shape without margin', () => {
    const { alpha, w, h } = alphaFrom(['......', '..##..', '..#...', '......']);
    expect(boundingBox(fillHoles(alpha, w, h), w, h)).toEqual({ x: 2, y: 1, w: 2, h: 2 });
  });

  it('returns null when there is nothing', () => {
    expect(boundingBox(new Uint8Array(12), 4, 3)).toBeNull();
  });
});

describe('scaleToMin', () => {
  it('is 1 for a shape that is big enough', () => {
    expect(MIN_SIDE).toBe(64);
    expect(scaleToMin({ w: 200, h: 100 })).toBe(1);
    expect(scaleToMin({ w: 64, h: 64 })).toBe(1);
  });

  it('scales a small shape up so the short side reaches MIN_SIDE', () => {
    expect(scaleToMin({ w: 200, h: 32 })).toBe(2);
    expect(scaleToMin({ w: 32, h: 40 })).toBe(2);
  });

  it('never scales by more than 4', () => {
    expect(scaleToMin({ w: 100, h: 2 })).toBe(4);
    expect(scaleToMin({ w: 1, h: 1 })).toBe(4);
  });
});
