// 紙の絵（描いた・塗った絵）を、場面で動かす「ものの形の絵」にする。
// 形の計算は画素の配列だけで行い（Canvas に依らない）、Canvas とのやり取りは paper.ts・scene.ts が受け持つ。

import { boundingBox, fillHoles, scaleToMin } from './mask';

export type Rgba = { data: Uint8ClampedArray; width: number; height: number };

/** 切り抜いた絵を持つときの、長い辺の最大（px）。元の紙のまま持たない */
export const BITMAP_MAX = 256;

function alphaOf(img: Rgba): Uint8ClampedArray {
  const alpha = new Uint8ClampedArray(img.width * img.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = img.data[i * 4 + 3] ?? 0;
  return alpha;
}

/** src を dst の上に重ねる（src-over）。dst は不透明の前提 */
function over(dst: Uint8ClampedArray, di: number, src: Uint8ClampedArray, si: number): void {
  const a = (src[si + 3] ?? 0) / 255;
  if (a <= 0) return;
  for (let c = 0; c < 3; c++) {
    dst[di + c] = Math.round((src[si + c] ?? 0) * a + (dst[di + c] ?? 0) * (1 - a));
  }
}

/** src を dst に乗算で重ねる。白は色を変えず、黒い線だけが暗くする（線画の内側の白が、塗った色を隠さない） */
function multiply(dst: Uint8ClampedArray, di: number, src: Uint8ClampedArray, si: number): void {
  const a = (src[si + 3] ?? 0) / 255;
  if (a <= 0) return;
  for (let c = 0; c < 3; c++) {
    const factor = 1 - a + (a * (src[si + c] ?? 0)) / 255;
    dst[di + c] = Math.round((dst[di + c] ?? 0) * factor);
  }
}

/**
 * paint（描いた・塗った色。何も無い所は透明）と、あればぬりえの線画から、ものの形で切り抜いた絵を返す。
 * - おえかき（線画なし）: 描いた絵の形（外からつながらない穴は中に入れ、白で埋める）
 * - ぬりえ（線画あり）: 線画の形。塗った色は線画の中だけ、線は乗算で色の上に重ねる（白い内側は色を隠さない）（はみ出した色は持ち込まない）
 * 何も無ければ null。範囲の外は透明。
 */
export function composeCreature(paint: Rgba, lineart: Rgba | null): Rgba | null {
  const { width: w, height: h } = paint;
  if (lineart && (lineart.width !== w || lineart.height !== h)) {
    throw new Error(
      `composeCreature: 塗った絵 ${w}x${h} と線画 ${lineart.width}x${lineart.height} の大きさが違う`,
    );
  }
  const mask = fillHoles(alphaOf(lineart ?? paint), w, h);
  const box = boundingBox(mask, w, h);
  if (!box) return null;

  const out = new Uint8ClampedArray(box.w * box.h * 4);
  for (let y = 0; y < box.h; y++) {
    for (let x = 0; x < box.w; x++) {
      const si = ((box.y + y) * w + box.x + x) * 4;
      if (!mask[(box.y + y) * w + box.x + x]) continue;
      const di = (y * box.w + x) * 4;
      out[di] = out[di + 1] = out[di + 2] = 255;
      out[di + 3] = 255;
      over(out, di, paint.data, si);
      if (lineart) multiply(out, di, lineart.data, si);
    }
  }
  return { data: out, width: box.w, height: box.h };
}

/**
 * 切り抜いた絵（紙の paperSize 上で box の大きさ）を持つときの大きさ。
 * 256px 角の紙に縮めた大きさで考え、短い辺が小さすぎれば拡大し（scaleToMin）、長い辺は BITMAP_MAX に収める。
 */
export function creatureSize(
  box: { w: number; h: number },
  paperSize: number,
): { w: number; h: number } {
  const f = BITMAP_MAX / paperSize;
  const sw = box.w * f;
  const sh = box.h * f;
  const up = scaleToMin({ w: sw, h: sh });
  let w = sw * up;
  let h = sh * up;
  const long = Math.max(w, h);
  if (long > BITMAP_MAX) {
    w = (w * BITMAP_MAX) / long;
    h = (h * BITMAP_MAX) / long;
  }
  return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
}
