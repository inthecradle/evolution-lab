import { proofs } from "../learning";
import { MathText } from "./MathToken";

type ProofPanelProps = {
  proofIndex: number;
  proofPlaying: boolean;
  positiveDefinite: boolean;
  localMarginal: boolean;
  onSelectStep: (index: number) => void;
  onTogglePlayback: () => void;
};

export function ProofPanel({
  proofIndex,
  proofPlaying,
  positiveDefinite,
  localMarginal,
  onSelectStep,
  onTogglePlayback,
}: ProofPanelProps) {
  const proof = proofs[proofIndex];
  return (
    <section className="panel proof-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">EVOLUTION PROOF ENGINE</span>
          <h3>条件を確かめながら、一行ずつ。</h3>
        </div>
        <button className="primary" onClick={onTogglePlayback}>
          {proofPlaying ? "Ⅱ 証明を停止" : "▶ PROOF"}
        </button>
      </div>
      <div className="proof-layout">
        <ol className="proof-list">
          {proofs.map((p, index) => (
            <li key={p.title}>
              <button
                aria-current={proofIndex === index ? "step" : undefined}
                onClick={() => onSelectStep(index)}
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
            STEP {String(proofIndex + 1).padStart(2, "0")} / {proofs.length}
          </div>
          <h3>{proof.title}</h3>
          <div className="proof-math">
            <MathText math={proof.math} />
          </div>
          <p>{proof.text}</p>
          {proofIndex >= 5 && !positiveDefinite && (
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
              onClick={() => onSelectStep(proofIndex - 1)}
            >
              ← 前へ
            </button>
            <button
              className="secondary"
              disabled={proofIndex === proofs.length - 1}
              onClick={() => onSelectStep(proofIndex + 1)}
            >
              次へ →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
