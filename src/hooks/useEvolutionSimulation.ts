import { useCallback, useEffect, useRef, useState } from "react";
import { HISTORY_LIMIT, STATIONARY_GRADIENT_THRESHOLD } from "../constants";
import {
  advance,
  defaultParams,
  fitnessModel,
  flow,
  type Params,
  type Sample,
  type Vec3,
} from "../model";

const createSample = (state: Vec3, params: Params, time = 0): Sample => ({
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
    createSample(initialState, defaultParams),
  ]);
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const historyRef = useRef(history);
  const originRef = useRef<Vec3>([...initialState]);
  const [running, setRunning] = useState(false);
  const [boundary, setBoundary] = useState(false);
  const current = history[history.length - 1];

  const restart = useCallback((state: Vec3, nextParams?: Params) => {
    const resolvedParams = nextParams ?? paramsRef.current;
    setRunning(false);
    setBoundary(false);
    const next = [createSample(state, resolvedParams)];
    originRef.current = [...state];
    historyRef.current = next;
    setHistory(next);
  }, []);

  const configure = useCallback(
    (state: Vec3, nextParams: Params) => {
      paramsRef.current = nextParams;
      setParams(nextParams);
      restart(state, nextParams);
    },
    [restart],
  );

  const changeParams = useCallback(
    (nextParams: Params) => {
      const latest = historyRef.current[historyRef.current.length - 1];
      configure(latest.state, nextParams);
    },
    [configure],
  );

  const reset = useCallback(() => {
    configure(initialState, structuredClone(defaultParams));
  }, [configure, initialState]);

  const resetTrajectory = useCallback(() => {
    restart(originRef.current);
  }, [restart]);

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
        let next: ReturnType<typeof advance>;
        try {
          next = advance(
            latest.state,
            params,
            Math.min(accumulated, 0.05) * 0.5,
          );
        } catch (error) {
          if (error instanceof RangeError) {
            setRunning(false);
            return;
          }
          throw error;
        }
        accumulated = 0;
        if (next.elapsed > 0) {
          const updated = [
            ...previous,
            createSample(next.state, params, latest.time + next.elapsed),
          ].slice(-HISTORY_LIMIT);
          historyRef.current = updated;
          setHistory(updated);
        }
        if (next.boundary) {
          setBoundary(true);
          setRunning(false);
          return;
        }
        if (
          Math.hypot(...flow(next.state, params).gradient) <
          STATIONARY_GRADIENT_THRESHOLD
        ) {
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
