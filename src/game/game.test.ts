import { type Mock, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ItemsFile } from '../common/assets';
import type { AudioPlayer } from '../common/audio';
import { startGame } from './game';
import { MAX_CREATURES } from './stage';

const FILE: ItemsFile = {
  categories: [
    { key: 'animal', label: 'どうぶつ' },
    { key: 'sea', label: 'みずのいきもの' },
    { key: 'insect', label: 'むし' },
  ],
  items: [
    { id: 'dog', category: 'animal', label: 'イヌ', kana: 'いぬ', reading: 'いぬ' },
    { id: 'cat', category: 'animal', label: 'ネコ', kana: 'ねこ', reading: 'ねこ' },
    { id: 'goldfish', category: 'sea', label: 'キンギョ', kana: 'きんぎょ', reading: 'きんぎょ' },
    {
      id: 'ladybug',
      category: 'insect',
      label: 'テントウムシ',
      kana: 'てんとうむし',
      reading: 'てんとうむし',
    },
  ],
};

function fire(el: Element, type: string, props: Record<string, unknown> = {}) {
  const e = new Event(type, { bubbles: true });
  Object.assign(e, props);
  el.dispatchEvent(e);
}

/** 画面に何も表示されない（Canvas のない jsdom）ので、偽の 2D コンテキストを使う */
function installFakeCanvas() {
  const ctx = {
    lineCap: '',
    lineJoin: '',
    lineWidth: 0,
    fillStyle: '',
    strokeStyle: '',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: '',
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    putImageData: vi.fn(),
    createImageData: (w: number, h: number) => ({
      data: new Uint8ClampedArray(w * h * 4),
      width: w,
      height: h,
    }),
    // 紙の真ん中に 100x100 の不透明な絵がある
    getImageData: (_x: number, _y: number, w: number, h: number) => {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let y = 200; y < 300; y++) {
        for (let x = 200; x < 300; x++) data.set([229, 57, 53, 255], (y * w + x) * 4);
      }
      return { data, width: w, height: h };
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => ctx as unknown as CanvasRenderingContext2D,
  );
  // 線画の画像は、読み込み済みとして扱う（jsdom は画像を読み込まない）。`image.loaded = false` で、読み込み前・失敗を作る
  const image = { loaded: true };
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockImplementation(() => true);
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockImplementation(() =>
    image.loaded ? 512 : 0,
  );
  return Object.assign(ctx, { image });
}

describe('startGame', () => {
  let root: HTMLElement;
  let audio: AudioPlayer;
  let onExit: Mock<() => void>;

  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  const $$ = (sel: string) => [...root.querySelectorAll(sel)] as HTMLElement[];
  const press = (el: Element) => fire(el, 'pointerdown');
  const scribble = () => {
    const canvas = $('.paper-canvas');
    fire(canvas, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    fire(canvas, 'pointermove', { pointerId: 1, clientX: 200, clientY: 200 });
    fire(canvas, 'pointerup', { pointerId: 1 });
  };
  const played = () =>
    (audio.play as unknown as Mock<(url: string) => Promise<void>>).mock.calls.map((c) =>
      String(c[0]),
    );
  const countVoice = (name: string) =>
    played().filter((u) => u.endsWith(`voice/${name}.wav`)).length;
  const creatures = () => $$('.creature:not(.leaving)');

  const chooseDrawScene = (scene: string) => {
    press($('.mode-draw'));
    press($(`.scene-pick-${scene}`));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    installFakeCanvas();
    document.body.replaceChildren();
    root = document.createElement('div');
    document.body.append(root);
    audio = {
      unlock: vi.fn(),
      play: vi.fn().mockResolvedValue(undefined),
      playToEnd: vi.fn().mockResolvedValue(true),
      preload: vi.fn(),
      stop: vi.fn(),
    } as unknown as AudioPlayer;
    onExit = vi.fn();
    startGame(root, { file: FILE, audio, onExit, random: () => 0.5 });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('first shows the draw and colouring buttons, the exit and help buttons, and no dots', () => {
    expect($('.mode-draw')).toBeTruthy();
    expect($('.mode-color')).toBeTruthy();
    expect($('.exit-button').textContent).toBe('⏏');
    expect($('.help-button').textContent).toBe('？');
    expect($('.progress')).toBeNull();
    // ボタンは絵だけ（字を出さない）
    for (const b of $$('.pick')) expect(b.textContent).toBe('');
  });

  it('drawing: shows three scenes, then says "kaite" and shows paper, six colours, clear and check', () => {
    press($('.mode-draw'));
    expect($$('.scene-pick')).toHaveLength(3);
    press($('.scene-pick-sea'));
    expect(countVoice('kaite')).toBe(1);
    expect($('.paper-canvas')).toBeTruthy();
    expect($$('.color-btn')).toHaveLength(6);
    expect($('.clear-btn')).toBeTruthy();
    expect($('.check-btn')).toBeTruthy();
    expect($('.paper-lineart')).toBeNull();
  });

  it('colouring: shows the categories, then the pictures, then says "nutte" with the line art on the paper', () => {
    press($('.mode-color'));
    expect($$('.category-pick')).toHaveLength(3);
    press($('.category-pick[data-key="animal"]'));
    expect($$('.picture-pick').map((b) => b.dataset.id)).toEqual(['dog', 'cat']);
    press($('.picture-pick[data-id="dog"]'));
    expect(countVoice('nutte')).toBe(1);
    expect(($('.paper-lineart') as HTMLImageElement).src).toContain('line/dog.webp');
  });

  it('check: says "dekita" and the picture enters the scene', () => {
    chooseDrawScene('sea');
    scribble();
    press($('.check-btn'));
    expect(countVoice('dekita')).toBe(1);
    expect($('.scene-sea')).toBeTruthy();
    expect(creatures()).toHaveLength(1);
  });

  it('check on an empty paper: nothing happens and no voice', () => {
    chooseDrawScene('sea');
    press($('.check-btn'));
    expect(countVoice('dekita')).toBe(0);
    expect(creatures()).toHaveLength(0);
    expect($('.paper-canvas')).toBeTruthy();
  });

  it('check after "clear": nothing happens', () => {
    chooseDrawScene('sea');
    scribble();
    press($('.clear-btn'));
    press($('.check-btn'));
    expect(creatures()).toHaveLength(0);
    expect(countVoice('dekita')).toBe(0);
  });

  it('colouring: pressing check while the line art is not loaded (or failed) does nothing and does not throw', () => {
    const fake = installFakeCanvas();
    press($('.mode-color'));
    press($('.category-pick[data-key="sea"]'));
    press($('.picture-pick[data-id="goldfish"]'));
    fake.image.loaded = false;
    // 読み込めていない線画は drawImage が例外を投げることがある
    fake.drawImage = vi.fn(() => {
      throw new DOMException('broken image', 'InvalidStateError');
    });
    expect(() => press($('.check-btn'))).not.toThrow();
    expect(creatures()).toHaveLength(0);
    expect(countVoice('dekita')).toBe(0);
    expect($('.paper-canvas')).toBeTruthy(); // 紙のまま。読み込めたら、もう一度押せる
    fake.image.loaded = true;
    fake.drawImage = vi.fn();
    press($('.check-btn'));
    expect(creatures()).toHaveLength(1);
  });

  it('colouring without colouring anything: the line art moves, but "dekita" is not said', () => {
    press($('.mode-color'));
    press($('.category-pick[data-key="sea"]'));
    press($('.picture-pick[data-id="goldfish"]'));
    press($('.check-btn'));
    expect(creatures()).toHaveLength(1);
    expect($('.scene-sea')).toBeTruthy();
    expect(countVoice('dekita')).toBe(0);
  });

  it('chooses the scene by category when colouring (insect -> sky, animal -> field)', () => {
    press($('.mode-color'));
    press($('.category-pick[data-key="insect"]'));
    press($('.picture-pick[data-id="ladybug"]'));
    press($('.check-btn'));
    expect($('.scene-sky')).toBeTruthy();
    press($('.home-btn'));
    press($('.mode-color'));
    press($('.category-pick[data-key="animal"]'));
    press($('.picture-pick[data-id="dog"]'));
    press($('.check-btn'));
    expect($('.scene-field')).toBeTruthy();
  });

  it('pressing check repeatedly adds the picture once and says "dekita" once', () => {
    chooseDrawScene('field');
    scribble();
    const check = $('.check-btn');
    press(check);
    press(check);
    press(check);
    expect(creatures()).toHaveLength(1);
    expect(countVoice('dekita')).toBe(1);
  });

  it('keeps at most 12 pictures: the 13th makes the oldest one leave', () => {
    chooseDrawScene('sea');
    for (let i = 0; i < MAX_CREATURES + 1; i++) {
      scribble();
      press($('.check-btn'));
      if (i < MAX_CREATURES) press($('.again-btn'));
    }
    expect(creatures()).toHaveLength(MAX_CREATURES);
    expect($$('.creature.leaving')).toHaveLength(1);
    vi.advanceTimersByTime(500);
    expect($$('.creature')).toHaveLength(MAX_CREATURES);
  });

  it('starts with an empty scene when the scene changes, but keeps pictures when it does not', () => {
    chooseDrawScene('sea');
    scribble();
    press($('.check-btn'));
    press($('.home-btn'));
    chooseDrawScene('sea');
    scribble();
    press($('.check-btn'));
    expect(creatures()).toHaveLength(2);
    press($('.home-btn'));
    chooseDrawScene('sky');
    scribble();
    press($('.check-btn'));
    expect(creatures()).toHaveLength(1);
  });

  it('holding exit after check ends the game and adds nothing more', () => {
    chooseDrawScene('sea');
    scribble();
    press($('.check-btn'));
    fire($('.exit-button'), 'pointerdown');
    vi.advanceTimersByTime(1500);
    expect(audio.stop).toHaveBeenCalled();
    expect(onExit).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000);
    expect(creatures()).toHaveLength(1);
  });

  it('after exit, a late check press does not add a picture', () => {
    chooseDrawScene('sea');
    scribble();
    const check = $('.check-btn');
    fire($('.exit-button'), 'pointerdown');
    vi.advanceTimersByTime(1500);
    expect(onExit).toHaveBeenCalledTimes(1);
    press(check);
    expect(root.querySelector('.creature')).toBeNull();
    expect(countVoice('dekita')).toBe(0);
  });

  it('does not stop when the voice cannot be loaded, and shows no error on the screen', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    (audio.play as unknown as Mock<(url: string) => Promise<void>>).mockRejectedValue(
      new Error('読み込めない'),
    );
    chooseDrawScene('sea');
    scribble();
    expect(() => press($('.check-btn'))).not.toThrow();
    expect(creatures()).toHaveLength(1);
    expect($('.scene-sea')).toBeTruthy();
    return Promise.resolve().then(() => {
      expect(error).toHaveBeenCalled();
      expect(root.textContent).not.toContain('読み込めません');
    });
  });
});

describe('paper input', () => {
  let root: HTMLElement;
  let ctx: ReturnType<typeof installFakeCanvas>;

  beforeEach(() => {
    vi.useFakeTimers();
    ctx = installFakeCanvas();
    document.body.replaceChildren();
    root = document.createElement('div');
    document.body.append(root);
    const audio = {
      unlock: vi.fn(),
      play: vi.fn().mockResolvedValue(undefined),
      playToEnd: vi.fn().mockResolvedValue(true),
      preload: vi.fn(),
      stop: vi.fn(),
    } as unknown as AudioPlayer;
    startGame(root, { file: FILE, audio, onExit: vi.fn(), random: () => 0.5 });
    fire(root.querySelector('.mode-draw') as Element, 'pointerdown');
    fire(root.querySelector('.scene-pick-sea') as Element, 'pointerdown');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const canvas = () => root.querySelector('.paper-canvas') as HTMLElement;

  it('ignores a second finger while one is drawing', () => {
    fire(canvas(), 'pointerdown', { pointerId: 1, clientX: 10, clientY: 10 });
    const arcs = ctx.arc.mock.calls.length;
    fire(canvas(), 'pointerdown', { pointerId: 2, clientX: 300, clientY: 300 });
    fire(canvas(), 'pointermove', { pointerId: 2, clientX: 350, clientY: 350 });
    expect(ctx.arc.mock.calls.length).toBe(arcs);
    expect(ctx.stroke).not.toHaveBeenCalled();
    fire(canvas(), 'pointermove', { pointerId: 1, clientX: 50, clientY: 50 });
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
  });

  it('stops the line when the finger leaves the paper, and does not draw outside', () => {
    fire(canvas(), 'pointerdown', { pointerId: 1, clientX: 10, clientY: 10 });
    fire(canvas(), 'pointermove', { pointerId: 1, clientX: 600, clientY: 10 }); // 紙の外
    fire(canvas(), 'pointermove', { pointerId: 1, clientX: 50, clientY: 50 }); // 戻っても、続きは描かない
    expect(ctx.stroke).not.toHaveBeenCalled();
  });

  it('does not draw when the pointer starts outside the paper', () => {
    fire(canvas(), 'pointerdown', { pointerId: 1, clientX: -5, clientY: 10 });
    expect(ctx.arc).not.toHaveBeenCalled();
  });

  it('draws a dot on a tap', () => {
    fire(canvas(), 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    expect(ctx.arc).toHaveBeenCalledTimes(1);
  });

  it('changes the colour with the colour buttons', () => {
    const buttons = [...root.querySelectorAll('.color-btn')];
    fire(buttons[4] as Element, 'pointerdown');
    expect(buttons[4]?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons[0]?.getAttribute('aria-pressed')).toBe('false');
    fire(canvas(), 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    expect(ctx.fillStyle).toBe('#1e88e5');
  });

  it('uses only the six colours (no black, white or brown)', () => {
    const colors = [...root.querySelectorAll<HTMLElement>('.color-btn')].map((b) =>
      b.style.getPropertyValue('--swatch'),
    );
    expect(colors).toHaveLength(6);
    for (const c of colors) expect(['#000000', '#ffffff', '#795548']).not.toContain(c);
  });

  it('clears the whole paper', () => {
    fire(canvas(), 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    fire(root.querySelector('.clear-btn') as Element, 'pointerdown');
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 512, 512);
  });
});
