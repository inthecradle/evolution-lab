import type { Mode, Selection } from "./selection";

export type LearningStep = {
  title: string;
  description: string;
  mode: Mode;
  select: Selection;
};

export const steps: readonly LearningStep[] = [
  {
    title: "適応度とは何か",
    description:
      "Fは、一定期間の利益とコストを統合して評価する量です。このモデルで何を数えるかを、まず見てみましょう。",
    mode: "intuition",
    select: "fitness",
  },
  {
    title: "F の中身",
    description:
      "共有・集団・臨場感・象徴文化の利益と、能力を維持するコスト。各項を選ぶと、数式と図の対応が見えます。",
    mode: "intuition",
    select: "share",
  },
  {
    title: "低抽象近似",
    description:
      "αが低く、無視する利益項が十分小さい領域では、個体・近縁中心の説明が有用な近似になり得ます。",
    mode: "intuition",
    select: "approximation",
  },
  {
    title: "2本の曲線",
    description:
      "αを右へ動かしてみましょう。ρ・σは固定したまま、完全モデルと近似の差を比べられます。",
    mode: "intuition",
    select: "alpha",
  },
  {
    title: "限界利益",
    description:
      "ある能力を少し増やしたとき、増える利益とコストを比べます。各座標の十分条件を、個別に確認しましょう。",
    mode: "mathematics",
    select: "cost",
  },
  {
    title: "勾配",
    description:
      "∇Fは、その地点でFが最も急に増える方向です。Mを変えると、実際に進む方向 ż も変わります。",
    mode: "mathematics",
    select: "gradient",
  },
  {
    title: "進化ダイナミクス",
    description:
      "再生すると、3つの進化座標が ż=M∇F に沿って動きます。これは個体の意思決定を描くものではありません。",
    mode: "mathematics",
    select: "zdot",
  },
  {
    title: "収束",
    description:
      "Fが増えなくなる停留点では∇F=0です。停留点集合への接近には、有界性・前方不変性などの条件も必要です。",
    mode: "mathematics",
    select: "gradient",
  },
  {
    title: "定理11との接続",
    description:
      "定理11で象徴的臨場感に関わるσは、定理12ではSymの利益項へつながります。利益とコストの比較が鍵になります。",
    mode: "mathematics",
    select: "symbolic",
  },
  {
    title: "定理12",
    description:
      "どの項を省略できるかは、領域と重みに依存します。近似が働く範囲を、条件とともに説明できるか確認しましょう。",
    mode: "proof",
    select: "fitness",
  },
];

export const explanations: Record<Selection, { name: string; text: string }> = {
  fitness: {
    name: "F · 適応度汎関数",
    text: "指定されたモデルにおいて、一定期間の利益とコストを統合して評価する量です。人の善悪や幸せを測る指標ではありません。",
  },
  base: {
    name: "−V · 基礎項",
    text: "ポテンシャルVの負の寄与です。この具体例ではV=1を固定し、追加の利益とコストの効果を観察します。",
  },
  alpha: {
    name: "α · 抽象度・抽象能力",
    text: "αを動かすと、共有・集団利益に加え、PresとSymの実効寄与も変わります。Lyapunov Labの減少率αとは別の変数です。",
  },
  rho: {
    name: "ρ · 臨場感生成能力",
    text: "抽象的・非現在的な状態に臨場感を持つ能力を表す座標です。αとは独立に操作できます。",
  },
  sigma: {
    name: "σ · 象徴文化生成能力",
    text: "象徴文化を生成する能力を表す座標です。このモデルでは、Symの利益はα・ρにも依存します。",
  },
  share: {
    name: "βShare · 共有・協力利益",
    text: "共有・協力の範囲が広がることで得られる利益です。βはその寄与の重みです。",
  },
  group: {
    name: "νG · 集団利益",
    text: "集団生存・集団適応に関連する利益です。νを大きくすると、この項の寄与が増えます。",
  },
  presence: {
    name: "μPres · 臨場感利益",
    text: "抽象的・非現在的な状態に臨場感を持てることから生じる利益です。ρとαの両方に依存します。",
  },
  symbolic: {
    name: "ωSym · 象徴文化利益",
    text: "高抽象世界を共有・記憶・伝達できることから生じる利益です。σ・ρ・αの組合せで変わります。",
  },
  cost: {
    name: "−C · 能力を維持するコスト",
    text: "抽象化・臨場感生成・象徴能力を維持する認知的・代謝的・社会的・文化的コストです。この具体例は二次関数です。",
  },
  gradient: {
    name: "∇F · 適応度勾配",
    text: "他の座標を固定して少し動かしたときのFの増え方を、3方向分まとめたベクトルです。最も急にFが増える方向を示します。",
  },
  metric: {
    name: "M · 各方向への進みやすさ",
    text: "勾配から進化座標の速度を作る行列です。M=Iなら速度と勾配は一致します。正定値なら∇FᵀM∇F≥0です。",
  },
  zdot: {
    name: "ż · 進化座標の速度",
    text: "ż=M∇Fが実際の進行方向です。進みやすさが座標ごとに違うと、最急方向∇Fと同じ向きになるとは限りません。",
  },
  "fitness-rate": {
    name: "dF/dt · 適応度の上昇速度",
    text: "時間グラフの接線の傾きです。Mが正定値で勾配流に従う間は、∇FᵀM∇F≥0となります。",
  },
  approximation: {
    name: "DEMO APPROXIMATION · 教育用の近似",
    text: "このデモでは4つの利益項を省略した投影を比較します。利己的遺伝子説の独立した厳密公式ではありません。省略した寄与が小さい領域でだけよく合います。",
  },
  state: {
    name: "z=(α,ρ,σ) · 現在の進化座標",
    text: "3つの能力を表す座標です。手動では独立に動かせます。再生時は共通の適応度地形と進みやすさMに従って同時に変化します。",
  },
};

export const proofs: {
  title: string;
  math: string;
  text: string;
  select: Selection;
}[] = [
  {
    title: "進化座標を定義",
    math: "z=(\\alpha,\\rho,\\sigma)",
    text: "3つの能力を、ひとつのベクトルzで表します。",
    select: "state",
  },
  {
    title: "適応度を定義",
    math: "F(z)=\\int_0^T L(z,t)\\,dt",
    text: "zを固定して一定期間の利益とコストを足し合わせます。本デモは時間に依存しないLとT=1を使います。",
    select: "fitness",
  },
  {
    title: "勾配流を置く",
    math: "\\dot z=M\\nabla F",
    text: "勾配を行列Mで変換して、進化座標の速度を決めます。",
    select: "zdot",
  },
  {
    title: "連鎖律を使う",
    math: "\\frac{dF}{dt}=\\nabla F^{\\mathsf T}\\dot z",
    text: "各座標の変化によるFの増減を足し合わせます。",
    select: "fitness-rate",
  },
  {
    title: "速度を代入",
    math: "\\frac{dF}{dt}=\\nabla F^{\\mathsf T}M\\nabla F",
    text: "żをM∇Fに置き換えます。画面の数値も、この式から計算しています。",
    select: "gradient",
  },
  {
    title: "正定値性を使う",
    math: "M\\succ0\\quad\\Longrightarrow\\quad\\nabla F^{\\mathsf T}M\\nabla F\\geq0",
    text: "Mが正定値なら、この二次形式は非負です。反勾配実験では、この条件が外れます。",
    select: "metric",
  },
  {
    title: "Fは非減少",
    math: "F(z(t_2))\\geq F(z(t_1))\\quad(t_2\\geq t_1)",
    text: "同じパラメータの勾配流に沿う間、Fは下がりません。手動変更は新しい実験として時間グラフを初期化します。",
    select: "fitness-rate",
  },
  {
    title: "限界利益を確認",
    math: "\\partial_\\alpha F>0,\\quad\\partial_\\rho F>0,\\quad\\partial_\\sigma F>0",
    text: "これらは無条件には成立しません。重みが一定の本デモでは、表示した十分条件が各点で成立すれば、対応する偏微分は正になります。",
    select: "cost",
  },
  {
    title: "低形質の最大点を除く",
    math: "\\partial_jF(z)>0\\ \\Longrightarrow\\ z\\notin\\mathrm{LocalMax}(F)",
    text: "許される増加方向があり、その方向の偏微分が正なら局所最大ではありません。領域全体の主張には、その領域全体での条件確認が必要です。",
    select: "alpha",
  },
  {
    title: "停留点集合へ",
    math: "\\mathcal S=\\{z:\\nabla F(z)=0\\}",
    text: "Fが上に有界で、軌道を含むコンパクトな前方不変集合があり、滑らかな勾配流と正定値性が保たれるとき、LaSalle型の論法を用います。大域最大への到達は意味しません。",
    select: "gradient",
  },
  {
    title: "条件付きの結論",
    math: "\\operatorname{dist}(z(t),\\mathcal S)\\to0",
    text: "必要な仮定のもとで停留点集合に近づきます。このデモの点ごとの条件監視だけでは、任意の設定での前方不変性や収束を証明したことにはなりません。",
    select: "fitness",
  },
];
