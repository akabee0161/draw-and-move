// 紙。指で描く・塗る・全部消す。描いた絵は保存しない（端末にもサーバーにも残さない）。
//
// 紙は正方形の <canvas>（内部の大きさは PAPER_SIZE）。色は透明な canvas に描き、ぬりえの線画は別の画像として重ねる
// （切り抜くとき、線は乗算で色の上に重ねる。creature.ts）。1 本指だけ受け付け、2 本目の指は無視する。
// 指が紙の外に出たら、その線は止める。

import { attachActivate } from '../common/activate';
import { type Rgba, creatureSize } from './creature';
import { CHECK_ICON, CLEAR_ICON, svgIcon } from './icons';

export const PAPER_SIZE = 512;
/** 筆の太さ（紙の幅の 5%） */
export const BRUSH_WIDTH = PAPER_SIZE * 0.05;

/** 6 色。黒・白・茶は入れない（絵が重く・暗くなりすぎるため） */
export const COLORS: { name: string; value: string }[] = [
  { name: 'あか', value: '#e53935' },
  { name: 'だいだい', value: '#fb8c00' },
  { name: 'きいろ', value: '#fdd835' },
  { name: 'みどり', value: '#43a047' },
  { name: 'あお', value: '#1e88e5' },
  { name: 'むらさき', value: '#8e24aa' },
];

export type Paper = {
  /** 紙・色・消す・✓ を入れた要素 */
  el: HTMLElement;
  /** 何か描いた・塗ったか（消すと false に戻る） */
  hasInk(): boolean;
  /** 描いた・塗った色と、あれば線画の画素 */
  snapshot(): { paint: Rgba; lineart: Rgba | null };
  /** 描いている途中の線を止める（画面を替える前に呼ぶ） */
  release(): void;
};

export type PaperOptions = {
  /** ぬりえの線画（読み込み済みの画像）。おえかきは省く */
  lineart?: HTMLImageElement | null;
  /** ✓ を押したとき */
  onDone: () => void;
};

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D が使えない');
  return ctx;
}

export function createPaper(options: PaperOptions): Paper {
  const lineartImg = options.lineart ?? null;

  const canvas = document.createElement('canvas');
  canvas.className = 'paper-canvas';
  canvas.width = PAPER_SIZE;
  canvas.height = PAPER_SIZE;
  const ctx = context2d(canvas);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = BRUSH_WIDTH;

  const sheet = document.createElement('div');
  sheet.className = 'paper-sheet';
  sheet.append(canvas);
  if (lineartImg) {
    const overlay = lineartImg.cloneNode() as HTMLImageElement;
    overlay.className = 'paper-lineart';
    overlay.draggable = false;
    overlay.alt = '';
    sheet.append(overlay);
  }

  let color = COLORS[0]?.value ?? '#e53935';
  let inked = false;
  // いま描いている指（1 本だけ）。2 本目の指は無視する
  let activeId: number | null = null;
  let last: { x: number; y: number } | null = null;

  const toPaper = (e: PointerEvent): { x: number; y: number; inside: boolean } => {
    const rect = canvas.getBoundingClientRect();
    const sx = rect.width > 0 ? PAPER_SIZE / rect.width : 1;
    const sy = rect.height > 0 ? PAPER_SIZE / rect.height : 1;
    const x = (e.clientX - rect.left) * sx;
    const y = (e.clientY - rect.top) * sy;
    return { x, y, inside: x >= 0 && y >= 0 && x <= PAPER_SIZE && y <= PAPER_SIZE };
  };

  const dot = (x: number, y: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, BRUSH_WIDTH / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const stroke = (x: number, y: number) => {
    if (last) {
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      dot(x, y);
    }
    last = { x, y };
    inked = true;
  };

  const endStroke = () => {
    activeId = null;
    last = null;
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    if (activeId !== null) return; // 2 本目の指
    const p = toPaper(e);
    if (!p.inside) return;
    activeId = e.pointerId;
    try {
      canvas.setPointerCapture?.(e.pointerId);
    } catch {
      // 取り込めなくても、描くのは続けられる
    }
    stroke(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activeId) return;
    const p = toPaper(e);
    if (!p.inside) {
      endStroke(); // 指が紙の外に出た。その線は止める
      return;
    }
    stroke(p.x, p.y);
  });
  const up = (e: PointerEvent) => {
    if (e.pointerId === activeId) endStroke();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('lostpointercapture', up);

  // 色・消す・✓
  const tools = document.createElement('div');
  tools.className = 'paper-tools';
  const swatches: HTMLButtonElement[] = [];
  const select = (index: number) => {
    color = COLORS[index]?.value ?? color;
    swatches.forEach((b, i) => {
      b.classList.toggle('selected', i === index);
      b.setAttribute('aria-pressed', String(i === index));
    });
  };
  COLORS.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'color-btn';
    b.style.setProperty('--swatch', c.value);
    b.setAttribute('aria-label', c.name);
    attachActivate(b, () => select(i));
    swatches.push(b);
  });
  select(0);

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'clear-btn tool-btn';
  clear.setAttribute('aria-label', 'ぜんぶ けす');
  clear.append(svgIcon(CLEAR_ICON));
  attachActivate(clear, () => {
    endStroke();
    ctx.clearRect(0, 0, PAPER_SIZE, PAPER_SIZE);
    inked = false;
  });

  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'check-btn tool-btn';
  done.setAttribute('aria-label', 'できた');
  done.append(svgIcon(CHECK_ICON));
  attachActivate(done, () => options.onDone());

  tools.append(...swatches, clear, done);

  const el = document.createElement('div');
  el.className = 'paper';
  el.append(sheet, tools);

  return {
    el,
    hasInk: () => inked,
    release: endStroke,
    snapshot() {
      const paint = ctx.getImageData(0, 0, PAPER_SIZE, PAPER_SIZE);
      let lineart: Rgba | null = null;
      if (lineartImg) {
        const off = document.createElement('canvas');
        off.width = PAPER_SIZE;
        off.height = PAPER_SIZE;
        const octx = context2d(off);
        octx.drawImage(lineartImg, 0, 0, PAPER_SIZE, PAPER_SIZE);
        lineart = octx.getImageData(0, 0, PAPER_SIZE, PAPER_SIZE);
      }
      return { paint, lineart };
    },
  };
}

/** 切り抜いた絵（画素の配列）を、場面で動かす <canvas> にする。大きさは creatureSize（長い辺が BITMAP_MAX 以内） */
export function toBitmap(rgba: Rgba): HTMLCanvasElement {
  const source = document.createElement('canvas');
  source.width = rgba.width;
  source.height = rgba.height;
  const sctx = context2d(source);
  const image = sctx.createImageData(rgba.width, rgba.height);
  image.data.set(rgba.data);
  sctx.putImageData(image, 0, 0);

  const size = creatureSize({ w: rgba.width, h: rgba.height }, PAPER_SIZE);
  const out = document.createElement('canvas');
  out.width = size.w;
  out.height = size.h;
  const octx = context2d(out);
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(source, 0, 0, size.w, size.h);
  return out;
}
