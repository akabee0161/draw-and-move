import { describe, expect, it } from 'vitest';
import { BITMAP_MAX, type Rgba, composeCreature, creatureSize } from './creature';

/** 文字の絵から RGBA を作る。キーの色で塗る（. は透明） */
function rgbaFrom(rows: string[], colors: Record<string, [number, number, number, number]>): Rgba {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  const data = new Uint8ClampedArray(width * height * 4);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const c = colors[ch];
      if (c) data.set(c, (y * width + x) * 4);
    });
  });
  return { data, width, height };
}

function px(img: Rgba, x: number, y: number): number[] {
  const i = (y * img.width + x) * 4;
  return [...img.data.slice(i, i + 4)];
}

const RED: [number, number, number, number] = [255, 0, 0, 255];
const BLACK: [number, number, number, number] = [0, 0, 0, 255];
const WHITE: [number, number, number, number] = [255, 255, 255, 255];

describe('composeCreature (おえかき: 描いた絵だけ)', () => {
  it('crops to the shape and keeps the colour', () => {
    const paint = rgbaFrom(['......', '..RR..', '..RR..', '......'], { R: RED });
    const out = composeCreature(paint, null);
    expect(out).not.toBeNull();
    expect(out?.width).toBe(2);
    expect(out?.height).toBe(2);
    expect(px(out as Rgba, 0, 0)).toEqual([255, 0, 0, 255]);
  });

  it('puts the hole of a ring inside the shape, painted white', () => {
    const paint = rgbaFrom(['RRRRR', 'R...R', 'R...R', 'RRRRR'], { R: RED });
    const out = composeCreature(paint, null) as Rgba;
    expect(px(out, 2, 1)).toEqual(WHITE);
    expect(px(out, 0, 0)).toEqual([255, 0, 0, 255]);
  });

  it('leaves the outside transparent', () => {
    const paint = rgbaFrom(['RRR', 'R..', 'RRR'], { R: RED });
    const out = composeCreature(paint, null) as Rgba;
    // C の字のすきまは外につながるので、穴にならない
    expect(px(out, 2, 1)[3]).toBe(0);
  });

  it('returns null when nothing is drawn', () => {
    const paint = rgbaFrom(['....', '....'], {});
    expect(composeCreature(paint, null)).toBeNull();
  });

  it('rejects images of different sizes, naming them', () => {
    const paint = rgbaFrom(['..'], {});
    const lineart = rgbaFrom(['...'], {});
    expect(() => composeCreature(paint, lineart)).toThrow(/2x1.*3x1/);
  });
});

describe('composeCreature (ぬりえ: 線画の形で、はみ出した色は持ち込まない)', () => {
  // 線画: 黒い枠（#）と、中の白（w）。外は透明
  const lineart = rgbaFrom(['.....', '.###.', '.#w#.', '.###.', '.....'], { '#': BLACK, w: WHITE });

  it('uses the line art as the shape, with the inside white when nothing is coloured', () => {
    const paint = rgbaFrom(['.....', '.....', '.....', '.....', '.....'], {});
    const out = composeCreature(paint, lineart) as Rgba;
    expect(out).not.toBeNull();
    expect(out.width).toBe(3);
    expect(out.height).toBe(3);
    expect(px(out, 0, 0)).toEqual(BLACK);
    expect(px(out, 1, 1)).toEqual(WHITE);
  });

  it('shows the colour inside the line art', () => {
    const art = rgbaFrom(['#####', '#www#', '#www#', '#####'], { '#': BLACK, w: WHITE });
    const paint = rgbaFrom(['.....', '..R..', '.....', '.....'], { R: RED });
    const out = composeCreature(paint, art) as Rgba;
    expect(px(out, 2, 1)).toEqual([255, 0, 0, 255]);
  });

  it('does not bring colour that spilled outside the line art', () => {
    const art = rgbaFrom(['.....', '.###.', '.#w#.', '.###.', '.....'], { '#': BLACK, w: WHITE });
    const paint = rgbaFrom(['R....', '.....', '.....', '.....', '....R'], { R: RED });
    const out = composeCreature(paint, art) as Rgba;
    // 形は線画の範囲（3x3）だけ。外の赤い色は入らない
    expect(out.width).toBe(3);
    expect(out.height).toBe(3);
    for (let y = 0; y < out.height; y++) {
      for (let x = 0; x < out.width; x++) {
        const [r, g, b] = px(out, x, y);
        expect(!(r === 255 && g === 0 && b === 0)).toBe(true);
      }
    }
  });

  it('draws the line on top of the colour', () => {
    const art = rgbaFrom(['###', '#w#', '###'], { '#': BLACK, w: WHITE });
    const paint = rgbaFrom(['RRR', 'RRR', 'RRR'], { R: RED });
    const out = composeCreature(paint, art) as Rgba;
    expect(px(out, 0, 0)).toEqual(BLACK);
    expect(px(out, 1, 1)).toEqual([255, 0, 0, 255]);
  });

  it('returns null when the line art itself is empty', () => {
    const art = rgbaFrom(['...', '...'], {});
    const paint = rgbaFrom(['RRR', 'RRR'], { R: RED });
    expect(composeCreature(paint, art)).toBeNull();
  });
});

describe('creatureSize', () => {
  it('keeps the long side within BITMAP_MAX', () => {
    expect(BITMAP_MAX).toBe(256);
    const size = creatureSize({ w: 512, h: 256 }, 512);
    expect(Math.max(size.w, size.h)).toBeLessThanOrEqual(BITMAP_MAX);
    expect(size).toEqual({ w: 256, h: 128 });
  });

  it('shrinks a paper-sized drawing to a 256 square', () => {
    expect(creatureSize({ w: 512, h: 512 }, 512)).toEqual({ w: 256, h: 256 });
  });

  it('scales a small drawing up so its short side reaches 64 (on a 256 paper)', () => {
    // 紙 512 上で 40x40 → 紙 256 上で 20x20 → 64 に近づけるため 3.2 倍
    const size = creatureSize({ w: 40, h: 40 }, 512);
    expect(size.w).toBe(64);
    expect(size.h).toBe(64);
  });

  it('never makes a side shorter than 1 pixel', () => {
    const size = creatureSize({ w: 1, h: 200 }, 512);
    expect(size.w).toBeGreaterThanOrEqual(1);
    expect(size.h).toBeLessThanOrEqual(BITMAP_MAX);
  });
});
