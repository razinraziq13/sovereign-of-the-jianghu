import { Compass, Lock, Shield, Swords, X } from 'lucide-react';
import { SECRET_REALMS, getItemDef, getManualDef, getRealm, getSecretRealmDef } from '../engine/data';
import { calcCombatRating } from '../engine/formulas';
import { calcExpeditionSurvivalOdds } from '../engine/simulation';
import type { GameState } from '../engine/types';

interface SecretRealmModalProps {
  state: GameState;
  onClose: () => void;
  onStartExpedition: (realmId: string) => void;
  onPushStage: () => void;
  onExtract: (useEscapeTalisman?: boolean) => void;
}

export function SecretRealmModal({
  state,
  onClose,
  onStartExpedition,
  onPushStage,
  onExtract,
}: SecretRealmModalProps) {
  const { cultivator, calendar, activeExpedition } = state;
  const playerCP = calcCombatRating(state);
  const escapeCount = cultivator.inventory.thousand_li_escape ?? 0;

  const isRunning = activeExpedition && activeExpedition.status === 'active';
  const runningRealm = activeExpedition ? getSecretRealmDef(activeExpedition.realmId) : null;
  const currentStageDef = runningRealm?.stages[(activeExpedition?.stage ?? 1) - 1];
  const survivalOdds = isRunning ? calcExpeditionSurvivalOdds(state) : 0;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Secret Realm Expeditions">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(720px, 100%)' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Compass size={17} />
              5-Stage Secret Realms
            </h2>
            <div className="tiny">
              Combat Rating: <strong>{playerCP}</strong> · Rumors: <strong>{cultivator.rumors}</strong> (+{Math.min(15, cultivator.rumors * 3)}% survival) · Escape Talismans: <strong>{escapeCount}</strong>
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {isRunning && runningRealm && currentStageDef ? (
          <div className="ink-panel card-pad stack" style={{ gap: 10 }}>
            <div className="row-between">
              <strong className="font-display" style={{ fontSize: 16, color: 'var(--accent-strong)' }}>
                {runningRealm.name} <span className="font-hanzi tiny">{runningRealm.hanzi}</span>
              </strong>
              <span className={`badge ${survivalOdds >= 70 ? 'badge-success' : survivalOdds >= 45 ? '' : 'badge-danger'}`}>
                Survival: {survivalOdds}%
              </span>
            </div>

            <div className="row" style={{ gap: 6 }}>
              {runningRealm.stages.map((st) => (
                <span
                  key={st.stage}
                  className={`badge ${
                    st.stage < activeExpedition.stage
                      ? 'badge-success'
                      : st.stage === activeExpedition.stage
                        ? ''
                        : ''
                  }`}
                  style={{ opacity: st.stage > activeExpedition.stage ? 0.45 : 1 }}
                >
                  S{st.stage}
                </span>
              ))}
            </div>

            <div className="tiny">
              Next Depth — <strong>Stage {currentStageDef.stage}: {currentStageDef.name}</strong> (Guardian CP: {currentStageDef.guardianCP})
            </div>
            <div className="tiny">{activeExpedition.lastLog}</div>

            <div className="list-row">
              <div className="tiny">
                <strong>Banked Loot:</strong> +{activeExpedition.bankedStones} Stones
                {Object.entries(activeExpedition.bankedItems).map(([id, qty]) => (
                  <span key={id}> · {qty}x {getItemDef(id)?.name ?? id}</span>
                ))}
                {activeExpedition.bankedManuals.map((id) => (
                  <span key={id}> · [{getManualDef(id)?.name ?? id}]</span>
                ))}
              </div>
            </div>

            <div className="row">
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={onPushStage}>
                <Swords size={14} />
                Push Deeper (Stage {currentStageDef.stage})
              </button>
              <button type="button" className="btn btn-jade" style={{ flex: 1 }} onClick={() => onExtract(false)}>
                Extract Safely
              </button>
              {escapeCount > 0 && (
                <button type="button" className="btn" onClick={() => onExtract(true)}>
                  <Shield size={14} />
                  Escape Talisman ({escapeCount})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {activeExpedition && (
              <div className="list-row" style={{ borderColor: activeExpedition.status === 'defeated' ? 'var(--danger)' : 'var(--success)' }}>
                <span className="tiny">{activeExpedition.lastLog}</span>
              </div>
            )}

            {SECRET_REALMS.map((realm) => {
              const unlocked = cultivator.qiPath.tierIndex >= realm.minTier;
              return (
                <div key={realm.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                  <div className="row-between">
                    <strong className="font-display" style={{ fontSize: 14 }}>
                      {realm.name} <span className="font-hanzi tiny">{realm.hanzi}</span>
                    </strong>
                    <span className="badge">
                      {unlocked ? 'Open' : `Requires ${getRealm(realm.minTier).qiName}`}
                    </span>
                  </div>
                  <div className="tiny">{realm.description}</div>
                  <div className="row-between">
                    <span className="tiny">5 stages · Guardian CP {realm.stages[0].guardianCP} → {realm.stages[4].guardianCP}</span>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!unlocked || calendar.actionsRemaining <= 0 || !cultivator.alive}
                      onClick={() => onStartExpedition(realm.id)}
                    >
                      {unlocked ? 'Enter (1 Action)' : <><Lock size={12} /> Locked</>}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
