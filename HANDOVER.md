# うごくおえかき・ぬりえ Handover

## 進捗
作業: 幼児向け知育ゲーム
工程:
1. 共通素材を作る（forge のコピー・21 種類の絵・声・鳴き声・copy-assets.sh）（完了）
2. なまえタッチを作って公開する（完了）
3. ひな形を作り、残りの 8 本を作って公開する（完了。この draw-and-move が 8 本目）
段階: 完了
次にやること:
- なし（公開・カタログ登録・develop のプレビュー・personal-work-hub のリンクまで済み）。ISSUES.md の共通部分の課題は ankardo 側に残してある

## 今の状態

- 計画は ankardo のブランチ `docs/draw-and-move-plan` の `docs/superpowers/plans/2026-12-05-draw-and-move.md`（依頼者が承認済み）。遊びの決まりは `CLAUDE.md` の「このゲームの遊びの決まり」
- Task 1〜4（犬の絵の欠け・声 3 つ・線画 21 種類）は ankardo の PR #57・#58 でマージ済み。素材は `public/chiiku/`（`--no-cry`）に入っている
- 遊びは実装済み。見た目は依頼者が承認済み（スマホ横・PC・縦向き・全 21 種類）
- `src/game/`: `mask.ts`（外からつながらない穴を中に入れる切り抜き）・`creature.ts`（紙の画素を、ものの形の絵にする。ぬりえは線画を乗算で重ねる）・`motion.ts`（泳ぐ・飛ぶ・跳ねる）・`stage.ts`（場面にたまる絵。12 個まで）・`paper.ts`（紙。1 本指・紙の外で線を止める）・`scene.ts`（場面の背景と動き）・`icons.ts`（絵のボタン）・`game.ts`（画面の流れ）
- 12 個同時の動きは、GPU の無い headless Chromium で中央値 16.7ms（60 コマ/秒）。実機では確かめていない
