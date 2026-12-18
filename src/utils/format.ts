export const clamp = (value: number, min = 0, max = 1): number =>
  Math.max(min, Math.min(max, value));

export const formatFixed3 = (value: number): string =>
  Math.abs(value) < 0.0005 ? "0.000" : value.toFixed(3);

export const formatSigned3 = (value: number): string =>
  `${value > 0 ? "+" : ""}${formatFixed3(value)}`;

export const formatChartValue = (value: number): string =>
  Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(2);
