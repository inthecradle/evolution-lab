import type { ReactNode } from "react";
import { AXES, updateVec3 } from "../../constants";
import type { Vec3 } from "../../model";
import type { Selection } from "../../selection";
import { Slider } from "../Slider";

type TraitControlsPanelProps = {
  state: Vec3;
  selected: Selection;
  onSelect: (id: Selection) => void;
  onChangeState: (next: Vec3) => void;
  playbackControls?: ReactNode;
};

export function TraitControlsPanel({
  state,
  selected,
  onSelect,
  onChangeState,
  playbackControls,
}: TraitControlsPanelProps) {
  return (
    <section className="panel trait-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">TRAIT CONTROLS</span>
          <h3>3つの座標を動かす</h3>
        </div>
        <span className="badge">INDEPENDENT</span>
      </div>
      {AXES.map((axis, index) => (
        <div
          className="trait-control"
          data-selected={selected === axis.id || selected === "state"}
          key={axis.id}
        >
          <button
            className="trait-symbol"
            aria-label={`${axis.symbol}の説明`}
            onClick={() => onSelect(axis.id)}
          >
            {axis.symbol}
          </button>
          <Slider
            label={`${axis.symbol} ${axis.name}`}
            value={state[index]}
            onChange={(n) => {
              onSelect(axis.id);
              onChangeState(updateVec3(state, index, n));
            }}
          />
        </div>
      ))}
      <div className="trait-scale">
        <span>LOW 0.00</span>
        <span>HIGH 1.00</span>
      </div>
      {playbackControls}
    </section>
  );
}
