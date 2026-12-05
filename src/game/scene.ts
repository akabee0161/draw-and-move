// 場面の見た目と、動く絵のアニメーション。背景は CSS・SVG（新しい絵は生成しない）。
// 動く絵は、切り抜いた絵の <canvas> を transform で動かし、requestAnimationFrame の 1 本のループで位置を決める。
// タブが隠れている間は止める。

import { poseAt } from './motion';
import type { Creature, Scene } from './stage';

/** 消える絵がすっと消えるまでの時間（style.css の .creature.leaving と合わせる） */
export const LEAVE_MS = 400;

/** 絵の長い辺の、場面の短い辺に対する割合の上限（紙いっぱいに描いた絵がこの大きさになる） */
const MAX_SIZE_VMIN = 42;

export type SceneView = {
  el: HTMLElement;
  /** 絵を場面に足す。bitmap は切り抜いた絵、box は紙に対する大きさ（0〜1）の割合 */
  add(creature: Creature, bitmap: HTMLCanvasElement, sizeRatio: number): void;
  /** 絵を消す（すっと消える） */
  remove(id: number): void;
  /** 動きを止める（画面を替える前に呼ぶ） */
  destroy(): void;
};

const NS = 'http://www.w3.org/2000/svg';

function svg(inner: string): SVGSVGElement {
  const doc = new DOMParser().parseFromString(
    `<svg xmlns="${NS}" viewBox="0 0 100 60" preserveAspectRatio="none">${inner}</svg>`,
    'image/svg+xml',
  );
  const node = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
  node.setAttribute('class', 'scene-art');
  node.setAttribute('aria-hidden', 'true');
  return node;
}

const BACKGROUNDS: Record<Scene, string> = {
  sea:
    '<path d="M0 14c8-4 14-4 22 0s14 4 22 0 14-4 22 0 14 4 22 0 8-2 12-1V60H0z" fill="#4aa8e8" opacity=".55"/>' +
    '<path d="M0 26c8-4 14-4 22 0s14 4 22 0 14-4 22 0 14 4 22 0 8-2 12-1V60H0z" fill="#2f8bd6" opacity=".6"/>' +
    '<path d="M0 42c8-4 14-4 22 0s14 4 22 0 14-4 22 0 14 4 22 0 8-2 12-1V60H0z" fill="#1d6fb8" opacity=".7"/>' +
    '<circle cx="12" cy="40" r="1.2" fill="#fff" opacity=".6"/><circle cx="14" cy="34" r=".8" fill="#fff" opacity=".6"/>' +
    '<circle cx="82" cy="30" r="1.4" fill="#fff" opacity=".6"/><circle cx="86" cy="22" r=".9" fill="#fff" opacity=".6"/>',
  sky:
    '<g fill="#fff" opacity=".9"><ellipse cx="20" cy="14" rx="9" ry="3.6"/><ellipse cx="26" cy="12" rx="6" ry="3.4"/>' +
    '<ellipse cx="72" cy="30" rx="11" ry="4"/><ellipse cx="80" cy="27.5" rx="7" ry="3.6"/>' +
    '<ellipse cx="44" cy="48" rx="8" ry="3"/><ellipse cx="50" cy="46" rx="5" ry="2.8"/></g>',
  field:
    '<path d="M0 44c14-12 30-12 46 0 12-8 34-10 54 2V60H0z" fill="#8bd072"/>' +
    '<path d="M0 52c18-8 36-8 54 0 14-5 32-6 46-1V60H0z" fill="#5fb450"/>' +
    '<g stroke="#2e7d32" stroke-width=".6" stroke-linecap="round"><path d="M10 58l.8-3M13 58l-.5-2.6M70 58l.8-3M74 58l-.6-2.8M90 58l.7-3"/></g>',
};

export function createScene(scene: Scene): SceneView {
  const el = document.createElement('div');
  el.className = `scene scene-${scene}`;
  el.append(svg(BACKGROUNDS[scene]));

  type Entry = { creature: Creature; node: HTMLElement };
  const entries = new Map<number, Entry>();
  let raf = 0;
  let started = 0;
  let destroyed = false;

  const frame = (now: number) => {
    raf = 0;
    if (destroyed) return;
    if (!started) started = now;
    const area = { w: el.clientWidth, h: el.clientHeight };
    if (area.w > 0 && area.h > 0) {
      for (const { creature, node } of entries.values()) {
        // 位置は絵の中心。絵の大きさの分だけ動ける範囲を狭めて、画面の外にはみ出さないようにする
        const hw = node.offsetWidth / 2;
        const hh = node.offsetHeight / 2;
        const inner = { w: Math.max(1, area.w - 2 * hw), h: Math.max(1, area.h - 2 * hh) };
        const pose = poseAt(creature.motion, now - started, inner, creature.seed);
        node.style.transform =
          `translate(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px) ` +
          `rotate(${pose.angle.toFixed(1)}deg) scaleX(${pose.flip ? -1 : 1})`;
      }
    }
    schedule();
  };
  const schedule = () => {
    if (destroyed || raf || document.hidden || entries.size === 0) return;
    raf = requestAnimationFrame(frame);
  };
  const onVisibility = () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else {
      schedule();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    el,
    add(creature, bitmap, sizeRatio) {
      const node = bitmap;
      node.classList.add('creature');
      const long = Math.max(bitmap.width, bitmap.height);
      const vmin = MAX_SIZE_VMIN * Math.min(1, Math.max(0.12, sizeRatio));
      node.style.width = `${((bitmap.width / long) * vmin).toFixed(2)}vmin`;
      node.style.height = `${((bitmap.height / long) * vmin).toFixed(2)}vmin`;
      entries.set(creature.id, { creature, node });
      el.append(node);
      schedule();
    },
    remove(id) {
      const entry = entries.get(id);
      if (!entry) return;
      entries.delete(id);
      entry.node.classList.add('leaving');
      setTimeout(() => entry.node.remove(), LEAVE_MS);
    },
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
