import { CrossingsPanel, VoyagingNotice, type CrossingTab } from './CrossingsPanel';
import { CelestialLegacy, OuterProvince } from './CampaignPanels';
import type { CampaignAction } from '../engine/campaign';
import { CourtPanel, VoidPanel } from './FrontierPanels';
import type { FrontierAction } from '../engine/frontier';
import { UpperSeasonReview } from './UpperSeasonReview';
import { crossingBlocker, crossingsState, BROKEN_SEA, REALM_BORDERLANDS, CHAOS_VOID, HEAVENLY_COURT, NINE_STARS, PORT_NAMES, ROUTES, routeDestination, type RouteId, type CrossingAction } from '../engine/crossings';
import { ProvincePanel } from './ProvincePanel';
import { FIRST_DOMAIN, type ProvinceAction } from '../engine/province';
import { calcControlledRegionsCount } from '../engine/system9';
import { useState } from 'react';
import {
  Cloud,
  Compass,
  Crown,
  Flame,
  Globe,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { COMPANIONS } from '../engine/data';
import { formatNumber } from '../engine/formulas';
import {
  ASCENSION_ALTAR_COST,
  DAO_LAW_LIST,
  UPPER_DOMAINS,
  calcUpperCombatPower,
  getUpperRealmDef,
  upperRealmLabel,
  upperBreakthroughCost,
  numberedUpperStage,
  upperBreakthroughBlocker,
} from '../engine/system10';
import type { DaoLawId, GameState, UpperFactionMode } from '../engine/types';

interface UpperRealmModalProps {
  state: GameState;
  onClose: () => void;
  onCampaignAction: (action: CampaignAction) => void;
  onFrontierAction: (action: FrontierAction) => void;
  onCrossingAction: (action: CrossingAction) => void;
  onProvinceAction: (action: ProvinceAction) => void;
  onAdvanceSeason: (season: number) => void;
  onResolveDilemma: (choice: number) => void;
  onMineCrystals: () => void;
  onIssueEdict: (id: string) => void;
  onBuildAltar: () => void;
  onShatterVoid: (spouseId: string | null, spiritBeast: string, heirName: string) => void;
  onCultivateUpper: (lawId: DaoLawId) => void;
  onUpperBreakthrough: () => void;
  onConvertFaith: (amount: number) => void;
  onBurnFaithForDao: () => void;
  onSetFaction: (mode: UpperFactionMode, name?: string) => void;
  onSendWhisper: (realmId: string, directive: 'expand' | 'fortify' | 'alliance') => void;
  onBestowRelic: (realmId: string, tier: 'heaven' | 'immortal') => void;
  onBlessBloodline: (realmId: string) => void;
  onDescendAvatar: (realmId: string) => void;
  onTriggerReunion: () => void;
  onChallengeKing: (kingId: string) => void;
}

type UpperTab = 'celestial' | 'crossings' | 'province' | 'path' | 'domains' | 'mirror' | 'reunions';

export function UpperRealmModal({
  state,
  onClose,
  onCampaignAction,
  onFrontierAction,
  onCrossingAction,
  onProvinceAction,
  onAdvanceSeason,
  onResolveDilemma,
  onMineCrystals,
  onIssueEdict,
  onBuildAltar,
  onShatterVoid,
  onCultivateUpper,
  onUpperBreakthrough,
  onConvertFaith,
  onBurnFaithForDao,
  onSetFaction,
  onSendWhisper,
  onBestowRelic,
  onBlessBloodline,
  onDescendAvatar,
  onTriggerReunion,
  onChallengeKing,
}: UpperRealmModalProps) {
  const [crossingTab, setCrossingTab] = useState<CrossingTab>('routes');
  const [tab, setTab] = useState<UpperTab>('province');
  const [selectedLaw, setSelectedLaw] = useState<DaoLawId>('sword');
  const [spiritBeast, setSpiritBeast] = useState('Azure Qilin Cub');
  const [heirName, setHeirName] = useState(state.relationships.heirs[0]?.name ?? 'Lin Feng');
  const [dynastyName, setDynastyName] = useState(`${state.cultivator.name} Immortal Dynasty`);
  const [whisperDir, setWhisperDir] = useState<'expand' | 'fortify' | 'alliance'>('expand');

  const { upperRealm: ur, cultivator, stronghold, relationships } = state;
  const realmDef = getUpperRealmDef(ur.immortalRealm);
  const crossing = crossingsState(state);
  const expedition = ur.frontier?.expedition;
  const observatoryBlocked = crossingBlocker(state, { type: 'calibrate' });
  const gateOpen = cultivator.alive && cultivator.qiPath.tierIndex === 6 && cultivator.qiPath.subRealm === 10 && cultivator.qiPath.mastered;
  const breakthroughBlocker = upperBreakthroughBlocker(state);
  const breakthroughCost = upperBreakthroughCost(ur);
  const upperCP = calcUpperCombatPower(state);
  const spouseId = relationships.spouseId;
  const spouseDef = spouseId ? COMPANIONS.find((c) => c.id === spouseId) : null;
  const activeDomain = UPPER_DOMAINS.find((d) => d.id === ur.domain)!;
  const hasCanglanHoldings = calcControlledRegionsCount(state) > 0;
  const canTrain = cultivator.alive && state.calendar.actionsRemaining > 0;
  const ownedRealms = ur.ownedLowerRealms.filter((r) => r.ownedByPlayer);
  const totalFaithRate = ownedRealms.reduce((s, r) => s + r.faithPerSeason, 0);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Upper Immortal Realm">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(900px, 100%)', maxHeight: '92vh' }}>
        <div className="row-between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <h2 className="section-title" style={{ flexWrap: 'wrap' }}>
              <Cloud size={17} />
              {ur.unlocked ? 'Upper Immortal Realm' : 'Heavenly Gate'} <span className="font-hanzi tiny" style={{ whiteSpace: 'nowrap' }}>仙界</span>
            </h2>
            <div className="tiny">
              {ur.unlocked
                ? `${upperRealmLabel(ur)} · CP ${(upperCP / 1_000_000).toFixed(2)}M · Crystals: ${formatNumber(ur.immortalCrystals)} · Faith: ${formatNumber(ur.incenseFaith)}`
                : 'Reach final mastery at Immortal Ascension 10 to open the Heavenly Gate.'}
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {/* PRE-ASCENSION PREP */}
        {!ur.unlocked ? (
          <div className="stack" style={{ gap: 10 }}>
            <div className="ink-panel card-pad stack" style={{ gap: 8 }}>
              <strong className="font-display" style={{ fontSize: 15, color: 'var(--accent-strong)' }}>
                Optional preparation · Ascension Altar <span className="font-hanzi tiny">飞升祭坛</span>
              </strong>
              <div className="tiny">
                Requires <strong>Immortal Ascension (Realm 7)</strong> (yours: Tier {cultivator.qiPath.tierIndex + 1}) and{' '}
                <strong>{ASCENSION_ALTAR_COST.toLocaleString()} Org Vault Stones</strong> (yours: {formatNumber(stronghold.vaultStones)}). Grants three Emergency Edicts on crossing.
              </div>
              <div className="row-between">
                <span className={`badge ${ur.altarBuilt ? 'badge-success' : ''}`}>
                  {ur.altarBuilt ? 'Altar Built' : 'Not Constructed'}
                </span>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={ur.altarBuilt || cultivator.qiPath.tierIndex < 6 || stronghold.vaultStones < ASCENSION_ALTAR_COST}
                  onClick={onBuildAltar}
                >
                  {ur.altarBuilt ? 'Completed' : 'Build Ascension Altar'}
                </button>
              </div>
            </div>

            <div className="ink-panel card-pad stack" style={{ gap: 8 }}>
              <strong className="font-display" style={{ fontSize: 15, color: 'var(--accent-strong)' }}>
                Choose who crosses the Heavenly Gate
              </strong>
              <div className="grid-2" style={{ gap: 8 }}>
                <div>
                  <label className="field-label">Spirit Beast Companion</label>
                  <select className="select-input" value={spiritBeast} onChange={(e) => setSpiritBeast(e.target.value)}>
                    <option value="Azure Qilin Cub">Azure Qilin Cub</option>
                    <option value="Nine-Tailed Fox">Nine-Tailed Fox</option>
                    <option value="Frost-Jade Phoenix">Frost-Jade Phoenix</option>
                    <option value="Void-Swallowing Turtle">Void-Swallowing Turtle</option>
                  </select>
                </div>
                {hasCanglanHoldings && <div>
                  <label className="field-label" htmlFor="gate-heir">Designated Canglan Heir</label>
                  <input
                    className="text-input"
                    id="gate-heir"
                    value={heirName}
                    onChange={(e) => setHeirName(e.target.value)}
                    placeholder="Heir governing Canglan..."
                  />
                </div>}
              </div>
              {!hasCanglanHoldings && <div className="tiny">You’ll ascend as an independent cultivator without a Canglan charter.</div>}
              <div className="tiny">
                Primary Spouse: <strong>{spouseDef ? spouseDef.name : 'Ascending Solo'}</strong> · Natal Artifact:{' '}
                <strong>{state.natalArtifact ? state.natalArtifact.id : 'None bound'}</strong> · Emergency Edicts Sealed: <strong>{ur.altarBuilt ? 3 : 0}</strong>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!gateOpen}
                onClick={() => onShatterVoid(spouseId, spiritBeast, heirName)}
              >
                <Zap size={14} /> Cross the Heavenly Gate
              </button>
            </div>
          </div>
        ) : (
          /* POST-ASCENSION 4-TAB VIEW */
          <>
            <div className="tab-bar" style={{ margin: 0 }}>
              <button className={`tab-btn ${tab === 'province' ? 'active' : ''}`} onClick={() => setTab('province')}>Harbors</button>
              <button className={`tab-btn ${tab === 'crossings' ? 'active' : ''}`} onClick={() => setTab('crossings')}>Crossings</button>
              <button type="button" className={`tab-btn ${tab === 'path' ? 'active' : ''}`} onClick={() => setTab('path')}>
                <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Immortal Path
              </button>
              <button type="button" className={`tab-btn ${tab === 'domains' ? 'active' : ''}`} onClick={() => setTab('domains')}>
                <Compass size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Six domains
              </button>
              <button className={`tab-btn ${tab === 'celestial' ? 'active' : ''}`} onClick={() => setTab('celestial')}>Celestial Legacy</button>
              <button type="button" className={`tab-btn ${tab === 'mirror' ? 'active' : ''}`} onClick={() => setTab('mirror')}>
                <Globe size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Lower-Realm Mirror ({ownedRealms.length})
              </button>
              <button type="button" className={`tab-btn ${tab === 'reunions' ? 'active' : ''}`} onClick={() => setTab('reunions')}>
                <Users size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Reunions & Proxy Wars
              </button>
            </div>

            <VoyagingNotice state={state} />
            {tab === 'province' && !crossing.voyage && (
              <div className="stack">
                {ur.domain === FIRST_DOMAIN && <ProvincePanel state={state} onAction={onProvinceAction} />}
                {ur.domain === NINE_STARS && <>
                  <div className="province-illustration nine-stars-illustration">
                    <div><h3>Nine Stars Immortal Continent</h3>
                    <p>Skyships dock beneath the observatory at Starfall Harbor.</p></div>
                  </div>
                  <div className="crossings-grid">
                    <section className="ink-panel card-pad stack">
                      <h3>Starfall Observatory</h3>
                      <p>Calibrate the beacon each season to refine Space Dao and earn 80 Faith.</p>
                      <button className="btn btn-jade" disabled={!!observatoryBlocked}
                        onClick={() => onCrossingAction({ type: 'calibrate' })}>Calibrate beacon · 1 action</button>
                      {observatoryBlocked && <span className="tiny">{observatoryBlocked}</span>}
                    </section>
                    <section className="ink-panel card-pad stack">
                      <h3>Lantern Market</h3>
                      <p>Deliver Azure medicines here or load celestial charts for the return voyage.</p>
                      <button className="btn" onClick={() => { setTab('crossings'); setCrossingTab('routes'); }}>Manage freight</button>
                    </section>
                  </div>
                </>}
                {ur.domain === HEAVENLY_COURT && <CourtPanel state={state} onAction={onFrontierAction} />}
                {ur.domain === CHAOS_VOID && <VoidPanel state={state} onAction={onFrontierAction} />}
                {(ur.domain === BROKEN_SEA || ur.domain === REALM_BORDERLANDS) &&
                  <OuterProvince state={state} onAction={onCampaignAction} />}
                <button className="btn btn-primary" onClick={() => setTab('crossings')}>Open sky routes</button>
              </div>
            )}
            {tab === 'crossings' && <CrossingsPanel state={state} tab={crossingTab}
              onTab={setCrossingTab} onAction={onCrossingAction} />}
            {tab === 'celestial' && <CelestialLegacy state={state} onAction={onCampaignAction} />}
            {tab === 'path' && (
              <div className="stack" style={{ gap: 10, maxHeight: '56vh', overflowY: 'auto', paddingRight: 4 }}>
                <div className="ink-panel card-pad stack" style={{ gap: 8 }}>
                  <div className="row-between">
                    <strong className="font-display" style={{ fontSize: 15, color: 'var(--accent-strong)' }}>
                      {upperRealmLabel(ur)} <span className="font-hanzi tiny">{realmDef.hanzi}</span>
                    </strong>
                    <span className="badge badge-success">
                      Immortal Qi: {(ur.immortalQi / 1_000_000).toFixed(1)}M / {(breakthroughCost / 1_000_000).toFixed(1)}M
                    </span>
                  </div>
                  <progress className="immortal-progress"
                    aria-label={upperRealmLabel(ur)} max={10} value={numberedUpperStage(ur)} />
                  {breakthroughBlocker && <p className="tiny">{breakthroughBlocker}</p>}
                  <div className="tiny">
                    {state.calendar.actionsRemaining} seasonal actions · Domain: <strong>{activeDomain.name}</strong> · Faith Income: <strong>+{formatNumber(totalFaithRate)}/szn</strong>
                    {ur.daoBoostSeasons > 0 ? ` · Dao Boost Active (${ur.daoBoostSeasons} szn)` : ''}
                    {ur.backlashYears > 0 ? ` · Backlash (-10% Qi, ${ur.backlashYears} yr)` : ''}
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <select className="select-input" style={{ width: 210 }} value={selectedLaw} onChange={(e) => setSelectedLaw(e.target.value as DaoLawId)}>
                      {DAO_LAW_LIST.map((l) => (
                        <option key={l.id} value={l.id}>{l.label} ({l.hanzi}) — Lv.{ur.daoLaws[l.id]}</option>
                      ))}
                    </select>
                    <button type="button" className="btn btn-jade" disabled={!canTrain} onClick={() => onCultivateUpper(selectedLaw)}>
                      <Sparkles size={13} /> Cultivate · 1 action
                    </button>
                    <button type="button" className="btn" disabled={!canTrain || !!crossing.voyage || !!expedition} onClick={onMineCrystals}>Mine crystals · 1 action</button>
                    <button type="button" className="btn btn-primary" disabled={ur.immortalQi < breakthroughCost || !!breakthroughBlocker} onClick={onUpperBreakthrough}>
                      <Zap size={13} /> Breakthrough
                    </button>
                  </div>
                </div>

                {/* Dao Laws Grid */}
                <div className="grid-3" style={{ gap: 8 }}>
                  {DAO_LAW_LIST.map((l) => (
                    <div key={l.id} className="ink-panel card-pad" style={{ padding: 10 }}>
                      <div className="row-between">
                        <strong style={{ fontSize: 12 }}>{l.label}</strong>
                        <span className="badge">Lv.{ur.daoLaws[l.id]}</span>
                      </div>
                      <div className="tiny" style={{ marginTop: 2 }}>{l.bonus}</div>
                    </div>
                  ))}
                </div>

                {/* Dual Economy Controls */}
                <div className="ink-panel card-pad row-between" style={{ padding: 12 }}>
                  <div className="tiny">
                    <strong>Incense Faith:</strong> {formatNumber(ur.incenseFaith)} · <strong>Immortal Crystals:</strong> {formatNumber(ur.immortalCrystals)}
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button type="button" className="btn" disabled={ur.incenseFaith < 100} onClick={() => onConvertFaith(100)}>
                      100 Faith → 10 Crystals
                    </button>
                    <button type="button" className="btn btn-jade" disabled={ur.incenseFaith < 200} onClick={onBurnFaithForDao}>
                      <Flame size={12} /> 200 Faith (+25% Dao)
                    </button>
                  </div>
                </div>

                {/* Upper Faction Mode */}
                <div className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                  <strong style={{ fontSize: 13, color: 'var(--accent-strong)' }}>
                    Faction Status: {ur.factionName}
                  </strong>
                  <div className="row" style={{ gap: 6 }}>
                    <button type="button" className="btn" onClick={() => onSetFaction('loose')}>Loose Immortal</button>
                    <button type="button" className="btn btn-jade" onClick={() => onSetFaction('super_sect')}>Join Super-Sect</button>
                    <input className="text-input" style={{ width: 200 }} value={dynastyName} onChange={(e) => setDynastyName(e.target.value)} />
                    <button type="button" className="btn btn-primary" disabled={ur.immortalRealm < 10} onClick={() => onSetFaction('immortal_dynasty', dynastyName)}>
                      <Crown size={12} /> Found Dynasty (T10+)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {tab === 'domains' && (
              <div className="grid-2" style={{ gap: 10 }}>
                {UPPER_DOMAINS.map((d) => {
                  const active = ur.domain === d.id;
                  return (
                    <div key={d.id} className="ink-panel card-pad stack" style={{ gap: 6 }}>
                      <div className="row-between">
                        <strong className="font-display" style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
                          {d.name} <span className="font-hanzi tiny">{d.hanzi}</span>
                        </strong>
                        {active && <span className="badge badge-success">Current</span>}
                      </div>
                      <div className="tiny">{d.role}</div>
                      <div className="tiny" style={{ color: 'var(--text-main)' }}>Key: {d.resources}</div>
                      {active ? (
                        <button type="button" className="btn" disabled={!!crossing.voyage}
                          onClick={() => setTab('province')}>Open {PORT_NAMES[d.id]}</button>
                      ) : (
                        <button type="button" className="btn btn-primary" disabled={!!crossing.voyage || !!expedition}
                          onClick={() => { setCrossingTab('routes'); setTab('crossings'); }}>
                          {(Object.keys(ROUTES) as RouteId[]).some(route => routeDestination(route, crossing.port) === d.id)
                            ? 'Plan a skyship route' : 'Find a connecting route'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {(tab === 'province' || tab === 'crossings' || tab === 'path' || tab === 'celestial') &&
              <UpperSeasonReview state={state} onAdvanceSeason={onAdvanceSeason} onResolveDilemma={onResolveDilemma} />}
            {tab === 'mirror' && (
              <div className="stack" style={{ gap: 8, maxHeight: '56vh', overflowY: 'auto', paddingRight: 4 }}>
                <div className="row" style={{ gap: 6 }}>
                  <span className="tiny">Whisper Directive:</span>
                  <select className="select-input" style={{ width: 170 }} value={whisperDir} onChange={(e) => setWhisperDir(e.target.value as 'expand' | 'fortify' | 'alliance')}>
                    <option value="expand">Expand Region</option>
                    <option value="fortify">Fortify Array</option>
                    <option value="alliance">Seek Alliance</option>
                  </select>
                  <span className="tiny">
                    Avatar CD: <strong>{ur.avatarCooldownYears} yr</strong> · Edicts Left: <strong>{ur.emergencyEdictsRemaining}</strong>
                  </span>
                </div>

                {ownedRealms.length === 0 &&
                  <p className="tiny">You have no Lower-Realm holdings. Defeat a rival immortal king to claim a charter.</p>}
                {ownedRealms.map((charter) => (
                  <div key={charter.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                    <div className="row-between">
                      <strong style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
                        {charter.name} <span className="font-hanzi tiny">{charter.hanzi}</span>
                      </strong>
                      <div className="row" style={{ gap: 5 }}>
                        <span className="badge badge-success">Faith +{charter.faithPerSeason}/szn</span>
                        {charter.underProxyAttackBy && <span className="badge badge-danger">Under Proxy Attack!</span>}
                      </div>
                    </div>
                    <div className="tiny">
                      Heir: <strong>{charter.heirName}</strong> · Regions: <strong>{charter.controlledRegions}/5</strong> · Vassals: <strong>{charter.vassalCount}</strong> · Prestige: <strong>{charter.ancestralPrestige}</strong>
                      {charter.bloodlineBlessingYears > 0 ? ` · Bloodline Blessed (${charter.bloodlineBlessingYears} yr)` : ''}
                    </div>
                    <div className="row" style={{ gap: 6 }}>
                      <button type="button" className="btn" disabled={charter.whisperUsedThisYear || ur.immortalCrystals < 20} onClick={() => onSendWhisper(charter.id, whisperDir)}>
                        Whisper (20)
                      </button>
                      <button type="button" className="btn btn-jade" disabled={charter.relicUsedThisSeason || ur.immortalCrystals < 80} onClick={() => onBestowRelic(charter.id, 'heaven')}>
                        Heaven Relic (80)
                      </button>
                      <button type="button" className="btn btn-jade" disabled={charter.relicUsedThisSeason || ur.immortalCrystals < 300} onClick={() => onBestowRelic(charter.id, 'immortal')}>
                        Immortal Relic (300)
                      </button>
                      <button type="button" className="btn" disabled={ur.immortalCrystals < 250} onClick={() => onBlessBloodline(charter.id)}>
                        Bless Bloodline (250)
                      </button>
                      {charter.underProxyAttackBy && (
                        <button className="btn btn-primary" disabled={!cultivator.alive || ur.emergencyEdictsRemaining <= 0}
                          onClick={() => onIssueEdict(charter.id)}>Repel proxy attack · 1 edict</button>
                      )}
                      <button type="button" className="btn btn-danger" disabled={ur.avatarCooldownYears > 0 || ur.immortalCrystals < 1000} onClick={() => onDescendAvatar(charter.id)}>
                        <Shield size={12} /> Descend Avatar (1,000)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'reunions' && (
              <div className="stack" style={{ gap: 10, maxHeight: '56vh', overflowY: 'auto', paddingRight: 4 }}>
                <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
                  <div className="row-between">
                    <strong style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
                      Azure Cloud Ascension Pool Reunions ({ur.ascendedReunions.length})
                    </strong>
                    <button type="button" className="btn btn-jade" style={{ fontSize: 11, padding: '4px 10px' }} onClick={onTriggerReunion}>
                      Receive Ascended Elder
                    </button>
                  </div>
                  {ur.ascendedReunions.length === 0 ? (
                    <div className="tiny">No Canglan descendants have ascended yet. Invite one from the Ascension Pool above.</div>
                  ) : (
                    <div className="grid-2" style={{ gap: 6 }}>
                      {ur.ascendedReunions.map((e) => (
                        <div key={e.id} className="list-row" style={{ padding: '6px 8px' }}>
                          <div>
                            <strong style={{ fontSize: 12 }}>{e.name}</strong> <span className="badge">{e.role}</span>
                            <div className="tiny">CP {(e.combatPower / 1_000_000).toFixed(2)}M · Y{e.ascendedYear}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
                  <strong style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
                    Rival Immortal Kings & Lower-Realm Charters
                  </strong>
                  <div className="stack" style={{ gap: 6 }}>
                    {ur.rivalKings.map((king) => (
                      <div key={king.id} className="list-row">
                        <div>
                          <div className="row" style={{ gap: 6 }}>
                            <strong style={{ fontSize: 13 }}>{king.name}</strong>
                            <span className={`badge ${king.defeated ? 'badge-success' : 'badge-danger'}`}>
                              {king.defeated ? 'Conquered' : `CP ${(king.combatPower / 1_000_000).toFixed(1)}M`}
                            </span>
                          </div>
                          <div className="tiny">{king.title} · Charter: <strong>{king.charterId}</strong> · {king.lastAction}</div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={king.defeated}
                          onClick={() => onChallengeKing(king.id)}
                        >
                          <Swords size={12} /> {king.defeated ? 'Seized' : 'Challenge King'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
