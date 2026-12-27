import { useState } from 'react';
import { Crown, RotateCcw, Users, X } from 'lucide-react';
import { getRootTier } from '../engine/data';
import type { CharacterCreationConfig, GameState } from '../engine/types';

interface LegacyModalProps {
  state: GameState;
  onClose: () => void;
  onContinueAsHeir: (heirId: string) => void;
  onContinueAsHeadDisciple: (npcId: string) => void;
  onReincarnate: (config: CharacterCreationConfig, memoryClue: string) => void;
}

const MEMORIES = [
  'The lotus carved into a healer clinic door',
  'A buried sword manual under Qinghe bridge',
  'An unfinished oath to a forgotten disciple',
];

export function LegacyModal({ state, onClose, onContinueAsHeir, onContinueAsHeadDisciple, onReincarnate }: LegacyModalProps) {
  const [newName, setNewName] = useState('Lan Yi');
  const [memoryClue, setMemoryClue] = useState(MEMORIES[0]);
  const { legacy, relationships, calendar } = state;
  const headDisciple = state.disciples.find((d) => !d.isNemesis && d.isHeadDisciple);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Succession and Reincarnation">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(700px, 100%)' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Crown size={17} />
              Succession & Reincarnation (Generation {legacy.generation})
            </h2>
            <div className="tiny">
              Year {calendar.year} · Lineage Arts: {legacy.lineageArts.length} · Tournament Champions: {legacy.champions.length}
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {!!legacy.ascendedAncestors?.length && (
          <div className="ink-panel card-pad stack">
            <strong>Ascended ancestors</strong>
            {legacy.ascendedAncestors.map((ancestor, index) => (
              <div key={index} className="tiny">{ancestor.name} · {ancestor.realm} · Year {ancestor.year}</div>
            ))}
          </div>
        )}
        {/* Option 1: Heir Succession */}
        <div className="ink-panel card-pad stack" style={{ gap: 8 }}>
          <strong className="font-display" style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
            <Users size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Pass the Seat to an Heir
          </strong>
          {relationships.heirs.length === 0 ? (
            <div className="tiny">No heirs available. Marry a companion and welcome an heir in Family & Heirs first.</div>
          ) : (
            <div className="stack" style={{ gap: 6 }}>
              {relationships.heirs.map((heir) => (
                <div key={heir.id} className="list-row">
                  <span style={{ fontSize: 13 }}>
                    <strong>{heir.name}</strong> · Age {heir.age} · {heir.rootTier ? getRootTier(heir.rootTier).name : 'Unawakened'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      onContinueAsHeir(heir.id);
                      onClose();
                    }}
                  >
                    Continue as Heir
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Option 1B: Head Disciple Succession */}
        <div className="ink-panel card-pad stack" style={{ gap: 8 }}>
          <strong className="font-display" style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
            <Crown size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Pass the Seat to Head Disciple <span className="font-hanzi tiny">首座大弟子</span>
          </strong>
          {!headDisciple ? (
            <div className="tiny">No Head Disciple designated. Recruit a Personal Direct Disciple inside Stronghold Roster & Council.</div>
          ) : (
            <div className="list-row">
              <span style={{ fontSize: 13 }}>
                <strong>{headDisciple.name}</strong> · Age {headDisciple.age} · {headDisciple.rootTier} · CP {headDisciple.combatPower} · Inherited Arts: {headDisciple.inheritedArts.length}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onContinueAsHeadDisciple(headDisciple.npcId);
                  onClose();
                }}
              >
                Continue as Head Disciple
              </button>
            </div>
          )}
        </div>

        {/* Option 2: Same-World Reincarnation */}
        <div className="ink-panel card-pad stack" style={{ gap: 8 }}>
          <strong className="font-display" style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
            <RotateCcw size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Reincarnate in the Same World (Age 10)
          </strong>
          <div className="tiny">
            Keep the world calendar (Year {calendar.year}), all rival factions, the Jianghu History Book, and lineage arts.
          </div>
          <div className="grid-2">
            <input className="text-input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New name..." />
            <select className="select-input" value={memoryClue} onChange={(e) => setMemoryClue(e.target.value)}>
              {MEMORIES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onReincarnate(
                {
                  name: newName.trim() || 'Lan Yi',
                  gender: state.cultivator.gender === 'male' ? 'female' : 'male',
                  hairStyle: 'wild',
                  facialMark: 'unmarked',
                  robePalette: 'ivory_jade',
                  rootTier: 'dual',
                  rootElements: ['Water', 'Wood'],
                  rootVariant: null,
                  fateTraitId: 'karmic_vessel',
                },
                memoryClue,
              );
              onClose();
            }}
          >
            Reincarnate in Year {calendar.year}
          </button>
        </div>
      </div>
    </div>
  );
}
