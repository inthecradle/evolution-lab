import {
  AXES,
  BENEFIT_WEIGHTS,
  COUPLING_MAX,
  COUPLING_MIN,
  PRESETS,
  type PresetId,
  updateVec3,
  updateWeights,
} from "../../constants";
import type { Params } from "../../model";
import type { Selection } from "../../selection";
import { Slider } from "../Slider";

type ParameterPanelProps = {
  params: Params;
  selected: Selection;
  mobilityOpen: boolean;
  onMobilityToggle: (open: boolean) => void;
  onSelect: (id: Selection) => void;
  onChangeParams: (next: Params) => void;
  onApplyPreset: (id: PresetId) => void;
  onResetAll: () => void;
};

export function ParameterPanel({
  params,
  selected,
  mobilityOpen,
  onMobilityToggle,
  onSelect,
  onChangeParams,
  onApplyPreset,
  onResetAll,
}: ParameterPanelProps) {
  return (
    <section className="panel parameter-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">CHANGE THE ASSUMPTIONS</span>
          <h3>条件を変えて、確かめる</h3>
        </div>
        <button className="text-button" onClick={onResetAll}>
          すべて初期値に戻す ↺
        </button>
      </div>
      <div className="presets" role="group" aria-label="実験プリセット">
        {PRESETS.map((item) => (
          <button key={item.id} onClick={() => onApplyPreset(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <details>
        <summary>利益の重み・コストを調整</summary>
        <div className="parameters-columns">
          <div>
            <h4>BENEFIT WEIGHTS</h4>
            {BENEFIT_WEIGHTS.map((weight, index) => (
              <Slider
                key={weight.termId}
                label={weight.label}
                value={params.weights[index]}
                max={16}
                step={0.05}
                onChange={(n) => {
                  onSelect(weight.termId);
                  onChangeParams({
                    ...params,
                    weights: updateWeights(params.weights, index, n),
                  });
                }}
              />
            ))}
          </div>
          <div>
            <h4>COST COEFFICIENTS</h4>
            {AXES.map((axis, index) => (
              <Slider
                key={axis.id}
                label={`c${axis.symbol} コスト係数`}
                value={params.costs[index]}
                min={0.05}
                max={12}
                step={0.05}
                onChange={(n) => {
                  onSelect("cost");
                  onChangeParams({
                    ...params,
                    costs: updateVec3(params.costs, index, n),
                  });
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
        open={mobilityOpen}
        onToggle={(event) => onMobilityToggle(event.currentTarget.open)}
        className="mobility-controls"
        data-selected={selected === "metric"}
      >
        <summary>M · 各方向への進みやすさ</summary>
        <div className="mobility-grid">
          {AXES.map((axis, index) => (
            <Slider
              key={axis.id}
              label={`m${axis.symbol}`}
              value={params.mobility[index]}
              min={0.05}
              max={2}
              step={0.05}
              onChange={(n) => {
                onSelect("metric");
                onChangeParams({
                  ...params,
                  mobility: updateVec3(params.mobility, index, n),
                });
              }}
            />
          ))}
          <button
            className="secondary"
            onClick={() =>
              onChangeParams({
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
            min={COUPLING_MIN}
            max={COUPLING_MAX}
            step={0.05}
            onChange={(n) => onChangeParams({ ...params, coupling: n })}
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
              onChangeParams({ ...params, experiment: event.target.checked })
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
  );
}
