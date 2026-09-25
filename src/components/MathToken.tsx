import { useMemo } from "react";
import katex from "katex";
import type { Selection } from "./Visualizations";

export function MathText({ math }: { math: string }) {
  const html = useMemo(
    () =>
      katex.renderToString(math, {
        throwOnError: false,
        output: "htmlAndMathml",
        strict: "ignore",
      }),
    [math],
  );
  return <span className="math" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function MathToken({
  id,
  math,
  selected,
  onSelect,
  label,
}: {
  id: Selection;
  math: string;
  selected: Selection;
  onSelect: (id: Selection) => void;
  label?: string;
}) {
  const active =
    selected === id ||
    (selected === "state" && ["alpha", "rho", "sigma"].includes(id));
  return (
    <button
      type="button"
      className="math-token"
      data-token={id}
      data-selected={active}
      aria-pressed={active}
      aria-label={label ?? id}
      onClick={() => onSelect(id)}
    >
      <MathText math={math} />
    </button>
  );
}
