# うごくおえかき・ぬりえ Handover

## 進捗
作業: 幼児向け知育ゲーム
工程:
1. 共通素材を作る（forge のコピー・21 種類の絵・声・鳴き声・copy-assets.sh）（完了）
2. なまえタッチを作って公開する（完了）
3. ひな形を作り、残りの 8 本を作って公開する ← 今ここ（この draw-and-move が 8 本目）
段階: 実装（9 タスク中 8）
次にやること:
- Task 9: 最初の PR（→ `main`）を依頼者がマージ → 本番の deploy の成功を確かめる → 依頼者が本番の動作を確かめる
- ankardo のカタログ登録の PR（`site/content/games/draw-and-move.json`・`_redirects`・スクリーンショット）。この PR で、ひな形・共通部分の課題を ISSUES.md に足す（新しい 2 件: 「？」ボタンが 40px で 44px に足りない件・`activate.ts` の `keyup` が押下と無関係に抑止期限を始める件。`preview.yml` の persist-credentials・`screens.ts`・`help.ts` は既に ISSUES の 11・12・14）
- `develop` を作ってプレビューを確かめ、personal-work-hub のリンク集に足す

## 今の状態

- 計画は ankardo のブランチ `docs/draw-and-move-plan` の `docs/superpowers/plans/2026-12-05-draw-and-move.md`（依頼者が承認済み）。遊びの決まりは `CLAUDE.md` の「このゲームの遊びの決まり」
- Task 1〜4（犬の絵の欠け・声 3 つ・線画 21 種類）は ankardo の PR #57・#58 でマージ済み。素材は `public/chiiku/`（`--no-cry`）に入っている
- 遊びは実装済み。見た目は依頼者が承認済み（スマホ横・PC・縦向き・全 21 種類）
- `src/game/`: `mask.ts`（外からつながらない穴を中に入れる切り抜き）・`creature.ts`（紙の画素を、ものの形の絵にする。ぬりえは線画を乗算で重ねる）・`motion.ts`（泳ぐ・飛ぶ・跳ねる）・`stage.ts`（場面にたまる絵。12 個まで）・`paper.ts`（紙。1 本指・紙の外で線を止める）・`scene.ts`（場面の背景と動き）・`icons.ts`（絵のボタン）・`game.ts`（画面の流れ）
- 12 個同時の動きは、GPU の無い headless Chromium で中央値 16.7ms（60 コマ/秒）。実機では確かめていない
