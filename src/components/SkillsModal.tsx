import { BookOpen, Sparkles, X } from 'lucide-react';
import { getManualDef } from '../engine/data';
import type { GameState } from '../engine/types';

interface SkillsModalProps {
  state: GameState;
  onClose: () => void;
  onEquipManual: (manualId: string) => void;
  onStudyManual: () => void;
}

export function SkillsModal({ state, onClose, onEquipManual, onStudyManual }: SkillsModalProps) {
  const { cultivator, calendar } = state;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Scriptures and Skills">
      <div className="modal-box ink-panel-strong stack">
        <div className="row-between">
          <h2 className="section-title">
            <BookOpen size={17} />
            Scriptures & Active Slots
          </h2>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="row-between">
          <span className="tiny">
            Active Heart Method boosts seasonal Qi speed. Combat techniques multiply Combat Rating.
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={calendar.actionsRemaining <= 0 || !cultivator.alive}
            onClick={onStudyManual}
          >
            <Sparkles size={14} />
            Study Manual (1 Action)
          </button>
        </div>

        <div className="stack" style={{ gap: 8 }}>
          {cultivator.ownedManuals.map((owned) => {
            const def = getManualDef(owned.id);
            if (!def) return null;
            const equipped =
              cultivator.equippedHeartMethodId === def.id ||
              Object.values(cultivator.equippedSlots).includes(def.id);
            return (
              <div key={owned.id} className="list-row">
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div className="row" style={{ gap: 6 }}>
                    <strong style={{ fontSize: 13 }}>{def.name}</strong>
                    <span className="badge">{def.rarity}</span>
                    <span className="tiny">
                      {owned.mastery}
                      {owned.mastery !== 'Perfected' ? ` (${owned.progress}%)` : ''}
                    </span>
                  </div>
                  <div className="tiny" style={{ marginTop: 2 }}>{def.description}</div>
                </div>
                <button
                  type="button"
                  className={`btn ${equipped ? 'btn-jade' : 'btn-primary'}`}
                  style={{ fontSize: 12, padding: '6px 12px' }}
                  disabled={equipped}
                  onClick={() => onEquipManual(def.id)}
                >
                  {equipped ? 'Equipped' : 'Equip'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
