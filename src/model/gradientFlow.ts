import { COUPLING_MAX, COUPLING_MIN } from "../constants";
import { clamp } from "../utils/format";
import { fitnessModel, gradient } from "./evolutionModel";
import { insideDomain, type Params, type Vec3 } from "./types";

type Mat3 = [Vec3, Vec3, Vec3];

/** M = D^(1/2) R D^(1/2), R has diagonal 1 and off-diagonal c.
 * Its eigenvalues are 1-c (twice), 1+2c. Positive m and -1/2<c<1 give SPD.
 * The finite slider range is clipped to [-.45,.9]. Experiment returns -M.
 */
export function mobilityMatrix(p: Params): Mat3 {
  const c = clamp(p.coupling, COUPLING_MIN, COUPLING_MAX);
  const sign = p.experiment ? -1 : 1;
  const [m0, m1, m2] = p.mobility;
  const m01 = sign * (c * Math.sqrt(Math.max(0, m0 * m1)));
  const m02 = sign * (c * Math.sqrt(Math.max(0, m0 * m2)));
  const m12 = sign * (c * Math.sqrt(Math.max(0, m1 * m2)));
  return [
    [sign * m0, m01, m02],
    [m01, sign * m1, m12],
    [m02, m12, sign * m2],
  ];
}

const multiplyMat3Vec3 = (m: Mat3, v: Vec3): Vec3 => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

export function flow(z: Vec3, p: Params) {
  const g = gradient(z, p);
  const mobility = mobilityMatrix(p);
  const velocity = multiplyMat3Vec3(mobility, g);
  const fitnessRate =
    g[0] * velocity[0] + g[1] * velocity[1] + g[2] * velocity[2];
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

const addScaled = (a: Vec3, b: Vec3, scale: number): Vec3 => [
  a[0] + scale * b[0],
  a[1] + scale * b[1],
  a[2] + scale * b[2],
];

function rk4(z: Vec3, p: Params, dt: number, mobility: Mat3): Vec3 {
  const velocityAt = (point: Vec3): Vec3 =>
    multiplyMat3Vec3(mobility, gradient(point, p));
  const k1 = velocityAt(z);
  const k2 = velocityAt(addScaled(z, k1, dt / 2));
  const k3 = velocityAt(addScaled(z, k2, dt / 2));
  const k4 = velocityAt(addScaled(z, k3, dt));
  return [
    z[0] + (dt * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])) / 6,
    z[1] + (dt * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])) / 6,
    z[2] + (dt * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2])) / 6,
  ];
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
  const mobility = mobilityMatrix(p);
  const positiveDefinite =
    !p.experiment &&
    p.mobility.every((m) => Number.isFinite(m) && m > 0) &&
    Number.isFinite(p.coupling);
  let state: Vec3 = [...z];
  let elapsed = 0;
  while (elapsed < dt - 1e-12) {
    const velocity = multiplyMat3Vec3(mobility, gradient(state, p));
    if (
      state.some(
        (x, i) => (x <= 0 && velocity[i] < 0) || (x >= 1 && velocity[i] > 0),
      )
    ) {
      return { state, elapsed, boundary: true };
    }
    const speed = Math.max(
      Math.abs(velocity[0]),
      Math.abs(velocity[1]),
      Math.abs(velocity[2]),
    );
    let step = Math.min(0.02, 0.01 / Math.max(1, speed), dt - elapsed);
    let candidate = rk4(state, p, step, mobility);
    const oldFitness = fitnessModel(state, p).total;
    // Reducing RK4's step prevents artificial F loss at large weights or costs.
    while (
      positiveDefinite &&
      fitnessModel(candidate, p).total < oldFitness - 1e-12 &&
      step > 1e-12
    ) {
      step /= 2;
      candidate = rk4(state, p, step, mobility);
    }
    if (!candidate.every(Number.isFinite))
      throw new RangeError("Non-finite trajectory; check parameters.");
    if (!insideDomain(candidate)) {
      let lower = 0;
      let upper = step;
      let bestState: Vec3 = state;
      for (let i = 0; i < 48; i++) {
        const middle = (lower + upper) / 2;
        const probe = rk4(state, p, middle, mobility);
        if (insideDomain(probe)) {
          lower = middle;
          bestState = probe;
        } else {
          upper = middle;
        }
      }
      const edge: Vec3 = [
        clamp(bestState[0]),
        clamp(bestState[1]),
        clamp(bestState[2]),
      ];
      return { state: edge, elapsed: elapsed + lower, boundary: true };
    }
    state = candidate;
    elapsed += step;
  }
  return { state, elapsed, boundary: false };
}
