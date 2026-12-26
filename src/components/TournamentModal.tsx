import { useState } from 'react';
import { Award, Swords, Trophy, X } from 'lucide-react';
import { ROOTS_CONFIG } from '../engine/data';
import { calcCombatRating } from '../engine/formulas';
import type { ElementId, GameState } from '../engine/types';

interface TournamentModalProps {
  state: GameState;
  onClose: () => void;
  onStart: () => void;
  onFightRound: (stance: ElementId) => void;
}

export function TournamentModal({ state, onClose, onStart, onFightRound }: TournamentModalProps) {
  const [stance, setStance] = useState<ElementId>(state.cultivator.rootElements[0] ?? 'Metal');
  const { tournament, legacy, calendar } = state;
  const playerCP = calcCombatRating(state);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Grand Martial Tournament">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(680px, 100%)' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Trophy size={17} />
              5-Year Grand Martial Tournament
            </h2>
            <div className="tiny">
              Year {calendar.year} · Your Combat Rating: <strong>{playerCP}</strong> · Renown Bonus: +{Math.round(state.tournamentRenownBonus * 100)}% Qi
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {tournament && tournament.status === 'active' ? (
          <div className="ink-panel card-pad stack">
            <div className="row-between">
              <strong className="font-display" style={{ color: 'var(--accent-strong)' }}>
                {tournament.bracket === 'youth' ? 'Youth' : 'Sovereign'} Bracket · Round {tournament.round} / 3
              </strong>
              <span className="badge">{tournament.opponentElement} Element</span>
            </div>
            <div className="tiny">
              Opponent: <strong>{tournament.opponentName}</strong> · CP: <strong>{tournament.opponentCP}</strong>
            </div>
            <div className="row">
              <select className="select-input" style={{ width: 160 }} value={stance} onChange={(e) => setStance(e.target.value as ElementId)}>
                {ROOTS_CONFIG.elements.map((el) => (
                  <option key={el} value={el}>{el}</option>
                ))}
              </select>
              <button type="button" className="btn btn-primary" onClick={() => onFightRound(stance)}>
                <Swords size={14} />
                Fight Round {tournament.round}
              </button>
            </div>
            <div className="divider" />
            {tournament.log.map((line, i) => (
              <div key={i} className="tiny">{line}</div>
            ))}
          </div>
        ) : (
          <div className="ink-panel card-pad stack">
            {tournament && (
              <div className="tiny" style={{ color: tournament.status === 'won' ? 'var(--success)' : 'var(--danger)' }}>
                Last Tournament: {tournament.status === 'won' ? 'Champion!' : 'Eliminated'}
              </div>
            )}
            <p className="muted" style={{ margin: 0 }}>
              Compete across 3 rounds in Qiyun Mountain City. Victory awards +600 Spirit Stones, +300 Contribution, permanent Qi vein renown, and entry on the Heavenly Rankings.
            </p>
            <button type="button" className="btn btn-primary" disabled={!state.cultivator.alive} onClick={onStart}>
              Enter {state.cultivator.age <= 25 ? 'Youth' : 'Sovereign'} Bracket
            </button>
          </div>
        )}

        <div>
          <div className="row" style={{ marginBottom: 6 }}>
            <Award size={15} color="var(--accent-strong)" />
            <strong className="font-display" style={{ fontSize: 14 }}>Heavenly Rankings (Champions)</strong>
          </div>
          {legacy.champions.length === 0 ? (
            <div className="tiny">No champions recorded yet in this chronicle.</div>
          ) : (
            <div className="stack" style={{ gap: 5 }}>
              {legacy.champions.map((c, idx) => (
                <div key={idx} className="list-row" style={{ padding: '6px 10px' }}>
                  <span style={{ fontSize: 13 }}><strong>{c.name}</strong></span>
                  <span className="tiny">Year {c.year} · {c.bracket}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
