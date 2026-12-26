import { useState } from 'react';
import { Eye, Handshake, Shield, Swords, X } from 'lucide-react';
import { FACTIONS_CONFIG, ROOTS_CONFIG } from '../engine/data';
import { formatNumber } from '../engine/formulas';
import type { ElementId, FormationKind, GameState } from '../engine/types';

interface WarEspionageModalProps {
  state: GameState;
  onClose: () => void;
  onPlantSpy: (orgId: string, method: 'disciple' | 'insider') => void;
  onRunMission: (orgId: string, mission: 'steal_scripture' | 'taint_cauldron' | 'sow_discord' | 'disable_array') => void;
  onTradePact: (orgId: string) => void;
  onDeclareWar: (orgId: string) => void;
  onResolvePhase1: (formation: FormationKind) => void;
  onResolvePhase2: (useTalisman: boolean, stanceElement: ElementId) => void;
  onClaimSpoils: (mode: 'righteous' | 'neutral' | 'demonic') => void;
}

export function WarEspionageModal({
  state,
  onClose,
  onPlantSpy,
  onRunMission,
  onTradePact,
  onDeclareWar,
  onResolvePhase1,
  onResolvePhase2,
  onClaimSpoils,
}: WarEspionageModalProps) {
  const [tab, setTab] = useState<'espionage' | 'war'>(
    state.activeWar && state.activeWar.phase !== 'finished' ? 'war' : 'espionage',
  );
  const [stance, setStance] = useState<ElementId>(state.cultivator.rootElements[0] ?? 'Metal');
  const [useTalisman, setUseTalisman] = useState(false);

  const { cultivator, stronghold, rivals, spies, activeWar, calendar } = state;
  const talismanCount = cultivator.inventory.five_thunder_talisman ?? 0;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Diplomacy, Espionage, and Sect Wars">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(800px, 100%)' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Swords size={17} />
              Diplomacy, Espionage & 3-Phase Sect Wars
            </h2>
            <div className="tiny">
              {formatNumber(cultivator.spiritStones)} Stones · Actions: {calendar.actionsRemaining} · Thunder Talismans: {talismanCount}
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="tab-bar">
          <button type="button" className={`tab-btn ${tab === 'espionage' ? 'active' : ''}`} onClick={() => setTab('espionage')}>
            <Eye size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Diplomacy & Espionage
          </button>
          <button type="button" className={`tab-btn ${tab === 'war' ? 'active' : ''}`} onClick={() => setTab('war')}>
            <Swords size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            3-Phase Sect War
          </button>
        </div>

        {tab === 'espionage' && (
          <div className="stack" style={{ gap: 8 }}>
            {FACTIONS_CONFIG.rivalOrganizations.map((org) => {
              const rival = rivals.find((r) => r.orgId === org.id);
              const spy = spies.find((s) => s.orgId === org.id && s.active);
              if (!rival) return null;
              return (
                <div key={org.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                  <div className="row-between">
                    <div className="row" style={{ gap: 6 }}>
                      <strong className="font-display" style={{ fontSize: 13 }}>{org.name}</strong>
                      <span className={`badge ${org.alignment === 'demonic' ? 'badge-danger' : org.alignment === 'righteous' ? 'badge-success' : ''}`}>
                        {org.alignment}
                      </span>
                      {rival.vassalized && <span className="badge badge-success">Vassal</span>}
                      {rival.tradePact && <span className="badge">Trade Pact</span>}
                      {rival.arrayDisabled && <span className="badge badge-danger">Array Disabled</span>}
                    </div>
                    <span className="tiny">Power {formatNumber(rival.power)} · Att {rival.attitude}</span>
                  </div>

                  <div className="row" style={{ gap: 6 }}>
                    {!rival.tradePact && (
                      <button
                        type="button"
                        className="btn"
                        style={{ fontSize: 11, padding: '4px 8px' }}
                        disabled={cultivator.spiritStones < 200 || rival.attitude < 0}
                        onClick={() => onTradePact(org.id)}
                      >
                        <Handshake size={12} /> Trade Pact (200)
                      </button>
                    )}

                    {!spy ? (
                      <>
                        <button
                          type="button"
                          className="btn"
                          style={{ fontSize: 11, padding: '4px 8px' }}
                          disabled={calendar.actionsRemaining <= 0 || cultivator.spiritStones < 120}
                          onClick={() => onPlantSpy(org.id, 'disciple')}
                        >
                          Plant Disciple (120)
                        </button>
                        <button
                          type="button"
                          className="btn"
                          style={{ fontSize: 11, padding: '4px 8px' }}
                          disabled={calendar.actionsRemaining <= 0 || cultivator.spiritStones < 250}
                          onClick={() => onPlantSpy(org.id, 'insider')}
                        >
                          Flip Insider (250)
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="badge">Cover {spy.cover}/100</span>
                        <button
                          type="button"
                          className="btn"
                          style={{ fontSize: 11, padding: '4px 8px' }}
                          disabled={calendar.actionsRemaining <= 0}
                          onClick={() => onRunMission(org.id, 'steal_scripture')}
                        >
                          Steal Scripture
                        </button>
                        <button
                          type="button"
                          className="btn"
                          style={{ fontSize: 11, padding: '4px 8px' }}
                          disabled={calendar.actionsRemaining <= 0}
                          onClick={() => onRunMission(org.id, 'taint_cauldron')}
                        >
                          Taint Cauldron
                        </button>
                        <button
                          type="button"
                          className="btn"
                          style={{ fontSize: 11, padding: '4px 8px' }}
                          disabled={calendar.actionsRemaining <= 0}
                          onClick={() => onRunMission(org.id, 'sow_discord')}
                        >
                          Sow Discord
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          style={{ fontSize: 11, padding: '4px 8px' }}
                          disabled={calendar.actionsRemaining <= 0 || spy.cover < 80}
                          onClick={() => onRunMission(org.id, 'disable_array')}
                        >
                          Disable Array (80+)
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ fontSize: 11, padding: '4px 10px' }}
                      disabled={
                        !stronghold.orgId ||
                        calendar.actionsRemaining <= 0 ||
                        rival.nonAggressionSeasons > 0 ||
                        rival.vassalized ||
                        (activeWar !== null && activeWar.phase !== 'finished')
                      }
                      onClick={() => {
                        onDeclareWar(org.id);
                        setTab('war');
                      }}
                    >
                      Declare War
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'war' && (
          <div className="stack">
            {!activeWar ? (
              <div className="muted">
                No active campaign. Select a rival faction in Diplomacy & Espionage to declare a 3-Phase Sect War (requires organization membership).
              </div>
            ) : (
              <div className="ink-panel card-pad stack">
                <div className="row-between">
                  <strong className="font-display" style={{ fontSize: 16, color: 'var(--accent-strong)' }}>
                    Campaign vs {FACTIONS_CONFIG.rivalOrganizations.find((o) => o.id === activeWar.targetOrgId)?.name}
                  </strong>
                  <span className="badge">Phase {String(activeWar.phase)}</span>
                </div>

                {activeWar.summaryLog.map((line, i) => (
                  <div key={i} className="tiny">{line}</div>
                ))}

                {activeWar.phase === 1 && (
                  <div className="stack">
                    <div className="tiny">
                      <strong>Phase 1 — Formation Clash:</strong> Flying Sword &gt; Iron Wall &gt; Shadow Ambush &gt; Flying Sword
                    </div>
                    <div className="row">
                      <button type="button" className="btn btn-primary" onClick={() => onResolvePhase1('flying_sword')}>
                        Flying Sword
                      </button>
                      <button type="button" className="btn btn-jade" onClick={() => onResolvePhase1('iron_wall')}>
                        Iron Wall
                      </button>
                      <button type="button" className="btn" onClick={() => onResolvePhase1('shadow_ambush')}>
                        Shadow Ambush
                      </button>
                    </div>
                  </div>
                )}

                {activeWar.phase === 2 && (
                  <div className="stack">
                    <div className="tiny"><strong>Phase 2 — Sovereign 1v1 Duel:</strong> Choose your elemental stance.</div>
                    <div className="row">
                      <select className="select-input" style={{ width: 160 }} value={stance} onChange={(e) => setStance(e.target.value as ElementId)}>
                        {ROOTS_CONFIG.elements.map((el) => (
                          <option key={el} value={el}>{el}</option>
                        ))}
                      </select>
                      {talismanCount > 0 && (
                        <label className="tiny" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <input type="checkbox" checked={useTalisman} onChange={(e) => setUseTalisman(e.target.checked)} />
                          Use Five-Thunder Talisman (+25%)
                        </label>
                      )}
                      <button type="button" className="btn btn-primary" onClick={() => onResolvePhase2(useTalisman, stance)}>
                        <Shield size={14} />
                        Clash Sovereign
                      </button>
                    </div>
                  </div>
                )}

                {activeWar.phase === 3 && (
                  <div className="stack">
                    <div className="tiny">
                      <strong>Phase 3 — {activeWar.won ? 'Choose Victory Spoils:' : 'Conclude Retreat:'}</strong>
                    </div>
                    <div className="row">
                      {activeWar.won ? (
                        <>
                          <button type="button" className="btn btn-jade" onClick={() => onClaimSpoils('righteous')}>
                            Righteous: Vassalize (25% Tribute)
                          </button>
                          <button type="button" className="btn btn-primary" onClick={() => onClaimSpoils('neutral')}>
                            Neutral: Vein + 600 Stones
                          </button>
                          <button type="button" className="btn btn-danger" onClick={() => onClaimSpoils('demonic')}>
                            Demonic: Raze (+1,500 Qi)
                          </button>
                        </>
                      ) : (
                        <button type="button" className="btn" onClick={() => onClaimSpoils('neutral')}>
                          Withdraw Forces
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
