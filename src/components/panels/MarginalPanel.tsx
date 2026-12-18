import { AXES, MARGINAL_BENEFIT_THRESHOLD } from "../../constants";
import type { Vec3 } from "../../model";
import { formatFixed3, formatSigned3 } from "../../utils/format";
import { MathText } from "../MathToken";

type MarginalEntry = {
  benefit: number;
  cost: number;
  net: number;
};

type MarginalPanelProps = {
  marginal: MarginalEntry[];
  gradient: Vec3;
  localMarginal: boolean;
  mathVisible: boolean;
};

export function MarginalPanel({
  marginal,
  gradient,
  localMarginal,
  mathVisible,
}: MarginalPanelProps) {
  return (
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
        {marginal.map((item, index) => {
          const axis = AXES[index];
          const scale = Math.max(item.benefit, item.cost, 0.001);
          const meters = [
            { name: "BENEFIT", value: item.benefit, isCost: false },
            { name: "COST", value: item.cost, isCost: true },
          ];
          const met = item.net > MARGINAL_BENEFIT_THRESHOLD;
          return (
            <div className="marginal-card" key={axis.id}>
              <h4>
                {axis.symbol} <span>{axis.name}</span>
              </h4>
              {mathVisible && (
                <div className="marginal-equation">
                  <MathText math={axis.marginalEquation} />
                </div>
              )}
              {meters.map((meter) => (
                <div
                  className={`meter-row ${meter.isCost ? "cost" : ""}`}
                  key={meter.name}
                >
                  <span>{meter.name}</span>
                  <div className="bar-track">
                    <i style={{ width: `${(meter.value / scale) * 100}%` }} />
                  </div>
                  <output>{formatFixed3(meter.value)}</output>
                </div>
              ))}
              <p
                className={met ? "success" : "warning"}
                data-testid={`marginal-${index}`}
              >
                {met
                  ? "✓ SUFFICIENT CONDITION MET"
                  : "NO GUARANTEED UPWARD SELECTION HERE"}
              </p>
              <div className="caption">
                完全な偏微分 ∂F/∂{axis.symbol} ={" "}
                {formatSigned3(gradient[index])}
              </div>
            </div>
          );
        })}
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
  );
}
