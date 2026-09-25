import { SeriesHeader, SeriesFooter } from "./components/SeriesChrome";
import { useEffect, useRef, useState } from "react";
import {
  advance,
  approximationProjection,
  APPROXIMATION_QUALITY_THRESHOLD,
  defaultParams,
  fitnessModel,
  flow,
  insideDomain,
  marginals,
  type Params,
  type Vec3,
} from "./model";
import {
  FitnessCurveComparison,
  FitnessLandscape,
  FitnessTimeGraph,
  type Sample,
  type Selection,
} from "./components/Visualizations";
import { MathText, MathToken } from "./components/MathToken";
import { explanations, proofs, steps } from "./learning";

type Mode = "intuition" | "mathematics" | "proof";
const initialState: Vec3 = [0.05, 0.35, 0.35];
const axes = ["alpha", "rho", "sigma"] as const;
const symbols = ["α", "ρ", "σ"];
const axisNames = ["抽象度・抽象能力", "臨場感生成能力", "象徴文化生成能力"];
const termIds = [
  "base",
  "share",
  "group",
  "presence",
  "symbolic",
  "cost",
] as const;
const termLabels = ["−V", "β Share", "ν G", "μ Pres", "ω Sym", "−C"];
const termColors = [
  "#8d9aaa",
  "#65e6d0",
  "#8da7ff",
  "#77cafa",
  "#c495ff",
  "#ff6b6b",
];
const format = (value: number) =>
  Math.abs(value) < 0.0005 ? "0.000" : value.toFixed(3);
const signed = (value: number) => `${value > 0 ? "+" : ""}${format(value)}`;
const sample = (state: Vec3, params: Params, time = 0): Sample => ({
  state: [...state],
  time,
  fitness: fitnessModel(state, params).total,
  rate: flow(state, params).fitnessRate,
});

function Slider({
  label,
  value,
  onChange,
  max = 1,
  min = 0,
  step = 0.01,
  suffix = "",
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  max?: number;
  min?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <label className="slider">
      <span>
        {label}
        <output>
          {value.toFixed(2)}
          {suffix}
        </output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function Quiz() {
  const [answer, setAnswer] = useState<number | null>(null);
  const [gapAnswer, setGapAnswer] = useState<number | null>(null);
  const [blanks, setBlanks] = useState<Record<number, string>>({});
  const questions = [
    { prompt: "z = ( __ , ρ, σ )", options: ["α", "F", "M"], correct: "α" },
    { prompt: "ż = M __", options: ["∇F", "F", "C"], correct: "∇F" },
    { prompt: "dF/dt = ∇Fᵀ __", options: ["M∇F", "−∇F", "z"], correct: "M∇F" },
    {
      prompt: "Mが正定値なら dF/dt __ 0",
      options: ["≥", "<", "="],
      correct: "≥",
    },
    {
      prompt: "正の偏微分の十分条件：限界利益 __ 限界コスト",
      options: [">", "<", "="],
      correct: ">",
    },
  ];
  return (
    <div className="quiz">
      <div className="eyebrow">CHECK YOUR UNDERSTANDING</div>
      <h3>近似は、どの範囲で役立つでしょう。</h3>
      <p>
        低い抽象度で、完全モデルと個体・近縁中心のモデルがほぼ同じ予測をする場合、その近似をどう捉えますか。
      </p>
      <div className="quiz-options">
        {[
          "常に間違い",
          "その領域では有用な近似になり得る",
          "完全に同一の理論",
          "数学では比較できない",
        ].map((text, index) => (
          <button
            key={text}
            aria-pressed={answer === index}
            onClick={() => setAnswer(index)}
          >
            {String.fromCharCode(65 + index)}. {text}
          </button>
        ))}
      </div>
      {answer !== null && (
        <p role="status" className={answer === 1 ? "success" : "warning"}>
          {answer === 1
            ? "その通りです。無視した項が十分小さい範囲で、近似が役立ちます。"
            : "2本が近い領域と離れる領域を見比べてみましょう。有用な近似と、完全に同一の理論は区別できます。"}
        </p>
      )}
      <details>
        <summary>αを上げた後の問い</summary>
        <p>ρ・σを固定してαを上げたとき、何が変わりましたか。</p>
        <div className="quiz-options">
          {[
            "無視していた利益項の寄与が大きくなった",
            "人の善悪が切り替わった",
          ].map((text, i) => (
            <button key={text} onClick={() => setGapAnswer(i)}>
              {text}
            </button>
          ))}
        </div>
        {gapAnswer !== null && (
          <p className={gapAnswer === 0 ? "success" : "warning"}>
            {gapAnswer === 0
              ? "はい。近似が省略していた情報を、項別バーで確かめられます。"
              : "ここで変わるのは、モデルの利益とコストの寄与です。価値判断を表すスイッチはありません。"}
          </p>
        )}
      </details>
      <details>
        <summary>証明を完成させる · 5問</summary>
        <div className="fill-questions">
          {questions.map((q, index) => (
            <label key={q.prompt}>
              <span>{q.prompt}</span>
              <select
                aria-label={q.prompt}
                value={blanks[index] ?? ""}
                onChange={(e) =>
                  setBlanks({ ...blanks, [index]: e.target.value })
                }
              >
                <option value="">選択</option>
                {q.options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              {blanks[index] && (
                <span
                  className={
                    blanks[index] === q.correct ? "success" : "warning"
                  }
                >
                  {blanks[index] === q.correct ? "✓" : "もう一度"}
                </span>
              )}
            </label>
          ))}
        </div>
      </details>
    </div>
  );
}

export default function App() {
  const [params, setParams] = useState<Params>(() =>
    structuredClone(defaultParams),
  );
  const [history, setHistory] = useState<Sample[]>(() => [
    sample(initialState, defaultParams),
  ]);
  const historyRef = useRef(history);
  const originRef = useRef<Vec3>([...initialState]);
  const [running, setRunning] = useState(false);
  const [boundary, setBoundary] = useState(false);
  const [mode, setMode] = useState<Mode>("intuition");
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<Selection>("fitness");
  const [advanced, setAdvanced] = useState(false);
  const [proofIndex, setProofIndex] = useState(0);
  const [proofPlaying, setProofPlaying] = useState(false);
  const [showSymbolNote, setShowSymbolNote] = useState(true);
  const [compactLayout, setCompactLayout] = useState(
    () => window.matchMedia("(max-width: 800px)").matches,
  );
  const current = history[history.length - 1];
  const state = current.state;
  const terms = fitnessModel(state, params);
  const projection = approximationProjection(state, params);
  const dynamics = flow(state, params);
  const marginal = marginals(state, params);
  const norm = Math.hypot(...dynamics.gradient);
  const localMarginal = marginal.every((item) => item.net > 1e-9);
  const mathVisible = mode !== "intuition";

  function restart(z: Vec3, p: Params = params) {
    setRunning(false);
    setBoundary(false);
    const next = [sample(z, p)];
    originRef.current = [...z];
    historyRef.current = next;
    setHistory(next);
  }
  function changeState(z: Vec3) {
    restart(z);
  }
  function changeParams(next: Params) {
    setParams(next);
    restart(state, next);
  }
  function resetAll() {
    const next = structuredClone(defaultParams);
    setParams(next);
    restart(initialState, next);
    setSelected("fitness");
  }
  function select(id: Selection) {
    setSelected(id);
  }
  function navigate(index: number) {
    setStep(index);
    if (index >= 4 && index <= 8) setMode("mathematics");
    else if (index === 9) setMode("proof");
    else setMode("intuition");
    setSelected(
      (
        [
          "fitness",
          "share",
          "approximation",
          "alpha",
          "cost",
          "gradient",
          "zdot",
          "gradient",
          "symbolic",
          "fitness",
        ] as Selection[]
      )[index],
    );
  }
  function preset(kind: string) {
    const next = structuredClone(defaultParams);
    let z: Vec3 = [...initialState];
    if (kind === "high") z = [0.75, 0.65, 0.65];
    if (kind === "weights") {
      next.weights = [16, 16, 16, 16];
      z = [0.08, 0.35, 0.35];
    }
    if (kind === "cost") {
      next.costs = [12, 12, 12];
      z = [0.18, 0.2, 0.2];
    }
    if (kind === "ascent" || kind === "reverse") {
      z = [0.25, 0.2, 0.1];
      setMode("mathematics");
    }
    if (kind === "reverse") next.experiment = true;
    setParams(next);
    restart(z, next);
  }

  useEffect(() => {
    const media = window.matchMedia("(max-width: 800px)");
    const update = () => setCompactLayout(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = 0;
    let accumulated = 0;
    const tick = (stamp: number) => {
      if (!last) last = stamp;
      accumulated += Math.min((stamp - last) / 1000, 0.1);
      last = stamp;
      if (accumulated >= 1 / 30) {
        const h = historyRef.current;
        const latest = h[h.length - 1];
        // Half-speed playback; model time and dF/dt retain their original units.
        const next = advance(
          latest.state,
          params,
          Math.min(accumulated, 0.05) * 0.5,
        );
        accumulated = 0;
        if (next.elapsed > 0) {
          const updated = [
            ...h,
            sample(next.state, params, latest.time + next.elapsed),
          ].slice(-1800);
          historyRef.current = updated;
          setHistory(updated);
        }
        if (next.boundary) {
          setBoundary(true);
          setRunning(false);
          return;
        }
        if (Math.hypot(...flow(next.state, params).gradient) < 1e-5) {
          setRunning(false);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, params]);

  useEffect(() => {
    if (!proofPlaying) return;
    const timer = window.setTimeout(() => {
      if (proofIndex >= proofs.length - 1) {
        setProofPlaying(false);
        setRunning(false);
      } else {
        setProofIndex(proofIndex + 1);
      }
    }, 2300);
    return () => clearTimeout(timer);
  }, [proofPlaying, proofIndex]);
  useEffect(() => {
    if (mode === "proof") setSelected(proofs[proofIndex].select);
  }, [proofIndex, mode]);
  useEffect(() => {
    if (mode !== "proof") setProofPlaying(false);
  }, [mode]);

  const token = (id: Selection, math: string, label?: string) => (
    <MathToken
      id={id}
      math={math}
      selected={selected}
      onSelect={select}
      label={label}
    />
  );
  const maxContribution = Math.max(
    1,
    ...termIds.map((id) => Math.abs(terms[id])),
  );
  const proof = proofs[proofIndex];
  const playbackControls = (
    <div className="playback-controls" data-testid="playback-controls">
      <div className="playback">
        <button
          className="primary"
          aria-label={running ? "一時停止" : "再生"}
          disabled={boundary}
          onClick={() => setRunning(!running)}
        >
          {running ? "Ⅱ 一時停止" : "▶ 再生"}
        </button>
        <button
          className="secondary"
          onClick={() => restart(originRef.current)}
        >
          ↺ 軌跡をリセット
        </button>
        <output data-testid="time">t = {current.time.toFixed(2)}</output>
      </div>
      <p className="caption">
        再生：CO-EVOLUTION ·
        ż=M∇Fで3変数が同時に動きます。手動変更すると時間と軌跡を初期化します。
      </p>
      {boundary && (
        <p className="warning" role="status">
          表示領域Dの境界で停止しました。∇F=0への収束を意味しません。座標や係数を変更して再開できます。
        </p>
      )}
      {norm < 1e-5 && (
        <p className="success" role="status">
          STATIONARY SET · ‖∇F‖ &lt; 10⁻⁵（数値的な停留判定）
        </p>
      )}
    </div>
  );
  return (
    <main className="app-shell">
      <SeriesHeader lab="evolution" />
      <section className="hero">
        <div>
          <div className="eyebrow">THEOREM 12 / EVOLUTIONARY FITNESS</div>
          <h1>
            適応度を動かす。
            <br />
            近似の限界を見る。
          </h1>
          <p>
            なぜ低抽象度では利己的に見え、
            <br className="mobile-break" />
            抽象度が上がると違う景色が現れるのか。
          </p>
        </div>
        <div className="hero-side">
          <span className="live-label">
            <i /> INTERACTIVE EXPERIMENT
          </span>
          <p>数式から地形へ。地形から理解へ。</p>
        </div>
      </section>
      {showSymbolNote && (
        <aside className="symbol-note">
          <strong>SYMBOL NOTE</strong>
          <span>
            このLabでは <b>αは抽象度</b> です。Lyapunov
            Labの減少率αとは別の変数です。
          </span>
          <button
            aria-label="記号の注意を閉じる"
            onClick={() => setShowSymbolNote(false)}
          >
            ×
          </button>
        </aside>
      )}
      <nav className="step-navigation" aria-label="学習ステップ">
        {steps.map(([name], index) => (
          <button
            key={name}
            aria-current={step === index ? "step" : undefined}
            onClick={() => navigate(index)}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            {name}
          </button>
        ))}
      </nav>
      <div className="workspace-header" id="experiment">
        <div>
          <span className="eyebrow">
            EXPERIMENT {String(step + 1).padStart(2, "0")}
          </span>
          <h2>{steps[step][0]}</h2>
        </div>
        <div className="segmented" role="group" aria-label="表示モード">
          {(
            [
              ["intuition", "直感"],
              ["mathematics", "数式"],
              ["proof", "証明"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="step-intro">{steps[step][1]}</p>

      <section
        className={`formula-panel panel ${mathVisible ? "expanded" : ""}`}
        aria-label="適応度の数式"
      >
        <div className="section-heading">
          <span className="eyebrow">EVOLUTIONARY FITNESS FUNCTIONAL</span>
          <span className="badge">THEOREM STRUCTURE</span>
        </div>
        <div className="formula-line">
          {token("fitness", "F_i")}
          {mathVisible && (
            <>
              <span>(</span>
              {token("alpha", "\\alpha_i")}, {token("rho", "\\rho_i")},{" "}
              {token("sigma", "\\sigma_i")}
              <span>)</span>
            </>
          )}
          <span>=</span>
          {mathVisible && <MathText math={"\\int_0^T\\bigl["} />}
          {token("base", "-V_i")}
          {token(
            "share",
            "+\\beta_i(\\alpha_i)\\operatorname{Share}_i" +
              (mathVisible ? "(\\alpha_i)" : ""),
          )}
          {token("group", "+\\nu_i G_i" + (mathVisible ? "(\\alpha_i)" : ""))}
          {token(
            "presence",
            "+\\mu_i\\operatorname{Pres}_i" +
              (mathVisible ? "(\\rho_i,\\alpha_i)" : ""),
          )}
          {token(
            "symbolic",
            "+\\omega_i\\operatorname{Sym}_i" +
              (mathVisible ? "(\\sigma_i,\\rho_i,\\alpha_i)" : ""),
          )}
          {token(
            "cost",
            "-C_i" + (mathVisible ? "(\\alpha_i,\\rho_i,\\sigma_i)" : ""),
          )}
          {mathVisible && <MathText math={"\\bigr]\\,dt"} />}
        </div>
        <div className="formula-foot">
          <span>
            {mathVisible
              ? "各項をクリックすると、対応する図と説明が選択されます。"
              : "固定したz・一定の積分内関数・T=1で評価した教育用モデル。各項をクリックできます。"}
          </span>
          {token(
            "approximation",
            "\\text{DEMO APPROXIMATION}",
            "教育用近似を選択",
          )}
        </div>
      </section>

      <div className={`visual-grid ${mode === "intuition" ? "intuition" : ""}`}>
        <section className="panel landscape-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">FITNESS LANDSCAPE</span>
              <h3>進化座標がつくる地形</h3>
            </div>
            <div className="segmented compact">
              <button
                aria-pressed={!advanced}
                onClick={() => setAdvanced(false)}
              >
                2D
              </button>
              <button aria-pressed={advanced} onClick={() => setAdvanced(true)}>
                3D
              </button>
            </div>
          </div>
          <FitnessLandscape
            state={state}
            params={params}
            selected={selected}
            onSelect={select}
            onChange={changeState}
            history={history}
            advanced={advanced}
          />
          {compactLayout && playbackControls}
          <div className="landscape-footer">
            <button
              onClick={() => select("gradient")}
              className="legend-button yellow"
            >
              ↗ ∇F 勾配
            </button>
            <button
              onClick={() => select("zdot")}
              className="legend-button blue"
            >
              ↗ ż 進行方向
            </button>
            <span>
              {advanced
                ? "α・ρ・σの3軸 / 色 = F"
                : `α–ρ断面 / σ = ${state[2].toFixed(2)}`}
            </span>
          </div>
        </section>
        <section className="panel comparison-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">FULL vs LOW-ABSTRACTION VIEW</span>
              <h3>2本の曲線、その差を探る</h3>
            </div>
            <span className="badge">DEMO</span>
          </div>
          <FitnessCurveComparison
            state={state}
            params={params}
            selected={selected}
            onSelect={select}
            onChange={changeState}
          />
          <div className="approximation-readout">
            <div>
              <span className="eyebrow">APPROXIMATION QUALITY</span>
              <strong data-testid="quality">
                {projection.quality.toFixed(1)}
                <small>%</small>
              </strong>
              <div className="quality-track">
                <i style={{ width: `${projection.quality}%` }} />
              </div>
            </div>
            <div>
              <span className="eyebrow">
                ΔF <small>DEMO DIAGNOSTIC</small>
              </span>
              <strong data-testid="gap">{signed(projection.demoGap)}</strong>
              <span className="muted">F full − F low-approx</span>
            </div>
          </div>
          <p
            className={`approximation-status ${projection.quality < 65 ? "warning" : "muted"}`}
            data-testid="approximation-status"
          >
            {projection.quality >= APPROXIMATION_QUALITY_THRESHOLD
              ? "DEMO CRITERION MET · 省略項の割合が10%以下"
              : state[0] < 0.2 && projection.quality < 65
                ? "APPROXIMATION FAILED IN THIS DEMO"
                : "THE APPROXIMATION IS LOSING INFORMATION"}
          </p>
        </section>
      </div>

      <div className="experiment-grid">
        <section
          className="panel contribution-panel"
          aria-label="適応度の項別寄与"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">FITNESS CONTRIBUTION</span>
              <h3>何が適応度をつくるのか</h3>
            </div>
            <span className="badge">T = 1</span>
          </div>
          <div className="contribution-bars">
            {termIds.map((id, index) => (
              <button
                key={id}
                className="contribution-row"
                data-testid={`contribution-${id}`}
                data-selected={selected === id}
                aria-pressed={selected === id}
                onClick={() => select(id)}
              >
                <span className="term-label">
                  {termLabels[index]}
                  <small>
                    {index === 0 ? "BASE" : index === 5 ? "COST" : "BENEFIT"}
                  </small>
                </span>
                <span className="bar-track">
                  <i
                    style={{
                      width: `${Math.max(0.25, (Math.abs(terms[id]) / maxContribution) * 100)}%`,
                      background: termColors[index],
                    }}
                  />
                </span>
                <output style={{ color: termColors[index] }}>
                  {signed(terms[id])}
                </output>
              </button>
            ))}
          </div>
          <button className="net-fitness" onClick={() => select("fitness")}>
            <span>
              NET F <small>FULL FITNESS</small>
            </span>
            <strong data-testid="full-fitness">{signed(terms.total)}</strong>
          </button>
        </section>
        <section className="panel trait-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">TRAIT CONTROLS</span>
              <h3>3つの座標を動かす</h3>
            </div>
            <span className="badge">INDEPENDENT</span>
          </div>
          {axes.map((id, index) => (
            <div
              className="trait-control"
              data-selected={selected === id || selected === "state"}
              key={id}
            >
              <button
                className="trait-symbol"
                aria-label={`${symbols[index]}の説明`}
                onClick={() => select(id)}
              >
                {symbols[index]}
              </button>
              <Slider
                label={`${symbols[index]} ${axisNames[index]}`}
                value={state[index]}
                onChange={(n) => {
                  const next = [...state] as Vec3;
                  next[index] = n;
                  select(id);
                  changeState(next);
                }}
              />
            </div>
          ))}
          <div className="trait-scale">
            <span>LOW 0.00</span>
            <span>HIGH 1.00</span>
          </div>
          {!compactLayout && playbackControls}
        </section>
      </div>

      <aside className="explanation-panel" aria-live="polite">
        <span className="explanation-icon">↔</span>
        <div>
          <h3>{explanations[selected].name}</h3>
          <p>{explanations[selected].text}</p>
        </div>
      </aside>

      <section className="panel parameter-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CHANGE THE ASSUMPTIONS</span>
            <h3>条件を変えて、確かめる</h3>
          </div>
          <button className="text-button" onClick={resetAll}>
            すべて初期値に戻す ↺
          </button>
        </div>
        <div className="presets" role="group" aria-label="実験プリセット">
          {[
            ["low", "低抽象度"],
            ["high", "高抽象度"],
            ["weights", "近似を壊す"],
            ["cost", "コストを上げる"],
            ["ascent", "勾配流を観察"],
            ["reverse", "反勾配を試す"],
          ].map(([id, label]) => (
            <button key={id} onClick={() => preset(id)}>
              {label}
            </button>
          ))}
        </div>
        <details>
          <summary>利益の重み・コストを調整</summary>
          <div className="parameters-columns">
            <div>
              <h4>BENEFIT WEIGHTS</h4>
              {["β Share", "ν G", "μ Pres", "ω Sym"].map((name, index) => (
                <Slider
                  key={name}
                  label={name}
                  value={params.weights[index]}
                  max={16}
                  step={0.05}
                  onChange={(n) => {
                    const weights = [...params.weights] as Params["weights"];
                    weights[index] = n;
                    select(termIds[index + 1]);
                    changeParams({ ...params, weights });
                  }}
                />
              ))}
            </div>
            <div>
              <h4>COST COEFFICIENTS</h4>
              {symbols.map((name, index) => (
                <Slider
                  key={name}
                  label={`c${name} コスト係数`}
                  value={params.costs[index]}
                  min={0.05}
                  max={12}
                  step={0.05}
                  onChange={(n) => {
                    const costs = [...params.costs] as Vec3;
                    costs[index] = n;
                    select("cost");
                    changeParams({ ...params, costs });
                  }}
                />
              ))}
              <p className="caption">
                C = cα α² + cρ ρ² + cσ σ²
                <br />
                利益は飽和し、コストは能力の二乗で増えます。
              </p>
            </div>
          </div>
        </details>
        <details
          open={mathVisible}
          className="mobility-controls"
          data-selected={selected === "metric"}
        >
          <summary>M · 各方向への進みやすさ</summary>
          <div className="mobility-grid">
            {symbols.map((name, index) => (
              <Slider
                key={name}
                label={`m${name}`}
                value={params.mobility[index]}
                min={0.05}
                max={2}
                step={0.05}
                onChange={(n) => {
                  const mobility = [...params.mobility] as Vec3;
                  mobility[index] = n;
                  select("metric");
                  changeParams({ ...params, mobility });
                }}
              />
            ))}
            <button
              className="secondary"
              onClick={() =>
                changeParams({
                  ...params,
                  mobility: [1, 1, 1],
                  coupling: 0,
                  experiment: false,
                })
              }
            >
              M = I にする
            </button>
          </div>
          <details>
            <summary>ADVANCED · 対称行列の連動</summary>
            <Slider
              label="非対角の連動 q"
              value={params.coupling}
              min={-0.45}
              max={0.9}
              step={0.05}
              onChange={(n) => changeParams({ ...params, coupling: n })}
            />
            <p className="caption">
              M = D½ R(q)
              D½。Rは対角1・非対角qの相関型行列です。この範囲では正定値を保ちます。
            </p>
          </details>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={params.experiment}
              onChange={(event) =>
                changeParams({ ...params, experiment: event.target.checked })
              }
            />
            EXPERIMENT · Mを−Mにして反勾配へ
          </label>
        </details>
        {params.experiment && (
          <div className="condition-warning" role="status">
            <strong>GRADIENT-ASCENT ASSUMPTION LOST</strong>
            <p>
              定理12の条件外を試す教育実験です。Mの正定値性を外しており、適応度の非減少は保証されません。
            </p>
          </div>
        )}
      </section>

      <section className="panel marginal-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">MARGINAL BENEFIT / COST</span>
            <h3>もう少し増やすと、利益はコストを上回るか</h3>
          </div>
          <span className={`badge ${localMarginal ? "success" : "warning"}`}>
            {localMarginal ? "LOCAL CONDITIONS MET" : "CONDITION CHECK"}
          </span>
        </div>
        <div className="marginal-grid">
          {marginal.map((item, index) => (
            <div className="marginal-card" key={index}>
              <h4>
                {symbols[index]} <span>{axisNames[index]}</span>
              </h4>
              {mathVisible && (
                <div className="marginal-equation">
                  <MathText
                    math={
                      [
                        "\\beta\\partial_\\alpha\\mathrm{Share}+\\nu\\partial_\\alpha G>\\partial_\\alpha C",
                        "\\mu\\partial_\\rho\\mathrm{Pres}>\\partial_\\rho C",
                        "\\omega\\partial_\\sigma\\mathrm{Sym}>\\partial_\\sigma C",
                      ][index]
                    }
                  />
                </div>
              )}
              {[
                ["BENEFIT", item.benefit],
                ["COST", item.cost],
              ].map(([name, value]) => (
                <div
                  className={`meter-row ${name === "COST" ? "cost" : ""}`}
                  key={name}
                >
                  <span>{name}</span>
                  <div className="bar-track">
                    <i
                      style={{
                        width: `${(Number(value) / Math.max(item.benefit, item.cost, 0.001)) * 100}%`,
                      }}
                    />
                  </div>
                  <output>{format(Number(value))}</output>
                </div>
              ))}
              <p
                className={item.net > 1e-9 ? "success" : "warning"}
                data-testid={`marginal-${index}`}
              >
                {item.net > 1e-9
                  ? "✓ SUFFICIENT CONDITION MET"
                  : "NO GUARANTEED UPWARD SELECTION HERE"}
              </p>
              <div className="caption">
                完全な偏微分 ∂F/∂{symbols[index]} ={" "}
                {signed(dynamics.gradient[index])}
              </div>
            </div>
          ))}
        </div>
        <p className="caption">
          現在点での十分条件です。本デモはβ一定・V一定で、省略された利益の交差偏微分が非負です。条件が不成立でも、完全な勾配が負とは限りません。実際の速度żはMにも依存し、非対角Mでは座標ごとの増加を保証しません。
        </p>
        {!localMarginal && (
          <p className="warning small">
            MARGINAL-BENEFIT CONDITION LOST ·
            高いα・ρ・σへの移動を無条件には保証できません。
          </p>
        )}
      </section>

      {mathVisible && (
        <div className="dynamics-grid">
          <section className="panel dynamics-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">EVOLUTIONARY ASCENT</span>
                <h3>勾配と、実際の動き</h3>
              </div>
            </div>
            <div className="dynamics-equation">
              {token("zdot", "\\dot z")} = {token("metric", "M")}
              {token("gradient", "\\nabla F")}
            </div>
            <div className="vector-readout">
              <button onClick={() => select("gradient")}>
                <span>∇F</span>
                <code>({dynamics.gradient.map(format).join(", ")})</code>
              </button>
              <button onClick={() => select("zdot")}>
                <span>ż</span>
                <code>({dynamics.velocity.map(format).join(", ")})</code>
              </button>
              <button onClick={() => select("metric")}>
                <span>M</span>
                <span className="matrix">
                  {dynamics.mobility.map((row, i) => (
                    <code key={i}>
                      {row.map((n) => n.toFixed(2)).join("　")}
                    </code>
                  ))}
                </span>
              </button>
            </div>
            <div className="rate-readout">
              {token("fitness-rate", "\\frac{dF}{dt}")}
              <strong
                className={dynamics.fitnessRate < 0 ? "danger" : "success"}
                data-testid="fitness-rate"
              >
                {signed(dynamics.fitnessRate)}
              </strong>
              <span>
                {dynamics.positiveDefinite ? "∇FᵀM∇F ≥ 0" : "正定値の仮定なし"}
              </span>
            </div>
            <p className="caption">
              ‖∇F‖ = {format(norm)}。M=Iなら、勾配と速度は一致します。
            </p>
          </section>
          <section className="panel time-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">FITNESS OVER TIME</span>
                <h3>適応度は、どう変化するか</h3>
              </div>
              <span className="badge">F(z(t))</span>
            </div>
            <FitnessTimeGraph
              history={history}
              selected={selected}
              onSelect={select}
            />
            <p className="caption">
              横軸は進化時間。曲線はF、接線の傾きはdF/dtです。直近1,800点を表示します。
            </p>
          </section>
        </div>
      )}

      {mode === "proof" && (
        <section className="panel proof-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EVOLUTION PROOF ENGINE</span>
              <h3>条件を確かめながら、一行ずつ。</h3>
            </div>
            <button
              className="primary"
              onClick={() => {
                if (proofIndex === proofs.length - 1) setProofIndex(0);
                setProofPlaying(!proofPlaying);
                setRunning(!proofPlaying && !boundary && norm >= 1e-5);
              }}
            >
              {proofPlaying ? "Ⅱ 証明を停止" : "▶ PROOF"}
            </button>
          </div>
          <div className="proof-layout">
            <ol className="proof-list">
              {proofs.map((p, index) => (
                <li key={p.title}>
                  <button
                    aria-current={proofIndex === index ? "step" : undefined}
                    onClick={() => {
                      setProofIndex(index);
                      setProofPlaying(false);
                    }}
                  >
                    <span>
                      {index < proofIndex
                        ? "✓"
                        : String(index + 1).padStart(2, "0")}
                    </span>
                    {p.title}
                  </button>
                </li>
              ))}
            </ol>
            <div className="proof-content">
              <div className="eyebrow">
                STEP {String(proofIndex + 1).padStart(2, "0")} / 11
              </div>
              <h3>{proof.title}</h3>
              <div className="proof-math">
                <MathText math={proof.math} />
              </div>
              <p>{proof.text}</p>
              {proofIndex >= 5 && !dynamics.positiveDefinite && (
                <p className="warning">
                  CONDITION LOST ·
                  現在の反勾配設定では、この非減少の結論を適用できません。
                </p>
              )}
              {proofIndex >= 7 && !localMarginal && (
                <p className="warning">
                  現在点では、3つの限界利益条件のすべては満たされていません。
                </p>
              )}
              {proofIndex >= 9 && (
                <p className="warning">
                  CONDITIONAL ·
                  許容領域Dが有界なだけでは、前方不変性は保証されません。任意設定での収束は未検証です。
                </p>
              )}
              <div className="proof-controls">
                <button
                  className="secondary"
                  disabled={proofIndex === 0}
                  onClick={() => {
                    setProofPlaying(false);
                    setProofIndex(proofIndex - 1);
                  }}
                >
                  ← 前へ
                </button>
                <button
                  className="secondary"
                  disabled={proofIndex === proofs.length - 1}
                  onClick={() => {
                    setProofPlaying(false);
                    setProofIndex(proofIndex + 1);
                  }}
                >
                  次へ →
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {mathVisible && (
        <section className="panel condition-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CONDITION MONITOR</span>
              <h3>確認した条件と、追加で必要な仮定</h3>
            </div>
            <span
              className={`badge ${dynamics.positiveDefinite && !boundary ? "success" : "warning"}`}
            >
              {dynamics.positiveDefinite && !boundary
                ? "ASCENT VALID"
                : "CONDITION LOST"}
            </span>
          </div>
          <div className="conditions">
            <span className="success">✓ Fは滑らか</span>
            <span className={dynamics.positiveDefinite ? "success" : "warning"}>
              {dynamics.positiveDefinite ? "✓" : "×"} Mは正定値
            </span>
            <span className={insideDomain(state) ? "success" : "warning"}>
              ✓ 現在点はD内
            </span>
            <span className="success">
              ✓ D=[0,1]³はコンパクト・FはD上で有界
            </span>
            {marginal.map((item, i) => (
              <span key={i} className={item.net > 1e-9 ? "success" : "warning"}>
                {item.net > 1e-9 ? "✓" : "×"} {symbols[i]}
                の限界利益条件（現在点）
              </span>
            ))}
            <span className="warning">△ 前方不変性：任意設定では未検証</span>
            <span className="warning">
              △ 領域全体の限界条件：現在点の判定とは別
            </span>
          </div>
          <p className="caption">
            ASCENT
            VALIDは、現在の滑らかな勾配流に対する非減少の条件です。収束や大域最大への到達を保証する表示ではありません。
          </p>
        </section>
      )}

      {(step === 8 || mode === "proof") && (
        <section className="panel bridge-panel">
          <div className="eyebrow">THEOREM 11 → THEOREM 12</div>
          <h3>象徴文化能力から、適応度の利益へ。</h3>
          <div className="bridge-flow">
            <div>
              <span>THEOREM 11</span>
              <h4>象徴的臨場感・安定化</h4>
              <MathText math={"P_\\sigma=P+\\lambda\\operatorname{Sym}"} />
              <br />
              <MathText math={"\\widetilde V_\\sigma=V-\\kappa P_\\sigma Q"} />
            </div>
            <span className="bridge-arrow">→</span>
            <div>
              <span className="purple">BENEFIT &gt; COST</span>
              <h4>σを少し増やす</h4>
              <p>
                高抽象世界を共有・記憶・伝達する
                <br />
                利益と、維持するコストを比較
              </p>
            </div>
            <span className="bridge-arrow">→</span>
            <div>
              <span>THEOREM 12</span>
              <h4>Symの適応利益</h4>
              {token(
                "symbolic",
                "+\\omega\\operatorname{Sym}(\\sigma,\\rho,\\alpha)",
              )}
              <p>条件を満たすと ∂F/∂σ &gt; 0</p>
            </div>
          </div>
          <p className="caption">
            定理11のポテンシャル低下はκ・λ・Q・Symσが正などの仮定のもとで成立します。文化の存在だけから、能力の進化が必ず導かれるわけではありません。
          </p>
        </section>
      )}

      <section id="about" className="panel documentation">
        <details>
          <summary>この実験について・出典</summary>
          <p>DEMO PARAMETERIZATION · 具体関数と近似指標</p>
          <p>
            苫米地英人『
            <a
              href="https://tomabechi.jp/TomabechiEvolution5theoremsEN.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              Tomabechi Theory of Evolution（5-Theorem Edition）
            </a>
            』§4・§5・Appendix A.6を参照しています。
          </p>
          <p>
            この具体関数形は定理そのものではなく、定理12の構造を視覚化するための一例です。各zを固定した評価期間T=1で、積分内の値が時間に依存しないと置きます。
          </p>
          <div className="demo-formulas">
            <MathText
              math={"h(\\alpha)=(1-e^{-3\\alpha})^2,\\quad s(x)=1-e^{-3x}"}
            />
            <MathText
              math={
                "\\mathrm{Share}=G=h(\\alpha),\\quad\\mathrm{Pres}=h(\\alpha)s(\\rho)"
              }
            />
            <MathText
              math={"\\mathrm{Sym}=h(\\alpha)s(\\rho)s(\\sigma),\\quad V=1"}
            />
            <MathText
              math={"C=c_\\alpha\\alpha^2+c_\\rho\\rho^2+c_\\sigma\\sigma^2"}
            />
          </div>
          <p>
            ShareとGは異なる概念です。ここでは独立した重みを持たせ、関数形だけを共通化しています。β・ν・μ・ωはこのデモでは定数です。
          </p>
          <p>
            DEMO
            APPROXIMATION：4つの利益項を省略し、−V−Cを残します。ΔFは省略した利益の和です。
          </p>
          <p>
            近似品質 = 100 × (1 − |ΔF| / (|−V| + 利益の和 +
            |−C|))。教育用UI指標であり、統計的な予測精度や定理上の確率ではありません。
          </p>
          <p>
            FAST SCALE：個体の認知力学。SLOW
            SCALE：進化座標の変化。本デモは速い力学を直接解かず、固定zで評価したFを用いる断熱近似の考え方を採用します。
          </p>
        </details>
      </section>
      {(step === 9 || mode === "proof") && (
        <section className="panel completion">
          <div className="eyebrow">YOU FOUND WHERE AN APPROXIMATION WORKS.</div>
          <h2>近似が働く範囲を、見つける。</h2>
          <p>
            低αで小さかった寄与が、α・ρ・σや重みによって大きくなります。
            <br />
            どの利益とコストを残すか。その条件が、近似の有用性を決めます。
          </p>
        </section>
      )}
      <section className="panel comprehension-panel">
        <Quiz />
      </section>
      <SeriesFooter lab="evolution" />
    </main>
  );
}
