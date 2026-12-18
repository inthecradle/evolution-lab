import {
  abstractionDerivative,
  abstractionFactor,
  saturation,
  saturationDerivative,
} from "./fitnessTerms";
import type { Params, Vec3 } from "./types";

export type FitnessTerms = {
  base: number;
  share: number;
  group: number;
  presence: number;
  symbolic: number;
  cost: number;
  total: number;
};

/** Frozen-z integrand integrated over T=1. This time is not evolutionary time. */
export function fitnessModel(
  [alpha, rho, sigma]: Vec3,
  p: Params,
): FitnessTerms {
  const h = abstractionFactor(alpha);
  const r = saturation(rho);
  const s = saturation(sigma);
  const base = -1;
  const share = p.weights[0] * h;
  const group = p.weights[1] * h;
  const presence = p.weights[2] * h * r;
  const symbolic = p.weights[3] * h * r * s;
  const cost = -(
    p.costs[0] * alpha ** 2 +
    p.costs[1] * rho ** 2 +
    p.costs[2] * sigma ** 2
  );
  return {
    base,
    share,
    group,
    presence,
    symbolic,
    cost,
    total: base + share + group + presence + symbolic + cost,
  };
}

export function gradient([alpha, rho, sigma]: Vec3, p: Params): Vec3 {
  const h = abstractionFactor(alpha);
  const dh = abstractionDerivative(alpha);
  const r = saturation(rho);
  const s = saturation(sigma);
  const [beta, nu, mu, omega] = p.weights;
  return [
    dh * (beta + nu + mu * r + omega * r * s) - 2 * p.costs[0] * alpha,
    h * saturationDerivative(rho) * (mu + omega * s) - 2 * p.costs[1] * rho,
    omega * h * r * saturationDerivative(sigma) - 2 * p.costs[2] * sigma,
  ];
}

/** Sufficient-condition terms in the specification; not the entire gradient.
 * Omitted cross-coordinate derivatives are nonnegative for nonnegative weights.
 * A failed sufficient condition does not imply that the full gradient is negative.
 */
export function marginals(z: Vec3, p: Params) {
  const [alpha, rho, sigma] = z;
  const h = abstractionFactor(alpha);
  const benefits: Vec3 = [
    (p.weights[0] + p.weights[1]) * abstractionDerivative(alpha),
    p.weights[2] * h * saturationDerivative(rho),
    p.weights[3] * h * saturation(rho) * saturationDerivative(sigma),
  ];
  return benefits.map((benefit, i) => {
    const cost = 2 * p.costs[i] * z[i];
    return { benefit, cost, net: benefit - cost };
  });
}
