import { useState } from 'react';
import {
  AlertTriangle,
  Eye,
  FlaskConical,
  Gavel,
  Shield,
  Swords,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ORG_JOBS } from '../engine/roster';
import type { GameState, NpcBadgeType, OrgJobId } from '../engine/types';

interface OrgRosterModalProps {
  state: GameState;
  onClose: () => void;
  onAssignJob: (npcId: string, job: OrgJobId | null) => void;
  onResolveBadge: (npcId: string, accept: boolean) => void;
  onVoteCouncil: (approach: 'persuade' | 'bribe' | 'intimidate' | 'veto') => void;
  onDecideApplicant: (applicantId: string, decision: 'core' | 'pool' | 'reject') => void;
  onRunPeakTournament: () => void;
  onDungeonAction: (captiveId: string, action: 'interrogate' | 'ransom' | 'convert' | 'execute') => void;
}

type RosterTab = 'roster' | 'council' | 'trials' | 'tournament' | 'dungeon';

function badgeMeta(badge: NpcBadgeType) {
  if (badge === 'pill_request') return { label: 'Pill Request', icon: <FlaskConical size={11} /> };
  if (badge === 'spy_lead') return { label: 'Spy Lead', icon: <Eye size={11} /> };
  if (badge === 'seat_duel') return { label: 'Seat Duel', icon: <Swords size={11} /> };
  return { label: 'Coup Warning', icon: <AlertTriangle size={11} /> };
}

export function OrgRosterModal({
  state,
  onClose,
  onAssignJob,
  onResolveBadge,
  onVoteCouncil,
  onDecideApplicant,
  onRunPeakTournament,
  onDungeonAction,
}: OrgRosterModalProps) {
  const [tab, setTab] = useState<RosterTab>('roster');
  const { orgRoster } = state;
  const totalHeadcount = orgRoster.coreNpcs.length + orgRoster.disciplePool;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Organization Roster and Council">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(900px, 100%)', maxHeight: '92vh' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Users size={17} />
              Organization Roster, Council & Dungeon ({totalHeadcount} Members)
            </h2>
            <div className="tiny">
              Named Core NPCs: <strong>{orgRoster.coreNpcs.length} / 30</strong> · Pooled R1–R5 Disciples: <strong>{orgRoster.disciplePool}</strong> · Scholarly Master: <strong>{state.stronghold.scholarlyMaster ? 'Active (+20% Perfect)' : 'None'}</strong>
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="tab-bar" style={{ margin: 0 }}>
          <button type="button" className={`tab-btn ${tab === 'roster' ? 'active' : ''}`} onClick={() => setTab('roster')}>
            <Users size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Roster & 12 Jobs
          </button>
          <button type="button" className={`tab-btn ${tab === 'council' ? 'active' : ''}`} onClick={() => setTab('council')}>
            <Gavel size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Elder Council
          </button>
          <button type="button" className={`tab-btn ${tab === 'trials' ? 'active' : ''}`} onClick={() => setTab('trials')}>
            <UserPlus size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Entrance Trials ({orgRoster.trialApplicants.length})
          </button>
          <button type="button" className={`tab-btn ${tab === 'tournament' ? 'active' : ''}`} onClick={() => setTab('tournament')}>
            <Trophy size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Peak Tournament
          </button>
          <button type="button" className={`tab-btn ${tab === 'dungeon' ? 'active' : ''}`} onClick={() => setTab('dungeon')}>
            <Shield size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Dungeon ({orgRoster.dungeonCaptives.length})
          </button>
        </div>

        {tab === 'roster' && (
          <div className="stack" style={{ gap: 8, maxHeight: '56vh', overflowY: 'auto', paddingRight: 4 }}>
            <div className="grid-2" style={{ gap: 8 }}>
              {orgRoster.coreNpcs.map((npc) => {
                const bm = npc.badge ? badgeMeta(npc.badge) : null;
                return (
                  <div key={npc.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 10 }}>
                    <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                      <img
                        src={npc.portraitPath}
                        alt={npc.name}
                        style={{ width: 48, height: 58, objectFit: 'cover', objectPosition: 'top', borderRadius: 4, border: '1.5px solid var(--border-accent)', flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="row-between">
                          <strong style={{ fontSize: 13 }}>{npc.name} <span className="tiny">R{npc.rank}</span></strong>
                          <span className="badge">{npc.personality}</span>
                        </div>
                        <div className="tiny">
                          CP <strong>{npc.combatPower}</strong> · Loy <strong>{npc.loyalty}</strong> · Aff <strong>{npc.affinity}</strong> · Amb <strong>{npc.ambition}</strong>
                        </div>
                        <div className="tiny" style={{ color: 'var(--accent-strong)', marginTop: 2 }}>
                          Memory: {npc.memories[0] ?? 'None'}
                        </div>
                      </div>
                    </div>

                    {bm && (
                      <div className="row-between" style={{ padding: '4px 6px', borderRadius: 4, background: 'rgba(200,150,60,0.14)', border: '1px solid var(--border-accent)' }}>
                        <span className="badge badge-danger" style={{ gap: 3 }}>
                          {bm.icon} {bm.label}
                        </span>
                        <div className="row" style={{ gap: 4 }}>
                          <button type="button" className="btn btn-primary" style={{ fontSize: 10, padding: '2px 7px' }} onClick={() => onResolveBadge(npc.id, true)}>
                            Accept
                          </button>
                          <button type="button" className="btn" style={{ fontSize: 10, padding: '2px 7px' }} onClick={() => onResolveBadge(npc.id, false)}>
                            Dismiss
                          </button>
                        </div>
                      </div>
                    )}

                    <select
                      className="select-input"
                      style={{ fontSize: 11, padding: '4px 6px' }}
                      value={npc.job ?? ''}
                      onChange={(e) => onAssignJob(npc.id, (e.target.value || null) as OrgJobId | null)}
                    >
                      <option value="">Unassigned (Idle)</option>
                      {ORG_JOBS.map((j) => (
                        <option key={j.id} value={j.id}>[{j.group}] {j.label}</option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'council' && (
          <div className="ink-panel card-pad stack">
            <div className="row-between">
              <strong className="font-display" style={{ fontSize: 16, color: 'var(--accent-strong)' }}>
                {orgRoster.councilMotion.title}
              </strong>
              <span className="badge">
                For {orgRoster.councilMotion.votesFor} · Against {orgRoster.councilMotion.votesAgainst}
              </span>
            </div>
            <p className="muted" style={{ margin: 0 }}>{orgRoster.councilMotion.summary}</p>
            {orgRoster.councilMotion.resolved ? (
              <div className="list-row">
                <span style={{ fontSize: 13 }}>Outcome: <strong>{orgRoster.councilMotion.outcome}</strong></span>
              </div>
            ) : (
              <div className="row">
                <button type="button" className="btn btn-primary" onClick={() => onVoteCouncil('persuade')}>Persuade</button>
                <button type="button" className="btn" onClick={() => onVoteCouncil('bribe')}>Bribe (100 Stones)</button>
                <button type="button" className="btn btn-danger" onClick={() => onVoteCouncil('intimidate')}>Intimidate (-5 Loy)</button>
                <button type="button" className="btn btn-jade" onClick={() => onVoteCouncil('veto')}>Sovereign Veto</button>
              </div>
            )}
          </div>
        )}

        {tab === 'trials' && (
          <div className="stack" style={{ gap: 8 }}>
            <div className="tiny">
              {orgRoster.trialApplicants.length}{' '}
              {orgRoster.trialApplicants.length === 1 ? 'applicant awaits' : 'applicants await'} judgment at the Spirit Testing Stone.
            </div>
            {orgRoster.trialApplicants.length === 0 ? (
              <div className="muted">This season's trial is finished. Advance season for 5 new applicants.</div>
            ) : (
              orgRoster.trialApplicants.map((app) => (
                <div key={app.id} className="list-row">
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <img src={app.portraitPath} alt={app.name} style={{ width: 42, height: 50, objectFit: 'cover', objectPosition: 'top', borderRadius: 4, border: '1px solid var(--border-accent)' }} />
                    <div>
                      <div className="row" style={{ gap: 6 }}>
                        <strong style={{ fontSize: 13 }}>{app.name}</strong>
                        <span className="badge">{app.rootTier}</span>
                        <span className="badge">{app.personality}</span>
                        <span className="tiny">Talent {app.talentScore}</span>
                      </div>
                      <div className="tiny">{app.note}</div>
                    </div>
                  </div>
                  <div className="row" style={{ gap: 5 }}>
                    <button type="button" className="btn btn-primary" style={{ fontSize: 11, padding: '4px 9px' }} onClick={() => onDecideApplicant(app.id, 'core')}>
                      Admit Core
                    </button>
                    <button type="button" className="btn btn-jade" style={{ fontSize: 11, padding: '4px 9px' }} onClick={() => onDecideApplicant(app.id, 'pool')}>
                      Pool
                    </button>
                    <button type="button" className="btn" style={{ fontSize: 11, padding: '4px 9px' }} onClick={() => onDecideApplicant(app.id, 'reject')}>
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'tournament' && (
          <div className="ink-panel card-pad stack">
            <div className="row-between">
              <strong className="font-display" style={{ fontSize: 15, color: 'var(--accent-strong)' }}>
                Internal Peak Tournament
              </strong>
              {orgRoster.lastPeakChampion && <span className="badge badge-success">Champion: {orgRoster.lastPeakChampion}</span>}
            </div>
            <p className="muted" style={{ margin: 0 }}>
              Pit your Core NPCs against each other across peak brackets. The champion gains +150 CP, +10 Loyalty, and a permanent Memory Tag.
            </p>
            <button type="button" className="btn btn-primary" onClick={onRunPeakTournament}>
              <Trophy size={14} /> Hold Peak Tournament
            </button>
          </div>
        )}

        {tab === 'dungeon' && (
          <div className="stack" style={{ gap: 8 }}>
            {orgRoster.dungeonCaptives.length === 0 ? (
              <div className="muted">The Stronghold Dungeon cells are currently empty.</div>
            ) : (
              orgRoster.dungeonCaptives.map((cap) => (
                <div key={cap.id} className="list-row">
                  <div>
                    <div className="row" style={{ gap: 6 }}>
                      <strong style={{ fontSize: 13 }}>{cap.name}</strong>
                      <span className="badge">{cap.originOrg}</span>
                      <span className="tiny">Tier {cap.realmTier}</span>
                    </div>
                    <div className="tiny">{cap.intelHint} · Ransom: {cap.ransomValue} Stones</div>
                  </div>
                  <div className="row" style={{ gap: 5 }}>
                    <button type="button" className="btn" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => onDungeonAction(cap.id, 'interrogate')}>
                      Interrogate
                    </button>
                    <button type="button" className="btn btn-jade" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => onDungeonAction(cap.id, 'ransom')}>
                      Ransom
                    </button>
                    <button type="button" className="btn btn-primary" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => onDungeonAction(cap.id, 'convert')}>
                      Convert
                    </button>
                    <button type="button" className="btn btn-danger" style={{ fontSize: 11, padding: '4px 8px' }} onClick={() => onDungeonAction(cap.id, 'execute')}>
                      Execute
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
