import { useState } from 'react';
import { Baby, Heart, Lock, Sparkles, Users, X } from 'lucide-react';
import { COMPANIONS, getCompanionDef, getRootTier } from '../engine/data';
import type { GameState } from '../engine/types';

interface FamilyModalProps {
  state: GameState;
  onClose: () => void;
  onCourt: (companionId: string) => void;
  onMarry: (companionId: string, type: 'love' | 'political') => void;
  onWelcomeHeir: (name: string) => void;
  onTutorHeir: (heirId: string) => void;
}

export function FamilyModal({
  state,
  onClose,
  onCourt,
  onMarry,
  onWelcomeHeir,
  onTutorHeir,
}: FamilyModalProps) {
  const [heirName, setHeirName] = useState('Lin Xiao');
  const { cultivator, calendar, relationships } = state;
  const unlocked = cultivator.age >= 16;
  const spouse = relationships.spouseId ? getCompanionDef(relationships.spouseId) : null;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Dao Companions and Heirs">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(780px, 100%)' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Heart size={17} />
              Marriage, Dao Companions & Heirs
            </h2>
            <div className="tiny">
              {spouse
                ? `Bonded with ${spouse.name} (${relationships.marriageType === 'love' ? 'Love · +40% Qi & -3 Heart Demons/szn' : 'Political Alliance'})`
                : 'Court companions at Age 16+ (Affinity 80+ unlocks Love Marriage).'}
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {!unlocked && (
          <div className="list-row">
            <div className="row">
              <Lock size={15} color="var(--accent-strong)" />
              <span className="muted">Marriage and Dao Companions unlock at <strong>Age 16</strong>. Currently Age {cultivator.age}.</span>
            </div>
          </div>
        )}

        {/* Spouse & Heirs Section */}
        {spouse && (
          <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
            <div className="row-between">
              <strong className="font-display" style={{ color: 'var(--accent-strong)' }}>
                <Users size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Household & Heirs ({relationships.heirs.length} / 3)
              </strong>
              <div className="row">
                <input
                  className="text-input"
                  style={{ width: 140, padding: '5px 8px' }}
                  value={heirName}
                  onChange={(e) => setHeirName(e.target.value)}
                  placeholder="Heir name..."
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ fontSize: 12, padding: '5px 10px' }}
                  disabled={relationships.heirs.length >= 3 || !heirName.trim() || !cultivator.alive}
                  onClick={() => {
                    onWelcomeHeir(heirName);
                    setHeirName(`Heir ${relationships.heirs.length + 2}`);
                  }}
                >
                  <Baby size={13} />
                  Welcome Heir
                </button>
              </div>
            </div>

            {relationships.heirs.length === 0 ? (
              <div className="tiny">No heirs yet. Children inherit a blended Spiritual Root at Age 10.</div>
            ) : (
              <div className="stack" style={{ gap: 6 }}>
                {relationships.heirs.map((heir) => (
                  <div key={heir.id} className="list-row">
                    <div>
                      <div className="row" style={{ gap: 6 }}>
                        <strong style={{ fontSize: 13 }}>{heir.name}</strong>
                        <span className="badge">Age {heir.age}</span>
                        <span className="tiny">
                          {heir.rootTier ? getRootTier(heir.rootTier).name : 'Awakens at Age 10'} · Aptitude {heir.aptitude} · Lv.{heir.cultivationLevel}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn"
                      style={{ fontSize: 11, padding: '5px 10px' }}
                      disabled={calendar.actionsRemaining <= 0 || !cultivator.alive}
                      onClick={() => onTutorHeir(heir.id)}
                    >
                      <Sparkles size={12} />
                      Tutor (1 Act)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Companions List */}
        <div className="grid-2">
          {COMPANIONS.map((c) => {
            const rec = relationships.companions.find((r) => r.id === c.id) ?? { id: c.id, affinity: 10, married: false };
            const isSpouse = relationships.spouseId === c.id;
            return (
              <div key={c.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                  <img
                    src={c.portraitPath}
                    alt={c.name}
                    style={{ width: 52, height: 64, objectFit: 'cover', objectPosition: 'top', borderRadius: 4, border: '1.5px solid var(--border-accent)', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="row-between">
                      <strong className="font-display" style={{ fontSize: 13 }}>{c.name}</strong>
                      <span className={`badge ${isSpouse ? 'badge-success' : ''}`}>
                        {isSpouse ? 'Spouse' : `Affinity ${rec.affinity}`}
                      </span>
                    </div>
                    <div className="tiny">{c.temperament} · {getRootTier(c.rootTier).name}</div>
                    <div className="tiny" style={{ marginTop: 2 }}>{c.bio}</div>
                  </div>
                </div>
                {!spouse && (
                  <div className="row">
                    <button
                      type="button"
                      className="btn"
                      style={{ flex: 1, fontSize: 11, padding: '5px 8px' }}
                      disabled={!unlocked || calendar.actionsRemaining <= 0 || cultivator.spiritStones < 40 || !cultivator.alive}
                      onClick={() => onCourt(c.id)}
                    >
                      Court (40, 1 Act)
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1, fontSize: 11, padding: '5px 8px' }}
                      disabled={!unlocked || rec.affinity < 80 || !cultivator.alive}
                      onClick={() => onMarry(c.id, 'love')}
                    >
                      Love (80+)
                    </button>
                    <button
                      type="button"
                      className="btn btn-jade"
                      style={{ flex: 1, fontSize: 11, padding: '5px 8px' }}
                      disabled={!unlocked || !cultivator.alive}
                      onClick={() => onMarry(c.id, 'political')}
                    >
                      Alliance (+{c.dowryStones})
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
