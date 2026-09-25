import { expect, test } from "vitest";
import katex from "katex";
import { proofs } from "./learning";

test("all proof expressions are valid KaTeX", () => {
  for (const proof of proofs) {
    expect(() =>
      katex.renderToString(proof.math, { throwOnError: true }),
    ).not.toThrow();
    expect(proof.math).not.toMatch(/(?<!\\)Longrightarrow/);
  }
});
