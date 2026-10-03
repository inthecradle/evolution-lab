# EVOLUTION LAB

日本語 | [English](README.en.md)

[**ブラウザで試す**](https://inthecradle.github.io/evolution-lab/) · [GitHubリポジトリ](https://github.com/inthecradle/evolution-lab)

**適応度を動かす。進化勾配を動かす。近似の限界を見る。**

苫米地定理12の適応度モデルを、数式・地形・曲線・軌跡の連動で学ぶ教育用Webアプリです。抽象度や能力、利益とコストの重みを変えながら、適応度がどう変化し、低抽象近似がどの範囲で役立つかを観察できます。

**COGNITIVE DYNAMICS SERIES** の第2弾です。React・TypeScript・Vite・SVG・KaTeXで構成し、計算と描画はブラウザ内で完結します。APIキーやバックエンドは不要です。

## COGNITIVE DYNAMICS SERIES

公開済みの4作品を、テーマに合わせて試せます。各Labのフッターから他の作品へ移動でき、現在のLabは選択状態で表示します。

| 公開順 | Lab                                                                   | 定理 | テーマ                 |
| ------ | --------------------------------------------------------------------- | ---- | ---------------------- |
| 第1弾  | [LYAPUNOV LAB](https://inthecradle.github.io/lyapunov-lab/)           | 01   | 収束と安定性           |
| 第2弾  | [EVOLUTION LAB](https://inthecradle.github.io/evolution-lab/)         | 12   | 適応度と進化勾配       |
| 第3弾  | [HJB LAB](https://inthecradle.github.io/hjb-lab/)                     | 08   | 価値地形と最適制御     |
| 第4弾  | [INVERSE LIMIT LAB](https://inthecradle.github.io/inverse-limit-lab/) | 16   | 抽象階層の整合と固定点 |

## できること

- 完全な適応度モデルと、4つの利益項を省略した教育用近似を比較
- 共有・集団・臨場感・象徴文化の利益と、コストの寄与を個別に表示
- α・ρ・σ、利益の重み、コスト係数、各方向への進みやすさMを調整
- 2Dの適応度地形、等高線、勾配と進行方向、状態点の軌跡を表示
- α・ρ・σの3D座標空間を回転して観察（色が適応度Fを表します）
- 勾配流の再生・一時停止・リセットと、F(t)・接線の同期表示
- 限界利益と限界コスト、適応度の非減少に必要な条件を確認
- 近似を壊す、高コストにする、反勾配にする実験プリセット
- 直感・数式・証明の3モード、学習ナビ、証明のステップ再生、理解確認問題
- スマートフォン表示、スライダーと状態点のキーボード操作

## 使い方

まず「低抽象度」を選び、αスライダーを動かして2本の曲線と寄与バーを見比べます。次にρ・σや各利益の重みを変えると、省略した項が近似に与える影響を確認できます。

| 座標 | 意味             |
| ---- | ---------------- |
| α    | 抽象度・抽象能力 |
| ρ    | 臨場感生成能力   |
| σ    | 象徴文化生成能力 |

3つのスライダーは独立しています。比較曲線の点を左右にドラッグするとαを、2D地形の点をドラッグするとα・ρを変更できます。点にフォーカスして矢印キーで動かすこともできます。数式の項や図を選ぶと、対応する表示と説明が強調されます。

「勾配流を観察」を選んで再生すると、`ż = M∇F` に沿って3座標が同時に動きます。再生速度は0.5倍です。F(t)の横軸とdF/dtはモデル内の進化時間に基づきます。座標や係数を手動変更すると、新しい実験として時間と軌跡が初期化されます。スマートフォンでは地形のすぐ下に再生ボタンを配置しています。

このLabのαは抽象度を表します。LYAPUNOV LABの減少率αとは異なる変数です。

## 数学モデルと近似の位置づけ

適応度は、一定期間の利益とコストを統合して評価する量です。本アプリでは、進化座標zを固定した時間非依存の積分内関数と評価期間T=1を使います。利益には滑らかな飽和関数を、コストには二次関数を選んでいます。これらは定理の構造を可視化するための具体例です。

**低抽象近似は教育用の投影です。** Share・G・Pres・Symの4利益項を省略し、基礎項とコストを残します。利己的遺伝子説の独立した厳密公式や、遺伝子頻度・個体群動態のシミュレーションではありません。

比較曲線の色付き帯は、α=0から連続して「近似指標90%以上」を満たす範囲です。これは、省略項の割合が全寄与の絶対値総和の10%以下という教育用の目安です。重みやρ・σ、コストを変えると帯の幅も変わります。近似指標は統計的な予測精度ではなく、定理上の境界を定めるものでもありません。

限界利益メーターは「能力を少し増やしたときの追加利益と追加コスト」を比較します。表示する十分条件と、全項を微分した実際の勾配は区別しています。非対角のMでは、正の偏微分がその座標の正の速度を保証するとは限りません。

Mが正定値の勾配流では `dF/dt = ∇FᵀM∇F ≥ 0` です。軌道はRK4で小刻みに積分し、表示領域から退出する場合は境界で停止します。この停止は停留点への収束を意味しません。停留点集合への接近には有界性・前方不変性などの条件が必要で、大域最大への到達を無条件には保証しません。

具体式、勾配、近似指標の定義、数値計算と成立条件は[数学モデルの説明](docs/mathematics.md)を参照してください。

## 起動

Node.js 22.12以上が必要です。`package.json` のあるリポジトリのルートで実行します。

```sh
npm ci
npm run dev
```

ターミナルに表示されるURLを開きます。通常は **http://127.0.0.1:5174/** です。

アプリの画面は日本語です。英語の導入・操作説明は [README.en.md](README.en.md) にあります。

## 検証

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

単体テストは解析勾配、適応度の非減少、停留点への接近、境界停止、近似の範囲、条件破壊、証明用数式の描画を確認します。ブラウザテストはPC・スマートフォンで、入力同期、図と数式の選択、ドラッグ、再生・停止、証明、3D、理解確認問題を操作します。

ブラウザテストは事前にビルドした `dist` を `/evolution-lab/` 配下から配信し、リポジトリ名を含むURLでのアセット読み込みも確認します。

## ビルドと配信

```sh
npm run build
npm run preview
```

生成される `dist` が静的サイトの配信対象です。GitHub Pagesなどの静的ホスティングで配信できます。`base: './'` とページ内ナビゲーションを使うため、リポジトリ名に依存したアセットパスや、SPA用の404フォールバックは不要です。

[GitHub Actionsワークフロー](.github/workflows/pages.yml)で、`main`へのpush時に単体テスト・ビルド・PC／スマートフォンのブラウザテストを実行し、成功後にGitHub Pagesへ自動配信します。Pull Requestでも同じ検証を実行します。配信先リポジトリの「Settings → Pages → Source」は「GitHub Actions」に設定します。

公開ビルドのフッターから、シリーズ4作品の公開サイトへ移動できます。

`node_modules`、`dist`、ブラウザテストの出力は `.gitignore` で除外しています。

## 開発用の構成

```text
src/App.tsx                         状態管理・操作・条件監視
src/components/Visualizations.tsx   地形・比較曲線・時間グラフ
src/components/MathToken.tsx        数式と図の選択連携
src/components/SeriesChrome.tsx     共通ヘッダー・フッター
src/model/evolutionModel.ts        適応度と解析勾配
src/model/fitnessTerms.ts          教育用の具体関数
src/model/approximationModel.ts    近似投影と範囲判定
src/model/gradientFlow.ts          移動行列・速度・RK4
src/learning.ts                   説明と証明の各ステップ
tests/                            ブラウザ操作の検証
docs/mathematics.md                数学モデルの説明
```

ヘッダーとフッターは `src/components/SeriesChrome.tsx` と `series-chrome.css` に分離しています。`SeriesChrome.tsx` はReact製のLYAPUNOV LAB / EVOLUTION LAB / INVERSE LIMIT LABの3作品で、`series-chrome.css` は静的HTMLのHJB LABを含む4作品で同じ内容を保持します。各アプリを独立してビルドでき、共通デザインを変更するときは該当する全コピーを同期します。

## 出典・シリーズ

- 苫米地英人『[Tomabechi Theory of Evolution (5-Theorem Edition)](https://tomabechi.jp/TomabechiEvolution5theoremsEN.html)』§4・§5・Appendix A.6
- [コーチングの夜明け](https://note.com/dawn_of_coaching) ／ CognitiveMind Inc.
