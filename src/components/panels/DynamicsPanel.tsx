import type { flow, Sample } from "../../model";
import type { Selection } from "../../selection";
import { formatFixed3, formatSigned3 } from "../../utils/format";
import { MathToken } from "../MathToken";
import { FitnessTimeGraph } from "../visualizations/FitnessTimeGraph";

type DynamicsPanelProps = {
  dynamics: ReturnType<typeof flow>;
  gradientNorm: number;
  history: Sample[];
  selected: Selection;
  onSelect: (id: Selection) => void;
};

export function DynamicsPanel({
  dynamics,
  gradientNorm,
  history,
  selected,
  onSelect,
}: DynamicsPanelProps) {
  const token = (id: Selection, math: string) => (
    <MathToken id={id} math={math} selected={selected} onSelect={onSelect} />
  );

  return (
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
          <button onClick={() => onSelect("gradient")}>
            <span>∇F</span>
            <code>({dynamics.gradient.map(formatFixed3).join(", ")})</code>
          </button>
          <button onClick={() => onSelect("zdot")}>
            <span>ż</span>
            <code>({dynamics.velocity.map(formatFixed3).join(", ")})</code>
          </button>
          <button onClick={() => onSelect("metric")}>
            <span>M</span>
            <span className="matrix">
              {dynamics.mobility.map((row, i) => (
                <code key={i}>{row.map((n) => n.toFixed(2)).join("　")}</code>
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
            {formatSigned3(dynamics.fitnessRate)}
          </strong>
          <span>
            {dynamics.positiveDefinite ? "∇FᵀM∇F ≥ 0" : "正定値の仮定なし"}
          </span>
        </div>
        <p className="caption">
          ‖∇F‖ = {formatFixed3(gradientNorm)}。M=Iなら、勾配と速度は一致します。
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
          onSelect={onSelect}
          showHeader={false}
        />
        <p className="caption">
          横軸は進化時間。曲線はF、接線の傾きはdF/dtです。直近1,800点を表示します。
        </p>
      </section>
    </div>
  );
}
