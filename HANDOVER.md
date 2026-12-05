# うごくおえかき・ぬりえ Handover

## 進捗
作業: 幼児向け知育ゲーム
工程:
1. 共通素材を作る（forge のコピー・21 種類の絵・声・鳴き声・copy-assets.sh）（完了）
2. なまえタッチを作って公開する（完了）
3. ひな形を作り、残りの 8 本を作って公開する ← 今ここ（この draw-and-move が 8 本目）
段階: 実装（9 タスク中 5）
次にやること:
- Task 6: 切り抜きと動きと場面の計算（`src/game/mask.ts`・`motion.ts`・`stage.ts`）を、テストを先に書いて作る
- Task 7: 画面（タイトル → おえかき／ぬりえ → 紙 → ✓ → 場面）
- Task 8・9: 見た目の確認（Artifact で見せてから進む）→ 公開

## 今の状態

- 計画は ankardo のブランチ `docs/draw-and-move-plan` の `docs/superpowers/plans/2026-12-05-draw-and-move.md`（依頼者が承認済み）。遊びの決まりは `CLAUDE.md` の「このゲームの遊びの決まり」
- Task 1〜4（犬の絵の欠け・声 3 つ・線画 21 種類）は ankardo の PR #57・#58 でマージ済み。素材は `public/chiiku/`（`--no-cry`）に入っている
- ひな形から写した直後。遊びはまだ無い（`src/game/game.ts` は ⏏ と ？ だけの画面）
