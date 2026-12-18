import { AXES, MARGINAL_BENEFIT_THRESHOLD } from "../../constants";
import { insideDomain, type Vec3 } from "../../model";

type ConditionMonitorPanelProps = {
  state: Vec3;
  positiveDefinite: boolean;
  boundary: boolean;
  marginal: { net: number }[];
};

export function ConditionMonitorPanel({
  state,
  positiveDefinite,
  boundary,
  marginal,
}: ConditionMonitorPanelProps) {
  const inDomain = insideDomain(state);
  const ascentValid = positiveDefinite && !boundary;

  return (
    <section className="panel condition-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">CONDITION MONITOR</span>
          <h3>確認した条件と、追加で必要な仮定</h3>
        </div>
        <span className={`badge ${ascentValid ? "success" : "warning"}`}>
          {ascentValid ? "ASCENT VALID" : "CONDITION LOST"}
        </span>
      </div>
      <div className="conditions">
        <span className="success">✓ Fは滑らか</span>
        <span className={positiveDefinite ? "success" : "warning"}>
          {positiveDefinite ? "✓" : "×"} Mは正定値
        </span>
        <span className={inDomain ? "success" : "warning"}>
          {inDomain ? "✓ 現在点はD内" : "× 現在点はD外"}
        </span>
        <span className="success">✓ D=[0,1]³はコンパクト・FはD上で有界</span>
        {marginal.map((item, i) => {
          const met = item.net > MARGINAL_BENEFIT_THRESHOLD;
          return (
            <span key={AXES[i].id} className={met ? "success" : "warning"}>
              {met ? "✓" : "×"} {AXES[i].symbol}の限界利益条件（現在点）
            </span>
          );
        })}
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
  );
}
