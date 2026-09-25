/** Educational choices, not concrete functions asserted by Theorem 12. */
export const saturation = (x: number): number => -Math.expm1(-3 * x);
export const saturationDerivative = (x: number): number => 3 * Math.exp(-3 * x);
export const abstractionFactor = (alpha: number): number =>
  saturation(alpha) ** 2;
export const abstractionDerivative = (alpha: number): number =>
  2 * saturation(alpha) * saturationDerivative(alpha);
