# CLAUDE.md

うごくおえかき・ぬりえ（draw-and-move）で作業する際の指針。

作り方の詳しい説明と注意は `docs/development.md`。

## ブランチとプレビュー

- 機能ブランチから `develop` への PR を最初に作る。`develop` にマージすると、Cloudflare Access の受付の後ろに確認用のプレビューが固定の URL に自動で上がる（`.github/workflows/preview.yml`）
- 本番に出すときは、`develop` から `main` への PR をマージする（`deploy.yml` が本番に出す）
- `develop` と `main` へは、直接 push しない。マージは依頼者が行う。**例外は 1 つだけ**: 開いている `develop` → `main` の PR についたレビューの指摘に対応するときは、その PR のブランチである `develop` へ直接 push してよい（新しい PR は作らない。マージはしない）。機能の追加や、指摘以外の直しは、これまでどおり機能ブランチから `develop` への PR にする。`develop` へ push すると、確認用のプレビューが上がり直す
- `preview.yml` は `develop` への push と、`develop` を選んだ手動実行（`workflow_dispatch`）だけで動き、`wrangler deploy` は書かない。ankardo の `.claude/skills/new-game/preview.yml` の写しで、`wrangler.toml` の `preview_urls = true` は確認用プレビューのためである（本番の `workers.dev` は開かない）
- `develop` ができるまでの最初の PR（ゲームの公開そのもの）だけは `main` に向ける
- `production` environment に保護ルール（必須レビュアー）は設けていない（依頼者の判断）。`main` へのマージが、承認の待ちなしに、そのまま本番に出る。マージする前に、プレビューで確かめる
- `package-lock.json` は、CI と同じ npm（Node 22 の npm 10）で、`node_modules` の無い場所で作る（`npx npm@10 install --package-lock-only`）。手元の npm が違うと、`npm ci` が止まって本番デプロイが失敗する。出す前に `npx npm@10 ci` が通ることと、全パッケージに `integrity` があることを確かめる。詳しくは ankardo の `.claude/skills/new-game/SKILL.md`

## 共通部分（src/common/）とゲームの部分

- `src/common/`（素材の一覧の読み込み・音・長押し・タイトル画面・「？」・⏏・はねる動き・共通の見た目）は、知育ゲームで共通の部分。**このゲームだけの決まりを入れない**。このゲームの遊びは `src/game/` に書く
- `src/common/` は ankardo のひな形 `templates/chiiku-game/` の写しで、写した元は `template.md`。共通部分を直したら、ほかのゲームにも要るかを考え、要るなら ankardo のひな形にも同じ直しを入れる（PR を分ける）。要らないなら `src/game/` に置く

- 問題を出すゲームは、`src/common/` の区切りを使う。`ROUND_SIZE`（5 問）・`createProgressDots(total)`（正解した数を見せる点。点数ではない）・`showRoundEnd`（つづける／やめる。どちらも通常のタップ）
- 正解は `playCorrect(audio, 声の URL)`（音 → 声の順。`true` が返ったときだけ次へ進む。`false` は ⏏ などで切られた印）、間違いは `playWrong(audio)`。揺れは `createBouncer('wiggle', WIGGLE_MS)`。素材の URL は `assetUrl('voice/…')`

## 守ること（知育ゲームの決まり）

- 字が読めない子どもが遊ぶ。指示は声、ボタンは絵だけ。字を出すのは、親のための題・クレジット・「？」の説明だけ
- 時間制限・ゲームオーバー・点数を付けない。記録はサーバーにも端末にも残さない（`localStorage` も使わない）
- 最初に大きな「はじめる」ボタンを押してもらう。その**タッチの中で**（`await` の前に）`audio.unlock()` を呼ぶ。そうしないと iOS Safari は音を出さない（`showTitle` の `unlock` がそれを行う）
- 消音スイッチは無視しない（利用者の意思）。鳴らないときは、「？」で保護者に消音ボタンと音量を確かめてもらう。`audio.ts` の `unlock()` の決まりを変えない
- ゲームを終えるボタン（⏏）は長押し 1.5 秒で、タイトル画面に戻る（子どもが間違えて出ないように）。`createExitButton` を使う
- 触れて選ぶ絵・ボタンは `attachActivate(el, 処理)`（`src/common/activate.ts`）で受ける。触れた瞬間（pointerdown）・Enter／スペース・click だけの起動（スクリーンリーダーなど）のすべてに応え、同じ操作の click で 2 度呼ばない。自分で `pointerdown` と `keydown` を書かない
- タイトル画面の「はじめる」だけは `attachActivate` を使わず、`pointerup` と `click` の早い方で始める。iOS Safari は、触れた瞬間（`pointerdown`）では音の解禁を許さず、指を離したときから許すため。この順序（`started` の確認 → `unlock` → `onStart`、すべて同期）を変えない
- 押している間にボタンが外れたら、⏏ の長押しはその押下を取り消す（区切りの画面などの後に、同じボタンが戻っても終えない）
- 同じ絵を続けて叩いたら前の声を止めて最初から鳴らし、別の絵を叩いたら前の声を止める
- 素材は ankardo の `shared-assets/chiiku/` が正で、`public/chiiku/` はそのコピー。**手で直さない**。直すときは ankardo の素材を直し、`ankardo/scripts/copy-assets.sh chiiku . [--no-cry]` でコピーし直す（コピー元の commit は `chiiku-assets.md`）。鳴き声（`cry/`）を使わないゲームは `--no-cry` を付ける（CC BY-SA の録音を配らず、画面のクレジットも VOICEVOX の 1 行だけで済む）。クレジットは `public/chiiku/CREDITS.md`
- 種類は 21（たべもの 5）、種類キーは `sea`（みずのいきもの。金魚を含むため）。素材の一覧（`items.json`）を正とし、ゲーム側に一覧を書き写さない

## このゲームの遊びの決まり

計画は ankardo のブランチ `docs/draw-and-move-plan` の `docs/superpowers/plans/2026-12-05-draw-and-move.md`（依頼者が承認済み）。

- **自由遊び**。5 問の区切り（`showRoundEnd`・`createProgressDots`・`ROUND_SIZE`）は使わない。時間制限・ゲームオーバー・点数を付けない。**描いた絵は保存しない**（`localStorage` も使わない）
- **Phaser を使わない**。動かすのは、切り抜いた絵を揺らす・跳ねさせる・進ませるだけで、物理・衝突・シーン管理は要らない。Phaser は約 1MB で、共通部分（タイトル・音・⏏・「？」は DOM）と別の仕組みになる。紙は Canvas 2D、動きは `requestAnimationFrame` と `transform`、場面は CSS・SVG
- 最初の画面: タイトル（はじめる）→ 絵のボタン 2 つ（筆と紙＝おえかき、線画の絵＝ぬりえ）。おえかきは、絵のボタン 3 つ（波＝うみ・雲＝そら・草＝のはら）で場面を選ぶ。ぬりえは、5 つの種類のボタン（どうぶつ・むし・みずのいきもの・やさい・たべもの）→ その中の線画（`public/chiiku/line/<id>.webp`）を選ぶ
- 描く・塗る: 6 色（赤・だいだい・黄・緑・青・むらさき。黒・白・茶は入れない）。太い丸い筆（紙の幅の 5% ほど）。指を離しても色は残る。「ぜんぶ消す」の絵のボタン。1 本指だけ（2 本目は無視）。ぬりえは、線の外にはみ出して塗ってよい。指が紙の外に出たら、その線は止める。`touch-action: none`
- 「✓」で動く: 紙を、ものの形で切り抜く。外からつながらない穴は中に入れる（輪やすきまのある絵でも一つの形）。はみ出した色は場面に持ち込まない。切り抜いた絵は 256px 角に縮めて持ち、形が小さすぎる絵は中心から拡大する。動きは、おえかきは場面で決める（うみ＝泳ぐ・そら＝飛ぶ・のはら＝跳ねる）。ぬりえは種類で決める（みずのいきもの＝泳ぐ・むし＝飛ぶ・それ以外＝跳ねる）。ぬりえの場面も種類で決める（みずのいきもの＝うみ・むし＝そら・それ以外＝のはら）
- 場面にたまる絵は 12 個まで。13 個目からは、いちばん古い 1 個がすっと消える。場面を替えても残らない
- 声（新しく 3 つ）: 「かいてね」（`voice/kaite.wav`。おえかきを選んだとき）・「ぬってね」（`voice/nutte.wav`。ぬりえの線画を選んだとき）・「できたね」（`voice/dekita.wav`。✓ のとき）
- おえかきで、何も描かずに ✓ を押したら、何も起きない（動く絵は出ない）。ぬりえで 1 か所も塗らずに押したときは、線画のまま（白）で動く。どちらも「できたね」は鳴らさない。✓ の連打で、同じ絵が 2 つ出ず、「できたね」も二重に鳴らさない。⏏ の長押しで終えたら、声の途中でも動き出す途中でも、場面に絵を足さない
- 横向きのスマホ（高さ約 360px）で、このゲームのボタンはすべて短い辺 44px 以上。紙は、高さの 7 割以上を使う。共通部分の「？」だけは 40px で、ひな形の課題として ankardo の ISSUES.md に残す（このゲームでは直さない）
- ぬりえの線画が読み込めていない・読み込めなかったときの ✓ は、何も起こさない（読み込めたら、もう一度押せる）。読み込めなかった画像を `drawImage` に渡すと例外になる
- 鳴き声（`cry/`）は使わない。`copy-assets.sh` に `--no-cry` を付け、クレジットは `VOICEVOX:ずんだもん` の 1 行だけ（詳細クレジットのページは持たない）
- 画面の題・カタログの題は `うごくおえかき・ぬりえ`、slug は `draw-and-move`。`ageRange` は `2歳〜`、`difficulty` は `やさしめ`、`devices` は `["pc", "mobile-landscape"]`

## 確認

```sh
npx vitest run && npx biome check . && npm run build
```
