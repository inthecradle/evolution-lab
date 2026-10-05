import { useEffect, useRef, useState } from "react";
import {
  advance,
  defaultParams,
  fitnessModel,
  flow,
  type Params,
  type Sample,
  type Vec3,
} from "../model";

const sample = (state: Vec3, params: Params, time = 0): Sample => ({
  state: [...state],
  time,
  fitness: fitnessModel(state, params).total,
  rate: flow(state, params).fitnessRate,
});

/** Owns the trajectory and keeps manual edits and playback on the same state. */
export function useEvolutionSimulation(initialState: Vec3) {
  const [params, setParams] = useState<Params>(() =>
    structuredClone(defaultParams),
  );
  const [history, setHistory] = useState<Sample[]>(() => [
    sample(initialState, defaultParams),
  ]);
  const historyRef = useRef(history);
  const originRef = useRef<Vec3>([...initialState]);
  const [running, setRunning] = useState(false);
  const [boundary, setBoundary] = useState(false);
  const current = history[history.length - 1];

  function restart(state: Vec3, nextParams: Params = params) {
    setRunning(false);
    setBoundary(false);
    const next = [sample(state, nextParams)];
    originRef.current = [...state];
    historyRef.current = next;
    setHistory(next);
  }

  function configure(state: Vec3, nextParams: Params) {
    setParams(nextParams);
    restart(state, nextParams);
  }

  function changeParams(nextParams: Params) {
    configure(current.state, nextParams);
  }

  function reset() {
    configure(initialState, structuredClone(defaultParams));
  }

  function resetTrajectory() {
    restart(originRef.current);
  }

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = 0;
    let accumulated = 0;
    const tick = (stamp: number) => {
      if (!last) last = stamp;
      accumulated += Math.min((stamp - last) / 1000, 0.1);
      last = stamp;
      if (accumulated >= 1 / 30) {
        const previous = historyRef.current;
        const latest = previous[previous.length - 1];
        // Half-speed playback; model time and dF/dt retain their original units.
        const next = advance(
          latest.state,
          params,
          Math.min(accumulated, 0.05) * 0.5,
        );
        accumulated = 0;
        if (next.elapsed > 0) {
          const updated = [
            ...previous,
            sample(next.state, params, latest.time + next.elapsed),
          ].slice(-1800);
          historyRef.current = updated;
          setHistory(updated);
        }
        if (next.boundary) {
          setBoundary(true);
          setRunning(false);
          return;
        }
        if (Math.hypot(...flow(next.state, params).gradient) < 1e-5) {
          setRunning(false);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, params]);

  return {
    params,
    history,
    current,
    running,
    boundary,
    setRunning,
    changeState: restart,
    changeParams,
    configure,
    reset,
    resetTrajectory,
  };
}
