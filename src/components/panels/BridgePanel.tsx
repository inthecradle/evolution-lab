import type { Selection } from "../../selection";
import { MathText, MathToken } from "../MathToken";

type BridgePanelProps = {
  selected: Selection;
  onSelect: (id: Selection) => void;
};

export function BridgePanel({ selected, onSelect }: BridgePanelProps) {
  return (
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
          <MathToken
            id="symbolic"
            math={"+\\omega\\operatorname{Sym}(\\sigma,\\rho,\\alpha)"}
            selected={selected}
            onSelect={onSelect}
          />
          <p>条件を満たすと ∂F/∂σ &gt; 0</p>
        </div>
      </div>
      <p className="caption">
        定理11のポテンシャル低下はκ・λ・Q・Symσが正などの仮定のもとで成立します。文化の存在だけから、能力の進化が必ず導かれるわけではありません。
      </p>
    </section>
  );
}
