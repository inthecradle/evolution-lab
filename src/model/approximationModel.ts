import { fitnessModel } from "./evolutionModel";
import type { Params, Vec3 } from "./types";

// A display convention, not a threshold supplied by Theorem 12.
export const APPROXIMATION_QUALITY_THRESHOLD = 90;

/** Educational projection only; not an independently defined theorem formula. */
export function approximationProjection(z: Vec3, p: Params) {
  const f = fitnessModel(z, p);
  const lowAbstractionApprox = f.base + f.cost;
  const demoGap = f.total - lowAbstractionApprox;
  // L1 contribution scale avoids division by F near a zero crossing.
  const scale =
    Math.abs(f.base) +
    Math.abs(f.cost) +
    Math.abs(f.share) +
    Math.abs(f.group) +
    Math.abs(f.presence) +
    Math.abs(f.symbolic);
  const quality =
    100 *
    Math.max(
      0,
      Math.min(1, 1 - Math.abs(demoGap) / Math.max(scale, Number.EPSILON)),
    );
  return { fullFitness: f.total, lowAbstractionApprox, demoGap, quality };
}

/** End of the connected interval from alpha=0 meeting the UI quality criterion.
 * Scan for the first loss, then refine it; do not label a later recovery as part
 * of the same low-alpha interval. rho, sigma and all model parameters stay fixed.
 */
export function approximationRegionEnd(rho: number, sigma: number, p: Params) {
  const qualifies = (alpha: number) =>
    approximationProjection([alpha, rho, sigma], p).quality >=
    APPROXIMATION_QUALITY_THRESHOLD;
  const divisions = 400;
  for (let i = 1; i <= divisions; i++) {
    if (qualifies(i / divisions)) continue;
    let lower = (i - 1) / divisions;
    let upper = i / divisions;
    for (let iteration = 0; iteration < 40; iteration++) {
      const middle = (lower + upper) / 2;
      if (qualifies(middle)) lower = middle;
      else upper = middle;
    }
    return lower;
  }
  return 1;
}
