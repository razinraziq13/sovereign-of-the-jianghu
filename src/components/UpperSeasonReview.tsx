import { useState } from 'react';
import { getDilemmaDef } from '../engine/data';
import { promisesDueThisSeason } from '../engine/people';
import type { GameState } from '../engine/types';
import { seasonNumber } from '../engine/people';

export function UpperSeasonReview({ state, onAdvanceSeason, onResolveDilemma, onCancel }: {
  state: GameState;
  onCancel?: () => void;
  onAdvanceSeason: (season: number) => void;
  onResolveDilemma: (choice: number) => void;
}) {
  const [reviewingSeason, setReviewingSeason] = useState<number | null>(() => onCancel ? seasonNumber(state) : null);
  const currentSeason = seasonNumber(state);
  const unresolved = state.calendar.dilemmaResolvedChoice === null;
  const dilemma = getDilemmaDef(state.calendar.activeDilemmaId);
  const due = promisesDueThisSeason(state);
  return <>
    {reviewingSeason === currentSeason ? (
      <section className="ink-panel card-pad stack" aria-label="Season review">
        <h3 className="section-title">Before you advance</h3>
        {unresolved && <>
          <strong>{dilemma.title}</strong>
          <p className="tiny">{dilemma.prompt}</p>
          {dilemma.choices.map((choice, index) => (
            <button className="option-tile" key={index} disabled={!state.cultivator.alive ||
              state.cultivator.spiritStones < (choice.requiresMinSpiritStones ?? 0)}
              onClick={() => onResolveDilemma(index)}>
              <strong>{choice.label}{index === dilemma.defaultChoiceIndex ? ' (default)' : ''}</strong>
              <br/><span className="tiny">{choice.summary}</span>
            </button>
          ))}
        </>}
        {due.length > 0 && <div role="status">
          <strong>Promises expiring this season</strong>
          <ul>{due.map(person => <li key={person.id}>{person.name} · {person.task}</li>)}</ul>
          <p className="tiny">Advancing now breaks these promises. Return to People to fulfill them before the season ends.</p>
        </div>}
        <div className="row people-actions">
          <button className="btn" onClick={() => onCancel ? onCancel() : setReviewingSeason(null)}>Cancel</button>
          <button className="btn btn-primary" disabled={unresolved || !state.cultivator.alive}
            onClick={() => onAdvanceSeason(currentSeason)}>{due.length ? 'Advance and break promises' : 'Confirm next season'}</button>
        </div>
      </section>
    ) : (
      <button className="btn" disabled={!state.cultivator.alive} onClick={() => setReviewingSeason(currentSeason)}>Advance season</button>
    )}
  </>;
}
