import { MathText } from "../MathToken";

export function DocumentationPanel() {
  return (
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
  );
}
