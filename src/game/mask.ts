// 紙の絵を「ものの形」に切り抜く計算。画面に依らない純粋な関数（Canvas・DOM を使わない）。

/** この値より大きいアルファの画素を「絵がある」とする */
const DEFAULT_THRESHOLD = 16;

/** 形の短い辺の最小（256px 角の紙で）。これより小さい形は拡大する */
export const MIN_SIDE = 64;
const MAX_SCALE = 4;

export type Box = { x: number; y: number; w: number; h: number };

/**
 * アルファ（0〜255 の行列。行ごとに左から右）から、ものの形（絵のある所は 1、無い所は 0）を返す。
 * 外からつながらない穴（輪の中・すきまで囲まれた所）は、中に入れる。外からつながるすきま（C の字）は穴にしない。
 */
export function fillHoles(
  alpha: Uint8ClampedArray,
  w: number,
  h: number,
  threshold = DEFAULT_THRESHOLD,
): Uint8Array {
  if (alpha.length !== w * h) {
    throw new Error(`fillHoles: alpha の長さ ${alpha.length} が ${w}x${h} と合わない`);
  }
  // 外（紙の四辺から、絵の無い画素だけをたどってつながる所）に印を付ける
  const outside = new Uint8Array(w * h);
  const stack: number[] = [];
  const visit = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (outside[i] || (alpha[i] ?? 0) > threshold) return;
    outside[i] = 1;
    stack.push(i);
  };
  for (let x = 0; x < w; x++) {
    visit(x, 0);
    visit(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    visit(0, y);
    visit(w - 1, y);
  }
  while (stack.length > 0) {
    const i = stack.pop() as number;
    const x = i % w;
    const y = (i - x) / w;
    visit(x + 1, y);
    visit(x - 1, y);
    visit(x, y + 1);
    visit(x, y - 1);
  }
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = outside[i] ? 0 : 1;
  return mask;
}

/** 形のある範囲（余白なし）。何も無いときは null */
export function boundingBox(mask: Uint8Array, w: number, h: number): Box | null {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** 形の短い辺が MIN_SIDE になる倍率（大きい形は 1。上限は 4） */
export function scaleToMin(box: { w: number; h: number }): number {
  const short = Math.min(box.w, box.h);
  if (short >= MIN_SIDE) return 1;
  return Math.min(MAX_SCALE, MIN_SIDE / Math.max(1, short));
}
