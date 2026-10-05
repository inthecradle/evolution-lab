import { useState } from "react";

export function Quiz() {
  const [answer, setAnswer] = useState<number | null>(null);
  const [gapAnswer, setGapAnswer] = useState<number | null>(null);
  const [blanks, setBlanks] = useState<Record<number, string>>({});
  const questions = [
    { prompt: "z = ( __ , ρ, σ )", options: ["α", "F", "M"], correct: "α" },
    { prompt: "ż = M __", options: ["∇F", "F", "C"], correct: "∇F" },
    { prompt: "dF/dt = ∇Fᵀ __", options: ["M∇F", "−∇F", "z"], correct: "M∇F" },
    {
      prompt: "Mが正定値なら dF/dt __ 0",
      options: ["≥", "<", "="],
      correct: "≥",
    },
    {
      prompt: "正の偏微分の十分条件：限界利益 __ 限界コスト",
      options: [">", "<", "="],
      correct: ">",
    },
  ];
  return (
    <div className="quiz">
      <div className="eyebrow">CHECK YOUR UNDERSTANDING</div>
      <h3>近似は、どの範囲で役立つでしょう。</h3>
      <p>
        低い抽象度で、完全モデルと個体・近縁中心のモデルがほぼ同じ予測をする場合、その近似をどう捉えますか。
      </p>
      <div className="quiz-options">
        {[
          "常に間違い",
          "その領域では有用な近似になり得る",
          "完全に同一の理論",
          "数学では比較できない",
        ].map((text, index) => (
          <button
            key={text}
            aria-pressed={answer === index}
            onClick={() => setAnswer(index)}
          >
            {String.fromCharCode(65 + index)}. {text}
          </button>
        ))}
      </div>
      {answer !== null && (
        <p role="status" className={answer === 1 ? "success" : "warning"}>
          {answer === 1
            ? "その通りです。無視した項が十分小さい範囲で、近似が役立ちます。"
            : "2本が近い領域と離れる領域を見比べてみましょう。有用な近似と、完全に同一の理論は区別できます。"}
        </p>
      )}
      <details>
        <summary>αを上げた後の問い</summary>
        <p>ρ・σを固定してαを上げたとき、何が変わりましたか。</p>
        <div className="quiz-options">
          {[
            "無視していた利益項の寄与が大きくなった",
            "人の善悪が切り替わった",
          ].map((text, i) => (
            <button key={text} onClick={() => setGapAnswer(i)}>
              {text}
            </button>
          ))}
        </div>
        {gapAnswer !== null && (
          <p className={gapAnswer === 0 ? "success" : "warning"}>
            {gapAnswer === 0
              ? "はい。近似が省略していた情報を、項別バーで確かめられます。"
              : "ここで変わるのは、モデルの利益とコストの寄与です。価値判断を表すスイッチはありません。"}
          </p>
        )}
      </details>
      <details>
        <summary>証明を完成させる · 5問</summary>
        <div className="fill-questions">
          {questions.map((q, index) => (
            <label key={q.prompt}>
              <span>{q.prompt}</span>
              <select
                aria-label={q.prompt}
                value={blanks[index] ?? ""}
                onChange={(e) =>
                  setBlanks({ ...blanks, [index]: e.target.value })
                }
              >
                <option value="">選択</option>
                {q.options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              {blanks[index] && (
                <span
                  className={
                    blanks[index] === q.correct ? "success" : "warning"
                  }
                >
                  {blanks[index] === q.correct ? "✓" : "もう一度"}
                </span>
              )}
            </label>
          ))}
        </div>
      </details>
    </div>
  );
}
