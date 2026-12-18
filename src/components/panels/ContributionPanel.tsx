import { FITNESS_TERMS } from "../../constants";
import type { FitnessTerms } from "../../model";
import type { Selection } from "../../selection";
import { formatSigned3 } from "../../utils/format";

type ContributionPanelProps = {
  terms: FitnessTerms;
  selected: Selection;
  onSelect: (id: Selection) => void;
};

export function ContributionPanel({
  terms,
  selected,
  onSelect,
}: ContributionPanelProps) {
  const maxContribution = Math.max(
    1,
    ...FITNESS_TERMS.map((term) => Math.abs(terms[term.id])),
  );

  return (
    <section className="panel contribution-panel" aria-label="適応度の項別寄与">
      <div className="section-heading">
        <div>
          <span className="eyebrow">FITNESS CONTRIBUTION</span>
          <h3>何が適応度をつくるのか</h3>
        </div>
        <span className="badge">T = 1</span>
      </div>
      <div className="contribution-bars">
        {FITNESS_TERMS.map((term) => (
          <button
            key={term.id}
            className="contribution-row"
            data-testid={`contribution-${term.id}`}
            data-selected={selected === term.id}
            aria-pressed={selected === term.id}
            onClick={() => onSelect(term.id)}
          >
            <span className="term-label">
              {term.label}
              <small>{term.kind}</small>
            </span>
            <span className="bar-track">
              <i
                style={{
                  width: `${Math.max(0.25, (Math.abs(terms[term.id]) / maxContribution) * 100)}%`,
                  background: term.color,
                }}
              />
            </span>
            <output style={{ color: term.color }}>
              {formatSigned3(terms[term.id])}
            </output>
          </button>
        ))}
      </div>
      <button className="net-fitness" onClick={() => onSelect("fitness")}>
        <span>
          NET F <small>FULL FITNESS</small>
        </span>
        <strong data-testid="full-fitness">{formatSigned3(terms.total)}</strong>
      </button>
    </section>
  );
}
