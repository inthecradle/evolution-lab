import type { Selection } from "../../selection";
import { MathText, MathToken } from "../MathToken";

type FormulaPanelProps = {
  mathVisible: boolean;
  selected: Selection;
  onSelect: (id: Selection) => void;
};

export function FormulaPanel({
  mathVisible,
  selected,
  onSelect,
}: FormulaPanelProps) {
  const token = (id: Selection, math: string, label?: string) => (
    <MathToken
      id={id}
      math={math}
      selected={selected}
      onSelect={onSelect}
      label={label}
    />
  );

  return (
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
  );
}
