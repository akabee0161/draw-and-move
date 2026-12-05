// 時刻から、動く絵の位置・向き・傾きを返す。画面に依らない純粋な関数。
// 位置 (x, y) は絵の中心で、必ず area（0..w, 0..h）の中に収まる。絵の大きさの分の余白は、呼ぶ側が area を狭めて決める。

import type { Scene } from './stage';

export type Motion = 'swim' | 'fly' | 'hop';
export type Pose = {
  x: number;
  y: number;
  /** 傾き（度）。±30 以内 */
  angle: number;
  /** 左へ進んでいるとき true（絵を左右に反転する） */
  flip: boolean;
};

/** seed と番号から、0 以上 1 未満の値を決める（1 つごとに違う動きにするため） */
function rand01(seed: number, k: number): number {
  const n = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

/** 0→1→0 と往復する三角波（u は進んだ長さ。2 で 1 往復）と、左へ進んでいるか */
function pingPong(u: number): { v: number; back: boolean } {
  const m = ((u % 2) + 2) % 2;
  return m < 1 ? { v: m, back: false } : { v: 2 - m, back: true };
}

const MARGIN = 0.08;

export function poseAt(
  motion: Motion,
  t: number,
  area: { w: number; h: number },
  seed: number,
): Pose {
  if (!(area.w > 0 && area.h > 0)) {
    throw new Error(`poseAt: area の大きさが 0 以下: ${area.w}x${area.h}`);
  }
  const sec = t / 1000;
  const left = area.w * MARGIN;
  const span = area.w * (1 - 2 * MARGIN);

  if (motion === 'swim') {
    // 横に進み、端で折り返す。深さは 1 つごとに違い、ゆるやかに上下する
    const speed = (0.1 + 0.05 * rand01(seed, 1)) * area.w; // 1 秒に進む長さ
    const { v, back } = pingPong((sec * speed) / span + rand01(seed, 2) * 2);
    const baseY = area.h * (0.2 + 0.6 * rand01(seed, 3));
    const wobble = Math.sin(sec * 1.6 + rand01(seed, 4) * 6.28);
    return {
      x: left + v * span,
      y: baseY + wobble * area.h * 0.03,
      angle: wobble * 6,
      flip: back,
    };
  }

  if (motion === 'fly') {
    // ふわふわと、場面の上のほうを漂う。進む向きは、横の動きの向き
    const px = rand01(seed, 5) * 6.28;
    const py = rand01(seed, 6) * 6.28;
    const fx = 0.18 + 0.1 * rand01(seed, 7);
    const fy = 0.5 + 0.3 * rand01(seed, 8);
    const sx = Math.sin(sec * fx + px);
    const dx = Math.cos(sec * fx + px);
    const sy = Math.sin(sec * fy + py);
    return {
      x: left + ((sx + 1) / 2) * span,
      y: area.h * (0.12 + 0.4 * ((sy + 1) / 2)),
      angle: dx * 12,
      flip: dx < 0,
    };
  }

  // hop: 地面（area.h の少し上）を左右に進みながら、はねる
  const speed = (0.05 + 0.03 * rand01(seed, 9)) * area.w;
  const { v, back } = pingPong((sec * speed) / span + rand01(seed, 10) * 2);
  const period = 0.9 + 0.4 * rand01(seed, 11);
  const phase = (sec / period + rand01(seed, 12)) % 1;
  const lift = Math.sin(Math.PI * phase); // 0（着地）→ 1（いちばん高い）→ 0
  const ground = area.h * 0.85;
  return {
    x: left + v * span,
    y: ground - lift * area.h * 0.18,
    angle: (back ? -1 : 1) * (lift - 0.5) * 16,
    flip: back,
  };
}

export function motionForScene(scene: Scene): Motion {
  return { sea: 'swim', sky: 'fly', field: 'hop' }[scene] as Motion;
}

/** 種類（items.json の categories の key）で動きを決める。みずのいきもの＝泳ぐ・むし＝飛ぶ・それ以外＝跳ねる */
export function motionForCategory(category: string): Motion {
  return motionForScene(sceneForCategory(category));
}

/** 種類で場面を決める。みずのいきもの＝うみ・むし＝そら・それ以外＝のはら。知らない種類は止める */
export function sceneForCategory(category: string): Scene {
  switch (category) {
    case 'sea':
      return 'sea';
    case 'insect':
      return 'sky';
    case 'animal':
    case 'vegetable':
    case 'food':
      return 'field';
    default:
      throw new Error(
        `種類 ${category} の場面が決まっていない（sea・insect・animal・vegetable・food）`,
      );
  }
}
