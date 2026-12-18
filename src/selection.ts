export type Selection =
  | "fitness"
  | "alpha"
  | "rho"
  | "sigma"
  | "share"
  | "group"
  | "presence"
  | "symbolic"
  | "cost"
  | "gradient"
  | "metric"
  | "zdot"
  | "fitness-rate"
  | "approximation"
  | "state"
  | "base";

export type Mode = "intuition" | "mathematics" | "proof";

export type AxisId = "alpha" | "rho" | "sigma";

export type TermId =
  "base" | "share" | "group" | "presence" | "symbolic" | "cost";
