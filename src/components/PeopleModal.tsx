import { useState } from 'react';
import { X } from 'lucide-react';
import { PEOPLE, personRecord, seasonLabel, seasonNumber } from '../engine/people';
import type { PersonId, PersonAction } from '../engine/people';
import type { GameState } from '../engine/types';

export function PeopleModal({ state, initialId, onClose, onAction }: {
  state: GameState;
  initialId: PersonId;
  onClose: () => void;
  onAction: (id: PersonId, action: PersonAction) => void;
}) {
  const [id, setId] = useState(initialId);
  const [talking, setTalking] = useState(false);
  const person = PEOPLE.find(candidate => candidate.id === id)!;
  const record = personRecord(state, id);
  const promise = record.promise;
  const available = state.cultivator.alive && state.calendar.actionsRemaining > 0 &&
    record.lastActionSeason !== seasonNumber(state);
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="People">
      <div className="modal-box ink-panel-strong stack">
        <div className="row-between">
          <h2 className="section-title">People</h2>
          <button className="icon-square-btn" aria-label="Close" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="people-roster">
          {PEOPLE.map(entry => (
            <button key={entry.id} className="option-tile" aria-pressed={id === entry.id}
              onClick={() => { setId(entry.id); setTalking(false); }}>{entry.name}</button>
          ))}
        </div>
        <div className="people-profile list-row">
          <img src={`assets/portraits/${person.portrait}.jpg`} alt="" />
          <div>
            <h3>{person.name}</h3>
            <div className="tiny">{person.role} · Canglan Stronghold</div>
            <p>{person.goal}.</p>
            <strong>Trust {record.trust}</strong>
          </div>
        </div>
        {talking && <p className="people-quote" role="status">{person.reply}</p>}
        <div className="row people-actions">
          <button className="btn" disabled={!state.cultivator.alive} onClick={() => { setTalking(true); onAction(id, 'talk'); }}>Talk</button>
          <button className="btn btn-jade" disabled={!available} onClick={() => onAction(id, 'train')}>Practice together · 1 action</button>
          <button className="btn" disabled={!available || state.cultivator.spiritStones < 40}
            onClick={() => onAction(id, 'help')}>Offer supplies · 1 action, 40 stones</button>
          <button className="btn" disabled={!state.cultivator.alive || promise?.status === 'open'}
            onClick={() => onAction(id, 'promise')}>Make a promise</button>
        </div>
        <div className="list-row">
          <div><strong>Promise</strong>
            <div className="tiny">{promise ? `${person.task} · ${promise.status === 'open' ? `Due by the end of ${seasonLabel(promise.due)}` : promise.status === 'kept' ? 'Kept' : 'Broken'}` :
              'Promise to help by the end of next season. Practicing together or offering supplies fulfills it.'}</div>
          </div>
        </div>
        <h3 className="section-title">Memories</h3>
        {record.memories.length ? <ul className="people-memories">
          {record.memories.map((memory, index) => <li key={`${memory.season}-${index}`}>
            <span className="tiny">{seasonLabel(memory.season)}</span><br/>{memory.text}
          </li>)}
        </ul> : <p className="tiny">No shared memories yet.</p>}
      </div>
    </div>
  );
}
