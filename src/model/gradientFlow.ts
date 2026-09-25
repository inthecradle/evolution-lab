import { fitnessModel, gradient } from "./evolutionModel";
import { insideDomain, type Params, type Vec3 } from "./types";

/** M = D^(1/2) R D^(1/2), R has diagonal 1 and off-diagonal c.
 * Its eigenvalues are 1-c (twice), 1+2c. Positive m and -1/2<c<1 give SPD.
 * The finite slider range is clipped to [-.45,.9]. Experiment returns -M.
 */
export function mobilityMatrix(p: Params): number[][] {
  const c = Math.max(-0.45, Math.min(0.9, p.coupling));
  const sign = p.experiment ? -1 : 1;
  return p.mobility.map((mi, i) =>
    p.mobility.map(
      (mj, j) => sign * (i === j ? mi : c * Math.sqrt(Math.max(0, mi * mj))),
    ),
  );
}

export function flow(z: Vec3, p: Params) {
  const g = gradient(z, p);
  const mobility = mobilityMatrix(p);
  const velocity = mobility.map((row) =>
    row.reduce((sum, m, j) => sum + m * g[j], 0),
  ) as Vec3;
  const fitnessRate = g.reduce((sum, gi, i) => sum + gi * velocity[i], 0);
  return {
    gradient: g,
    velocity,
    fitnessRate,
    mobility,
    positiveDefinite:
      !p.experiment &&
      p.mobility.every((m) => Number.isFinite(m) && m > 0) &&
      Number.isFinite(p.coupling),
  };
}

const add = (a: Vec3, b: Vec3, scale: number): Vec3 =>
  a.map((x, i) => x + scale * b[i]) as Vec3;

function rk4(z: Vec3, p: Params, dt: number): Vec3 {
  const k1 = flow(z, p).velocity;
  const k2 = flow(add(z, k1, dt / 2), p).velocity;
  const k3 = flow(add(z, k2, dt / 2), p).velocity;
  const k4 = flow(add(z, k3, dt), p).velocity;
  return z.map(
    (x, i) => x + (dt * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6,
  ) as Vec3;
}

/** RK4 with small substeps and a monotonicity guard in ordinary SPD mode.
 * Stop at the first domain exit. A boundary stop is NOT a stationary point.
 * elapsed is actual integrated evolutionary time; it may be less than dt.
 */
export function advance(
  z: Vec3,
  p: Params,
  dt: number,
): { state: Vec3; elapsed: number; boundary: boolean } {
  if (!insideDomain(z))
    throw new RangeError("Initial state must lie in D=[0,1]^3.");
  if (!Number.isFinite(dt) || dt < 0)
    throw new RangeError("dt must be finite and nonnegative.");
  let state: Vec3 = [...z];
  let elapsed = 0;
  while (elapsed < dt - 1e-12) {
    const currentFlow = flow(state, p);
    if (
      state.some(
        (x, i) =>
          (x <= 0 && currentFlow.velocity[i] < 0) ||
          (x >= 1 && currentFlow.velocity[i] > 0),
      )
    ) {
      return { state, elapsed, boundary: true };
    }
    const speed = Math.max(...currentFlow.velocity.map(Math.abs));
    let step = Math.min(0.02, 0.01 / Math.max(1, speed), dt - elapsed);
    let candidate = rk4(state, p, step);
    const oldFitness = fitnessModel(state, p).total;
    // Reducing RK4's step prevents artificial F loss at large weights or costs.
    while (
      currentFlow.positiveDefinite &&
      fitnessModel(candidate, p).total < oldFitness - 1e-12 &&
      step > 1e-12
    ) {
      step /= 2;
      candidate = rk4(state, p, step);
    }
    if (!candidate.every(Number.isFinite))
      throw new RangeError("Non-finite trajectory; check parameters.");
    if (!insideDomain(candidate)) {
      let lower = 0;
      let upper = step;
      for (let i = 0; i < 48; i++) {
        const middle = (lower + upper) / 2;
        if (insideDomain(rk4(state, p, middle))) lower = middle;
        else upper = middle;
      }
      const edge = rk4(state, p, lower).map((x) =>
        Math.max(0, Math.min(1, x)),
      ) as Vec3;
      return { state: edge, elapsed: elapsed + lower, boundary: true };
    }
    state = candidate;
    elapsed += step;
  }
  return { state, elapsed, boundary: false };
}
