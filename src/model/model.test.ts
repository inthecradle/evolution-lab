import { describe, expect, it } from "vitest";
import {
  advance,
  approximationProjection,
  approximationRegionEnd,
  APPROXIMATION_QUALITY_THRESHOLD,
  defaultParams,
  fitnessModel,
  flow,
  gradient,
  insideDomain,
  marginals,
  mobilityMatrix,
  type Params,
  type Vec3,
} from "./index";

const params = (overrides: Partial<Params> = {}): Params => ({
  ...defaultParams,
  ...overrides,
});

describe("educational fitness and projection", () => {
  it("adds all named contributions, with negative base and cost", () => {
    const f = fitnessModel([0.4, 0.3, 0.6], defaultParams);
    expect(f.total).toBeCloseTo(
      f.base + f.share + f.group + f.presence + f.symbolic + f.cost,
      12,
    );
    expect(f.base).toBeLessThan(0);
    expect(f.cost).toBeLessThan(0);
  });

  it("matches the analytic gradient to central finite differences throughout D", () => {
    const p = params({ weights: [0.7, 2.3, 1.7, 3.2], costs: [2, 0.8, 1.1] });
    for (const z of [
      [0.03, 0.08, 0.1],
      [0.35, 0.57, 0.64],
      [0.98, 0.92, 0.97],
    ] as Vec3[]) {
      const g = gradient(z, p);
      for (let axis = 0; axis < 3; axis++) {
        const left: Vec3 = [...z];
        const right: Vec3 = [...z];
        left[axis] -= 1e-6;
        right[axis] += 1e-6;
        expect(g[axis]).toBeCloseTo(
          (fitnessModel(right, p).total - fitnessModel(left, p).total) / 2e-6,
          7,
        );
      }
    }
  });

  it("has a small low-alpha gap that increases continuously with alpha", () => {
    const gaps = [0, 0.05, 0.3, 0.6, 0.9].map((a) =>
      approximationProjection([a, 0.4, 0.4], defaultParams),
    );
    expect(gaps[0].demoGap).toBe(0);
    expect(gaps[1].quality).toBeGreaterThan(93);
    expect(gaps[3].demoGap).toBeGreaterThan(1);
    for (let i = 1; i < gaps.length; i++)
      expect(gaps[i].demoGap).toBeGreaterThan(gaps[i - 1].demoGap);
  });

  it("lets large neglected benefits destroy a low-alpha approximation", () => {
    const z: Vec3 = [0.05, 0.4, 0.4];
    const normal = approximationProjection(z, defaultParams);
    const strong = approximationProjection(
      z,
      params({ weights: [35, 25, 30, 35] }),
    );
    expect(strong.quality).toBeLessThan(45);
    expect(strong.quality).toBeLessThan(normal.quality);
    expect(strong.demoGap).toBeGreaterThan(normal.demoGap);
  });

  it("shades only the interval where the approximation meets its declared criterion", () => {
    const end = approximationRegionEnd(0.35, 0.35, defaultParams);
    expect(end).toBeGreaterThan(0.05);
    expect(end).toBeLessThan(0.1);
    expect(
      approximationProjection([end, 0.35, 0.35], defaultParams).quality,
    ).toBeCloseTo(APPROXIMATION_QUALITY_THRESHOLD, 8);
    for (let i = 0; i <= 100; i++) {
      expect(
        approximationProjection([(end * i) / 100, 0.35, 0.35], defaultParams)
          .quality,
      ).toBeGreaterThanOrEqual(APPROXIMATION_QUALITY_THRESHOLD - 1e-9);
    }
    expect(
      approximationProjection([end + 0.001, 0.35, 0.35], defaultParams).quality,
    ).toBeLessThan(APPROXIMATION_QUALITY_THRESHOLD);
    expect(
      approximationRegionEnd(0.35, 0.35, params({ weights: [16, 16, 16, 16] })),
    ).toBeLessThan(end);
    expect(
      approximationRegionEnd(0.35, 0.35, params({ weights: [0, 0, 0, 0] })),
    ).toBe(1);
  });

  it("keeps the quality denominator finite when F crosses zero", () => {
    for (let alpha = 0; alpha <= 1; alpha += 0.01) {
      const projection = approximationProjection(
        [alpha, 0.4, 0.4],
        defaultParams,
      );
      expect(projection.quality).toBeGreaterThanOrEqual(0);
      expect(projection.quality).toBeLessThanOrEqual(100);
      expect(projection.lowAbstractionApprox + projection.demoGap).toBeCloseTo(
        projection.fullFitness,
        12,
      );
    }
  });

  it("keeps sufficient marginals distinct from full cross-coordinate derivatives", () => {
    const z: Vec3 = [0.4, 0.35, 0.2];
    const m = marginals(z, defaultParams);
    const g = gradient(z, defaultParams);
    expect(g[0]).toBeGreaterThan(m[0].net);
    expect(g[1]).toBeGreaterThan(m[1].net);
    expect(g[2]).toBeCloseTo(m[2].net, 12);
    const highCost = marginals(z, params({ costs: [100, 100, 100] }));
    expect(highCost.every((item) => item.net < 0)).toBe(true);
  });
});

describe("gradient dynamics", () => {
  it("reduces velocity to gradient when M=I", () => {
    const p = params({ mobility: [1, 1, 1] });
    const f = flow([0.4, 0.3, 0.2], p);
    expect(f.velocity).toEqual(f.gradient);
    expect(f.fitnessRate).toBeCloseTo(
      f.gradient.reduce((sum, x) => sum + x * x, 0),
      12,
    );
  });

  it("constructs symmetric positive definite coupled mobility matrices", () => {
    for (const coupling of [-0.45, 0, 0.6, 0.9]) {
      const p = params({ coupling, mobility: [0.2, 0.7, 1.3] });
      const matrix = mobilityMatrix(p);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) expect(matrix[i][j]).toBe(matrix[j][i]);
      for (const z of [
        [0.1, 0.2, 0.3],
        [0.8, 0.9, 0.7],
        [0.35, 0.4, 0.1],
      ] as Vec3[]) {
        expect(flow(z, p).positiveDefinite).toBe(true);
        expect(flow(z, p).fitnessRate).toBeGreaterThan(0);
      }
    }
  });

  it("preserves nondecreasing F along ordinary trajectories", () => {
    for (const coupling of [0, 0.65, -0.4]) {
      const p = params({ coupling });
      let z: Vec3 = [0.15, 0.1, 0.08];
      for (let i = 0; i < 160; i++) {
        const next = advance(z, p, 0.15);
        expect(fitnessModel(next.state, p).total).toBeGreaterThanOrEqual(
          fitnessModel(z, p).total - 1e-10,
        );
        expect(insideDomain(next.state)).toBe(true);
        z = next.state;
        if (next.boundary) break;
      }
    }
  });

  it("approaches an interior stationary point in the default model", () => {
    const result = advance([0.15, 0.1, 0.08], defaultParams, 80);
    expect(result.boundary).toBe(false);
    expect(result.state.every((x) => x > 0.1 && x < 0.95)).toBe(true);
    expect(Math.hypot(...gradient(result.state, defaultParams))).toBeLessThan(
      1e-6,
    );
  });

  it("exposes a decreasing F under the explicit anti-gradient experiment", () => {
    const p = params({ experiment: true });
    const z: Vec3 = [0.4, 0.35, 0.3];
    expect(flow(z, p).positiveDefinite).toBe(false);
    expect(flow(z, p).fitnessRate).toBeLessThan(0);
    expect(fitnessModel(advance(z, p, 0.05).state, p).total).toBeLessThan(
      fitnessModel(z, p).total,
    );
  });

  it("stops at the boundary without claiming a stationary point", () => {
    const p = params({ weights: [20, 20, 20, 20], costs: [0, 0, 0] });
    const result = advance([0.99, 0.7, 0.6], p, 1);
    expect(result.boundary).toBe(true);
    expect(result.elapsed).toBeLessThan(1);
    expect(insideDomain(result.state)).toBe(true);
    expect(Math.max(...result.state)).toBeCloseTo(1, 10);
    expect(Math.hypot(...gradient(result.state, p))).toBeGreaterThan(1);
    expect(fitnessModel(result.state, p).total).toBeGreaterThan(
      fitnessModel([0.99, 0.7, 0.6], p).total,
    );
    expect(advance([1, 0.7, 0.6], p, 0.1).elapsed).toBe(0);
  });

  it("rejects outside-domain initial states and invalid time steps", () => {
    expect(() => advance([-0.1, 0.5, 0.5], defaultParams, 0.1)).toThrow(
      RangeError,
    );
    expect(() => advance([0.1, 0.5, 0.5], defaultParams, -1)).toThrow(
      RangeError,
    );
    expect(insideDomain([Number.NaN, 0.5, 0.5])).toBe(false);
  });
});
