export type Vec3 = [number, number, number];
export type Sample = {
  time: number;
  state: Vec3;
  fitness: number;
  rate: number;
};
export type Params = {
  weights: [number, number, number, number];
  costs: Vec3;
  mobility: Vec3;
  coupling: number;
  experiment: boolean;
};

export const defaultParams: Params = {
  weights: [1.4, 1, 1.2, 1.4],
  costs: [1.8, 0.65, 0.45],
  mobility: [0.45, 0.35, 0.3],
  coupling: 0,
  experiment: false,
};

export const insideDomain = (z: Vec3): boolean =>
  z.every((value) => Number.isFinite(value) && value >= 0 && value <= 1);
