import { useEffect, useMemo, useState } from "react";
import { PlaybackControls } from "./components/PlaybackControls";
import { ProofPanel } from "./components/ProofPanel";
import { Quiz } from "./components/Quiz";
import { SeriesFooter, SeriesHeader } from "./components/SeriesChrome";
import { BridgePanel } from "./components/panels/BridgePanel";
import { ConditionMonitorPanel } from "./components/panels/ConditionMonitorPanel";
import { ContributionPanel } from "./components/panels/ContributionPanel";
import { DocumentationPanel } from "./components/panels/DocumentationPanel";
import { DynamicsPanel } from "./components/panels/DynamicsPanel";
import { FormulaPanel } from "./components/panels/FormulaPanel";
import { MarginalPanel } from "./components/panels/MarginalPanel";
import { ParameterPanel } from "./components/panels/ParameterPanel";
import { TraitControlsPanel } from "./components/panels/TraitControlsPanel";
import {
  FitnessCurveComparison,
  FitnessLandscape,
} from "./components/Visualizations";
import {
  INITIAL_STATE,
  LOW_ALPHA_WARNING_THRESHOLD,
  MARGINAL_BENEFIT_THRESHOLD,
  MODE_OPTIONS,
  PRESET_MAP,
  type PresetId,
  PROOF_STEP_INTERVAL_MS,
  QUALITY_WARNING_THRESHOLD,
  STATIONARY_GRADIENT_THRESHOLD,
} from "./constants";
import { useCompactLayout } from "./hooks/useCompactLayout";
import { useEvolutionSimulation } from "./hooks/useEvolutionSimulation";
import { explanations, proofs, steps } from "./learning";
import {
  approximationProjection,
  APPROXIMATION_QUALITY_THRESHOLD,
  defaultParams,
  fitnessModel,
  flow,
  marginals,
} from "./model";
import type { Mode, Selection } from "./selection";
import { formatSigned3 } from "./utils/format";

export default function App() {
  const {
    params,
    history,
    current,
    running,
    boundary,
    setRunning,
    changeState,
    changeParams,
    configure,
    reset,
    resetTrajectory,
  } = useEvolutionSimulation(INITIAL_STATE);

  const [mode, setMode] = useState<Mode>("intuition");
  const [mobilityOpen, setMobilityOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<Selection>("fitness");
  const [advanced, setAdvanced] = useState(false);
  const [proofIndex, setProofIndex] = useState(0);
  const [proofPlaying, setProofPlaying] = useState(false);
  const [showSymbolNote, setShowSymbolNote] = useState(true);
  const compactLayout = useCompactLayout();

  const state = current.state;
  const { terms, projection, dynamics, marginal, norm, localMarginal } =
    useMemo(() => {
      const nextTerms = fitnessModel(state, params);
      const nextProjection = approximationProjection(state, params);
      const nextDynamics = flow(state, params);
      const nextMarginal = marginals(state, params);
      return {
        terms: nextTerms,
        projection: nextProjection,
        dynamics: nextDynamics,
        marginal: nextMarginal,
        norm: Math.hypot(...nextDynamics.gradient),
        localMarginal: nextMarginal.every(
          (item) => item.net > MARGINAL_BENEFIT_THRESHOLD,
        ),
      };
    }, [state, params]);

  const mathVisible = mode !== "intuition";
  const activeStep = steps[step];

  function changeMode(nextMode: Mode, nextSelection?: Selection) {
    setMode(nextMode);
    setMobilityOpen(nextMode !== "intuition");
    if (nextMode !== "proof") {
      setProofPlaying(false);
    }
    if (nextSelection !== undefined) {
      setSelected(nextSelection);
    } else if (nextMode === "proof") {
      setSelected(proofs[proofIndex].select);
    }
  }

  function resetAll() {
    reset();
    setSelected("fitness");
  }

  function navigate(index: number) {
    const target = steps[index];
    setStep(index);
    changeMode(
      target.mode,
      target.mode === "proof" ? proofs[proofIndex].select : target.select,
    );
  }

  function applyPreset(id: PresetId) {
    const config = PRESET_MAP[id];
    const nextParams = structuredClone(defaultParams);
    if (config.weights) nextParams.weights = [...config.weights];
    if (config.costs) nextParams.costs = [...config.costs];
    if (config.experiment) nextParams.experiment = true;
    if (config.mode) changeMode(config.mode);
    configure([...config.state], nextParams);
  }

  useEffect(() => {
    if (!proofPlaying) return;
    const timer = window.setTimeout(() => {
      if (proofIndex >= proofs.length - 1) {
        setProofPlaying(false);
        setRunning(false);
      } else {
        const nextIndex = proofIndex + 1;
        setProofIndex(nextIndex);
        setSelected(proofs[nextIndex].select);
      }
    }, PROOF_STEP_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [proofPlaying, proofIndex, setRunning]);

  const playbackControls = (
    <PlaybackControls
      running={running}
      boundary={boundary}
      time={current.time}
      gradientNorm={norm}
      onToggleRun={() => setRunning(!running)}
      onResetTrajectory={resetTrajectory}
    />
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
        {steps.map((item, index) => (
          <button
            key={item.title}
            aria-current={step === index ? "step" : undefined}
            onClick={() => navigate(index)}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            {item.title}
          </button>
        ))}
      </nav>

      <div className="workspace-header" id="experiment">
        <div>
          <span className="eyebrow">
            EXPERIMENT {String(step + 1).padStart(2, "0")}
          </span>
          <h2>{activeStep.title}</h2>
        </div>
        <div className="segmented" role="group" aria-label="表示モード">
          {MODE_OPTIONS.map(({ id, label }) => (
            <button
              key={id}
              aria-pressed={mode === id}
              onClick={() => changeMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="step-intro">{activeStep.description}</p>

      <FormulaPanel
        mathVisible={mathVisible}
        selected={selected}
        onSelect={setSelected}
      />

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
            onSelect={setSelected}
            onChange={changeState}
            history={history}
            advanced={advanced}
            showHeader={false}
            dynamics={dynamics}
          />
          {compactLayout && playbackControls}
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
            onSelect={setSelected}
            onChange={changeState}
            showHeader={false}
            projection={projection}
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
              <strong data-testid="gap">
                {formatSigned3(projection.demoGap)}
              </strong>
              <span className="muted">F full − F low-approx</span>
            </div>
          </div>
          <p
            className={`approximation-status ${projection.quality < QUALITY_WARNING_THRESHOLD ? "warning" : "muted"}`}
            data-testid="approximation-status"
          >
            {projection.quality >= APPROXIMATION_QUALITY_THRESHOLD
              ? "DEMO CRITERION MET · 省略項の割合が10%以下"
              : state[0] < LOW_ALPHA_WARNING_THRESHOLD &&
                  projection.quality < QUALITY_WARNING_THRESHOLD
                ? "APPROXIMATION FAILED IN THIS DEMO"
                : "THE APPROXIMATION IS LOSING INFORMATION"}
          </p>
        </section>
      </div>

      <div className="experiment-grid">
        <ContributionPanel
          terms={terms}
          selected={selected}
          onSelect={setSelected}
        />
        <TraitControlsPanel
          state={state}
          selected={selected}
          onSelect={setSelected}
          onChangeState={changeState}
          playbackControls={!compactLayout ? playbackControls : undefined}
        />
      </div>

      <aside className="explanation-panel" aria-live="polite">
        <span className="explanation-icon">↔</span>
        <div>
          <h3>{explanations[selected].name}</h3>
          <p>{explanations[selected].text}</p>
        </div>
      </aside>

      <ParameterPanel
        params={params}
        selected={selected}
        mobilityOpen={mobilityOpen}
        onMobilityToggle={setMobilityOpen}
        onSelect={setSelected}
        onChangeParams={changeParams}
        onApplyPreset={applyPreset}
        onResetAll={resetAll}
      />

      <MarginalPanel
        marginal={marginal}
        gradient={dynamics.gradient}
        localMarginal={localMarginal}
        mathVisible={mathVisible}
      />

      {mathVisible && (
        <DynamicsPanel
          dynamics={dynamics}
          gradientNorm={norm}
          history={history}
          selected={selected}
          onSelect={setSelected}
        />
      )}

      {mode === "proof" && (
        <ProofPanel
          proofIndex={proofIndex}
          proofPlaying={proofPlaying}
          positiveDefinite={dynamics.positiveDefinite}
          localMarginal={localMarginal}
          onSelectStep={(index) => {
            setProofIndex(index);
            setProofPlaying(false);
            setSelected(proofs[index].select);
          }}
          onTogglePlayback={() => {
            const willPlay = !proofPlaying;
            if (willPlay && proofIndex === proofs.length - 1) {
              setProofIndex(0);
              setSelected(proofs[0].select);
            }
            setProofPlaying(willPlay);
            setRunning(
              willPlay && !boundary && norm >= STATIONARY_GRADIENT_THRESHOLD,
            );
          }}
        />
      )}

      {mathVisible && (
        <ConditionMonitorPanel
          state={state}
          positiveDefinite={dynamics.positiveDefinite}
          boundary={boundary}
          marginal={marginal}
        />
      )}

      {(step === 8 || mode === "proof") && (
        <BridgePanel selected={selected} onSelect={setSelected} />
      )}

      <DocumentationPanel />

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
