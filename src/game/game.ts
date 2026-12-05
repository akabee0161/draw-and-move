// うごくおえかき・ぬりえの遊び。自由遊び（区切り・点数・時間制限なし）。描いた絵は保存しない。
//
// 流れ: 絵のボタン 2 つ（おえかき・ぬりえ）→
//   おえかき: 場面（うみ・そら・のはら）→ 紙 →（✓）→ 場面で動く
//   ぬりえ: 種類 → 線画 → 紙 →（✓）→ 場面で動く（場面は種類で決まる）
// 声は「かいてね」（おえかきの紙）「ぬってね」（ぬりえの紙）「できたね」（✓）。読み込めなくても遊びは続ける。

import { attachActivate } from '../common/activate';
import { type Item, type ItemsFile, assetUrl } from '../common/assets';
import type { AudioPlayer } from '../common/audio';
import { createExitButton } from '../common/exit-button';
import { createHelp } from '../common/help';
import { composeCreature } from './creature';
import { BRUSH_ICON, DRAW_ICON, FIELD_ICON, HOME_ICON, SEA_ICON, SKY_ICON, svgIcon } from './icons';
import { motionForScene, sceneForCategory } from './motion';
import { PAPER_SIZE, type Paper, createPaper, toBitmap } from './paper';
import { type SceneView, createScene } from './scene';
import { type Scene, type Stage, createStage } from './stage';

export type GameDeps = {
  file: ItemsFile;
  audio: AudioPlayer;
  /** ゲームを終えるとき（⏏ の長押し）。タイトル画面に戻る */
  onExit: () => void;
  /** 動きのばらつきを決める乱数（テスト用。既定は Math.random） */
  random?: () => number;
};

const voice = (name: 'kaite' | 'nutte' | 'dekita') => assetUrl(`voice/${name}.wav`);

const SCENES: { scene: Scene; label: string; icon: string }[] = [
  { scene: 'sea', label: 'うみ', icon: SEA_ICON },
  { scene: 'sky', label: 'そら', icon: SKY_ICON },
  { scene: 'field', label: 'のはら', icon: FIELD_ICON },
];

type Mode = 'draw' | 'color';

function pickButton(className: string, label: string, onPick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `pick ${className}`;
  b.setAttribute('aria-label', label);
  attachActivate(b, onPick);
  return b;
}

function imageEl(src: string): HTMLImageElement {
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.draggable = false;
  return img;
}

export function startGame(root: HTMLElement, deps: GameDeps): void {
  const { file, audio, onExit } = deps;
  const random = deps.random ?? Math.random;

  // 画面を替える・終えるたびに増やす。古い画面の続きが、後から動かないように
  let turn = 0;
  let paper: Paper | null = null;
  // いまの場面（絵がたまる所）。場面を替えると、空に戻る
  let sceneKey: Scene | null = null;
  let sceneView: SceneView | null = null;
  let stage: Stage = createStage();
  // 直前に選んだ遊び（「もういちど」で、同じ紙・同じ選び方に戻る）
  let mode: Mode = 'draw';
  let categoryKey: string | null = null;

  const say = (name: 'kaite' | 'nutte' | 'dekita') => {
    // 声が読み込めなくても、遊びは続ける（前の声は audio.play が止める）
    audio.play(voice(name)).catch((error: unknown) => {
      console.error(error);
    });
  };

  audio.preload([voice('kaite'), voice('nutte'), voice('dekita')]);

  const releaseView = () => {
    turn++;
    paper?.release();
    paper = null;
  };

  const exit = createExitButton(() => {
    releaseView();
    sceneView?.destroy();
    audio.stop();
    onExit();
  });
  const help = createHelp();

  const content = document.createElement('div');
  content.className = 'play-content';
  const screen = document.createElement('main');
  screen.className = 'play-screen';
  screen.append(exit, help, content);
  root.replaceChildren(screen);

  const show = (...nodes: Node[]) => {
    help.closeIfOpen();
    content.replaceChildren(...nodes);
  };

  const menu = (className: string, buttons: HTMLElement[]): HTMLElement => {
    const el = document.createElement('div');
    el.className = `menu ${className}`;
    el.append(...buttons);
    return el;
  };

  // ---- 場面 ----

  const enterScene = (scene: Scene) => {
    if (sceneKey === scene && sceneView) return;
    sceneView?.destroy();
    sceneKey = scene;
    stage = createStage();
    sceneView = createScene(scene);
  };

  const showStage = () => {
    releaseView();
    if (!sceneView) return;
    const again = pickButton('again-btn', 'もういちど', () =>
      mode === 'draw' ? showPaper() : showPictures(),
    );
    again.append(svgIcon(BRUSH_ICON));
    const home = pickButton('home-btn', 'おわり', showModeSelect);
    home.append(svgIcon(HOME_ICON));
    const bar = document.createElement('div');
    bar.className = 'stage-bar';
    bar.append(again, home);
    show(sceneView.el, bar);
  };

  // ---- 紙 ----

  /** 紙を出す。picture があればぬりえ（線画つき）、無ければおえかき */
  const showPaper = (picture?: Item) => {
    releaseView();
    const mine = turn;
    const lineart = picture ? imageEl(assetUrl(`line/${picture.id}.webp`)) : null;
    let finished = false;

    const onDone = () => {
      if (mine !== turn || finished || !current) return;
      const painted = current.hasInk();
      // 何も描いていない紙では、何も起きない（ぬりえは塗らなくても、線画のまま動く）
      if (!lineart && !painted) return;
      // 線画がまだ読み込めていない・読み込めなかったときは、何も起こさない（読み込めたら、もう一度押せる）。
      // 読み込めなかった画像を drawImage に渡すと、例外になる
      if (lineart && !(lineart.complete && lineart.naturalWidth > 0)) return;
      const { paint, lineart: art } = current.snapshot();
      const rgba = composeCreature(paint, art);
      if (!rgba) return;
      finished = true;
      const bitmap = toBitmap(rgba);
      const scene = sceneKey;
      if (!scene || !sceneView) return;
      const { added, removed } = stage.add({
        bitmap,
        motion: motionForScene(scene),
        seed: Math.floor(random() * 1_000_000),
      });
      if (removed) sceneView.remove(removed.id);
      sceneView.add(added, bitmap, Math.max(rgba.width, rgba.height) / PAPER_SIZE);
      // 塗らずに押したぬりえは、動くけれど「できたね」は言わない
      if (painted) say('dekita');
      showStage();
    };

    const current = createPaper({ lineart, onDone });
    paper = current;
    say(picture ? 'nutte' : 'kaite');
    show(current.el);
  };

  // ---- 選ぶ画面 ----

  const showScenes = () => {
    releaseView();
    mode = 'draw';
    categoryKey = null;
    const buttons = SCENES.map(({ scene, label, icon }) => {
      const b = pickButton(`scene-pick scene-pick-${scene}`, label, () => {
        enterScene(scene);
        showPaper();
      });
      b.append(svgIcon(icon));
      return b;
    });
    show(menu('menu-scenes', buttons));
  };

  const itemsOf = (category: string): Item[] => file.items.filter((i) => i.category === category);

  const showPictures = () => {
    releaseView();
    if (!categoryKey) return showCategories();
    const category = categoryKey;
    const buttons = itemsOf(category).map((item) => {
      const b = pickButton('picture-pick', item.label, () => {
        enterScene(sceneForCategory(category));
        showPaper(item);
      });
      b.dataset.id = item.id;
      b.append(imageEl(assetUrl(`line/${item.id}.webp`)));
      return b;
    });
    show(menu('menu-pictures', buttons));
  };

  const showCategories = () => {
    releaseView();
    mode = 'color';
    categoryKey = null;
    const buttons = file.categories
      .map((c) => ({ c, first: itemsOf(c.key)[0] }))
      .filter(
        (x): x is { c: (typeof file.categories)[number]; first: Item } => x.first !== undefined,
      )
      .map(({ c, first }) => {
        const b = pickButton('category-pick', c.label, () => {
          categoryKey = c.key;
          showPictures();
        });
        b.dataset.key = c.key;
        b.append(imageEl(assetUrl(`img/${first.id}.webp`)));
        return b;
      });
    show(menu('menu-categories', buttons));
  };

  function showModeSelect() {
    releaseView();
    const draw = pickButton('mode-draw', 'おえかき', showScenes);
    draw.append(svgIcon(DRAW_ICON));
    const color = pickButton('mode-color', 'ぬりえ', showCategories);
    const first = file.items[0];
    if (first) color.append(imageEl(assetUrl(`line/${first.id}.webp`)));
    show(menu('menu-modes', [draw, color]));
  }

  showModeSelect();
}
