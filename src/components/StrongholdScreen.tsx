import { PEOPLE, personRecord, type PersonId } from '../engine/people';
import { useState } from 'react';
import {
  BookOpen,
  Building2,
  Coins,
  Crown,
  Flame,
  FlaskConical,
  Hammer,
  Heart,
  Landmark,
  Lock,
  Moon,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { FACTIONS_CONFIG, getArchetype, getHallDef, getRankTitle, getRealm } from '../engine/data';
import { calcHallUpgradeCost, formatNumber } from '../engine/formulas';
import type { CraftStation, GameState, HallId, OrgArchetypeId } from '../engine/types';

interface StrongholdScreenProps {
  state: GameState;
  onJoinOrg: (rivalOrgId: string) => void;
  onFoundOrg: (name: string, archetype: OrgArchetypeId) => void;
  onPromoteRank: () => void;
  onUpgradeHall: (hallId: HallId) => void;
  onRunSeclusion: (seasons: number, stewardName: string) => void;
  onOpenAlchemy: () => void;
  onOpenFamily: () => void;
  onOpenWar: () => void;
  onOpenRoster: () => void;
  onOpenPerson: (id: PersonId) => void;
  onOpenCodex: (station: 'all' | CraftStation) => void;
}

const HALL_PINS: Array<{
  id: HallId;
  hanzi: string;
  left: string;
  top: string;
  icon: typeof Building2;
}> = [
  { id: 'meditation_pavilion', hanzi: '修炼室', left: '19%', top: '52%', icon: Sparkles },
  { id: 'scripture_library', hanzi: '藏经阁', left: '72%', top: '34%', icon: BookOpen },
  { id: 'alchemy_hall', hanzi: '炼丹房', left: '53%', top: '54%', icon: FlaskConical },
  { id: 'forging_pavilion', hanzi: '炼器阁', left: '34%', top: '28%', icon: Hammer },
  { id: 'treasury_vault', hanzi: '藏宝阁', left: '21%', top: '78%', icon: Coins },
  { id: 'mountain_array', hanzi: '护山大阵', left: '78%', top: '68%', icon: Shield },
];

export function StrongholdScreen({
  state,
  onJoinOrg,
  onFoundOrg,
  onPromoteRank,
  onUpgradeHall,
  onRunSeclusion,
  onOpenAlchemy,
  onOpenFamily,
  onOpenWar,
  onOpenRoster,
  onOpenPerson,
  onOpenCodex,
}: StrongholdScreenProps) {
  const { cultivator, stronghold } = state;
  const [selectedHall, setSelectedHall] = useState<HallId | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showSeclusion, setShowSeclusion] = useState(false);
  const [foundName, setFoundName] = useState('Azure Cloud Hall');
  const [foundArchetype, setFoundArchetype] = useState<OrgArchetypeId>('sect');
  const [seclusionSeasons, setSeclusionSeasons] = useState(4);
  const [stewardName, setStewardName] = useState(stronghold.stewardName);

  const canJoin = cultivator.age >= 13;
  const canFound = cultivator.age >= 16 && cultivator.qiPath.tierIndex >= 1 && cultivator.spiritStones >= 500;

  const isAffiliated = Boolean(stronghold.orgId && stronghold.archetype);
  const archetype = isAffiliated ? getArchetype(stronghold.archetype!) : null;
  const rankTitle = isAffiliated ? getRankTitle(stronghold.archetype, stronghold.rank) : 'Wanderer';
  const nextReq =
    isAffiliated && stronghold.rank < 10
      ? FACTIONS_CONFIG.rankRequirements.find((r) => r.rank === stronghold.rank + 1)
      : null;
  const canPromote = nextReq
    ? (cultivator.qiPath.tierIndex > nextReq.minTier ||
        (cultivator.qiPath.tierIndex === nextReq.minTier && cultivator.qiPath.subRealm >= nextReq.minSub)) &&
      cultivator.contribution >= nextReq.contributionReq
    : isAffiliated && stronghold.rank === 10 && cultivator.qiPath.tierIndex >= 5;

  const enemyRivals = FACTIONS_CONFIG.rivalOrganizations
    .filter((r) => r.id !== stronghold.orgId)
    .slice(0, 2);

  const activeHallDef = selectedHall ? getHallDef(selectedHall) : null;
  const activeHallLevel = selectedHall ? stronghold.halls[selectedHall] : 0;
  const activeHallCost = calcHallUpgradeCost(activeHallLevel);

  return (
    <section className="stronghold-stage">
      {/* LEFT / MAIN: Bamboo Elder Strip + Interactive Mountain Compound Map Pins */}
      <div className="stronghold-map-area">
        <div className="elder-strip">
          {PEOPLE.map((elder) => (
            <button key={elder.id} type="button" className="elder-card person-button" onClick={() => onOpenPerson(elder.id)}>
              <img src={`assets/portraits/${elder.portrait}.jpg`} alt="" />
              <div className="elder-name">{elder.name}</div>
              <div className="elder-icons">
                <Heart size={10} fill="currentColor" /> {personRecord(state, elder.id).trust}
              </div>
            </button>
          ))}
        </div>

        <div className="pin-canvas">
          {HALL_PINS.map((pin) => {
            const def = getHallDef(pin.id);
            const lvl = stronghold.halls[pin.id];
            const Icon = pin.icon;
            return (
              <button
                key={pin.id}
                type="button"
                className="map-pin"
                style={{ left: pin.left, top: pin.top }}
                onClick={() => (isAffiliated ? setSelectedHall(pin.id) : setShowJoinModal(true))}
              >
                <span className="map-pin-plate">
                  <Icon size={14} color="var(--border-bright)" />
                  <span>{def.name.replace(' Pavilion', '').replace(' Defense', '')}</span>
                  {isAffiliated && <span style={{ color: 'var(--border-bright)', fontSize: 11 }}>Lv.{lvl}</span>}
                </span>
                <span className="map-pin-sub">{pin.hanzi}</span>
              </button>
            );
          })}

          {/* Closed-door seclusion pin */}
          <button
            type="button"
            className="map-pin"
            style={{ left: '50%', top: '20%' }}
            onClick={() => setShowSeclusion(true)}
          >
            <span className="map-pin-plate">
              <Moon size={14} color="var(--border-bright)" />
              <span>Seclusion</span>
            </span>
            <span className="map-pin-sub">闭关室</span>
          </button>

          {/* Family & Heirs pin */}
          <button
            type="button"
            className="map-pin"
            style={{ left: '54%', top: '86%' }}
            onClick={onOpenFamily}
          >
            <span className="map-pin-plate">
              <Heart size={14} color="var(--border-bright)" />
              <span>Family & Heirs</span>
            </span>
            <span className="map-pin-sub">家眷</span>
          </button>

          {/* War & Espionage pin */}
          <button
            type="button"
            className="map-pin"
            style={{ left: '37%', top: '42%' }}
            onClick={onOpenWar}
          >
            <span className="map-pin-plate">
              <Swords size={14} color="var(--border-bright)" />
              <span>War & Spies</span>
            </span>
            <span className="map-pin-sub">宗门战</span>
          </button>

          {/* Roster, Council & Dungeon pin */}
          <button
            type="button"
            className="map-pin"
            style={{ left: '68%', top: '50%' }}
            onClick={onOpenRoster}
          >
            <span className="map-pin-plate">
              <Crown size={14} color="var(--border-bright)" />
              <span>Roster & Council</span>
            </span>
            <span className="map-pin-sub">堂口 · 地牢</span>
          </button>
        </div>
      </div>

      {/* RIGHT: Authentic Hanging Parchment Scroll (Reference Image 2) */}
      <aside className="parchment-scroll-wrap">
        <div className="scroll-roller" />
        <div className="parchment-scroll">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 42, height: 42, borderRadius: '50%', border: '2px solid var(--scroll-border)', background: 'rgba(141,113,68,0.12)' }}>
            {isAffiliated ? <Landmark size={20} color="var(--scroll-border)" /> : <Crown size={20} color="var(--scroll-border)" />}
          </div>

          <div>
            <div className="font-display" style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.2 }}>
              {isAffiliated ? stronghold.orgName : 'Wandering Cultivator'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--scroll-muted)', marginTop: 3 }}>
              {isAffiliated
                ? `${archetype?.name} · Rank ${Math.min(stronghold.rank, 10)} (${rankTitle})`
                : `Age ${cultivator.age} · Unaffiliated`}
            </div>
          </div>

          <div className="scroll-section-tag">Doctrine</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left' }}>
            <span className="font-hanzi" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1 }}>道</span>
            <div style={{ fontSize: 11, color: 'var(--scroll-muted)', lineHeight: 1.35 }}>
              {archetype ? archetype.focus : 'Seek an orthodox sect, noble clan, demonic cult, or found your own peak.'}
            </div>
          </div>

          <div className="scroll-section-tag">Standing</div>
          <div style={{ fontSize: 11, color: 'var(--scroll-ink)', lineHeight: 1.45 }}>
            <div>Contribution: <strong>{formatNumber(cultivator.contribution)}</strong></div>
            {nextReq && (
              <div style={{ color: 'var(--scroll-muted)', marginTop: 2 }}>
                Next: {getRealm(nextReq.minTier).qiName} {nextReq.minSub} & {nextReq.contributionReq} Contrib
              </div>
            )}
          </div>

          <div className="scroll-section-tag">Rival Sects</div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, width: '100%' }}>
            {enemyRivals.map((rv) => (
              <div key={rv.id} style={{ fontSize: 10, color: 'var(--scroll-muted)', maxWidth: 96 }}>
                <Flame size={16} color="#b33838" style={{ display: 'block', margin: '0 auto 2px' }} />
                {rv.name}
              </div>
            ))}
          </div>

          <div className="scroll-divider" />

          {isAffiliated ? (
            <>
              <button
                type="button"
                className="scroll-promote-btn"
                disabled={!canPromote}
                onClick={onPromoteRank}
              >
                <span className="font-hanzi" style={{ fontSize: 15 }}>晋升</span>
                <span>{stronghold.rank === 10 ? 'Ascend Ancestor' : 'Promotion'}</span>
              </button>
              <button
                type="button"
                className="scroll-secondary-btn"
                onClick={() => setShowSeclusion(true)}
              >
                Enter Seclusion
              </button>
            </>
          ) : (
            <button
              type="button"
              className="scroll-promote-btn"
              onClick={() => setShowJoinModal(true)}
            >
              <span className="font-hanzi" style={{ fontSize: 15 }}>入宗</span>
              <span>Join or Found</span>
            </button>
          )}
        </div>
        <div className="scroll-roller" />
      </aside>

      {/* Hall Upgrade Modal */}
      {selectedHall && activeHallDef && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={activeHallDef.name}>
          <div className="modal-box ink-panel-strong stack">
            <div className="row-between">
              <h2 className="section-title">
                <Building2 size={17} />
                {activeHallDef.name} (Lv {activeHallLevel} / {activeHallDef.maxLevel})
              </h2>
              <button type="button" className="icon-square-btn" onClick={() => setSelectedHall(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <p className="muted" style={{ margin: 0 }}>{activeHallDef.role}</p>
            <div className="row-between">
              <span className="tiny">
                {activeHallLevel >= activeHallDef.maxLevel
                  ? 'This hall has reached maximum mastery.'
                  : `Upgrade cost: ${formatNumber(activeHallCost)} Spirit Stones`}
              </span>
              <div className="row">
                {activeHallDef.id === 'alchemy_hall' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-jade"
                      onClick={() => {
                        setSelectedHall(null);
                        onOpenAlchemy();
                      }}
                    >
                      <FlaskConical size={14} />
                      Quick Cauldron
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setSelectedHall(null);
                        onOpenCodex('alchemy_hall');
                      }}
                    >
                      200 Pills Codex
                    </button>
                  </>
                )}
                {activeHallDef.id === 'forging_pavilion' && (
                  <button
                    type="button"
                    className="btn btn-jade"
                    onClick={() => {
                      setSelectedHall(null);
                      onOpenCodex('forging_pavilion');
                    }}
                  >
                    <Hammer size={14} />
                    Forge Gear (650+)
                  </button>
                )}
                {activeHallDef.id === 'scripture_library' && (
                  <button
                    type="button"
                    className="btn btn-jade"
                    onClick={() => {
                      setSelectedHall(null);
                      onOpenCodex('talisman_desk');
                    }}
                  >
                    <BookOpen size={14} />
                    Inscribe Talismans
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={activeHallLevel >= activeHallDef.maxLevel || cultivator.spiritStones < activeHallCost || !cultivator.alive}
                  onClick={() => {
                    onUpgradeHall(activeHallDef.id);
                    setSelectedHall(null);
                  }}
                >
                  {activeHallLevel >= activeHallDef.maxLevel ? 'Maxed' : 'Upgrade Hall'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Join or Found Organization Modal */}
      {showJoinModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Join or Found Organization">
          <div className="modal-box ink-panel-strong stack" style={{ width: 'min(760px, 100%)' }}>
            <div className="row-between">
              <h2 className="section-title">Join an Organization or Found a Peak</h2>
              <button type="button" className="icon-square-btn" onClick={() => setShowJoinModal(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            {!canJoin && (
              <div className="list-row">
                <div className="row">
                  <Lock size={15} color="var(--accent-strong)" />
                  <span className="muted">Organizations accept initiates at <strong>Age 13+</strong>. Advance seasons in Sanctuary.</span>
                </div>
              </div>
            )}
            <div className="grid-2">
              {FACTIONS_CONFIG.rivalOrganizations.map((org) => {
                const karmaOk = cultivator.karma >= org.joinMinKarma && cultivator.karma <= org.joinMaxKarma;
                const current = org.id === stronghold.orgId;
                const eligible = canJoin && karmaOk && cultivator.alive && !current;
                return (
                  <div key={org.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                    <div className="row-between">
                      <strong className="font-display" style={{ fontSize: 13 }}>{org.name}</strong>
                      <span className={`badge ${org.alignment === 'demonic' ? 'badge-danger' : org.alignment === 'righteous' ? 'badge-success' : ''}`}>
                        {org.alignment}
                      </span>
                    </div>
                    <div className="tiny">Leader: {org.leader} · Tier {org.regionTier}</div>
                    <div className="tiny">{org.focus}</div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!eligible}
                      onClick={() => {
                        if (stronghold.orgId && !window.confirm('Switch organizations? This replaces your current rank, halls and vault.')) return;
                        onJoinOrg(org.id);
                        setShowJoinModal(false);
                      }}
                    >
                      {current ? 'Current organization' : 'Join as R1'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="divider" />
            <div className="stack" style={{ gap: 8 }}>
              <div className="row-between">
                <strong className="font-display" style={{ color: 'var(--accent-strong)' }}>Found Independent Stronghold</strong>
                <span className="tiny">Age 16+ · Foundation Est. · 500 Stones</span>
              </div>
              <div className="grid-3">
                <input className="text-input" value={foundName} onChange={(e) => setFoundName(e.target.value)} />
                <select className="select-input" value={foundArchetype} onChange={(e) => setFoundArchetype(e.target.value as OrgArchetypeId)}>
                  {FACTIONS_CONFIG.archetypes.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({a.hanzi})</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canFound || !foundName.trim() || !cultivator.alive}
                  onClick={() => {
                    if (stronghold.orgId && !window.confirm('Found this organization? This replaces your current rank, halls and vault.')) return;
                    onFoundOrg(foundName, foundArchetype);
                    setShowJoinModal(false);
                  }}
                >
                  Establish (500)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Seclusion Modal */}
      {showSeclusion && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Closed-Door Seclusion">
          <div className="modal-box ink-panel-strong stack">
            <div className="row-between">
              <h2 className="section-title"><Moon size={16} /> Closed-Door Seclusion</h2>
              <button type="button" className="icon-square-btn" onClick={() => setShowSeclusion(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              {state.upperRealm.unlocked ? 'After ascension, use the season review in the Sanctuary or Upper Realm.' :
                'Each secluded season spends your remaining actions on training and credits up to 600 seconds of passive Qi. Seclusion accepts the default dilemma choice and pauses when a promise is due.'}
            </p>
            <div>
              <label className="field-label" htmlFor="steward-input">Steward Name</label>
              <input id="steward-input" className="text-input" value={stewardName} onChange={(e) => setStewardName(e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="secl-range">
                Duration: {seclusionSeasons} Season(s) ({(seclusionSeasons / 4).toFixed(2)} Year(s))
              </label>
              <input
                id="secl-range"
                type="range"
                min={1}
                max={16}
                value={seclusionSeasons}
                onChange={(e) => setSeclusionSeasons(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={state.upperRealm.unlocked}
              onClick={() => {
                onRunSeclusion(seclusionSeasons, stewardName);
                setShowSeclusion(false);
              }}
            >
              Enter Seclusion ({seclusionSeasons} Seasons)
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
