import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Crown, Feather, MapPin, Navigation, Newspaper, Search, Sparkles, X } from 'lucide-react';
import { formatNumber } from '../engine/formulas';
import { FLYING_SWORD_COST, MOUNT_COSTS, getRegionTravelActionCost } from '../engine/system9';
import { WORLD_REGIONS, getRegionalHegemon } from '../engine/world';
import type { AlignmentBand, GameState, GazetteEntry, OrgArchetypeId, RegionId } from '../engine/types';

interface WorldMapModalProps {
  state: GameState;
  onClose: () => void;
  onTravel: (region: RegionId, useVoidTalisman: boolean) => void;
  onUpgradeTravel: (kind: 'mount' | 'flying_sword') => void;
  onResolveEncounter: (choice: 'primary' | 'secondary' | 'tertiary') => void;
}

const PAGE_SIZE = 16;

export function WorldMapModal({
  state,
  onClose,
  onTravel,
  onUpgradeTravel,
  onResolveEncounter,
}: WorldMapModalProps) {
  const [tab, setTab] = useState<'map' | 'gazette'>('map');
  const [selectedRegion, setSelectedRegion] = useState<RegionId>('central');
  const [search, setSearch] = useState('');
  const [archFilter, setArchFilter] = useState<'all' | OrgArchetypeId>('all');
  const [alignFilter, setAlignFilter] = useState<'all' | AlignmentBand>('all');
  const [tierFilter, setTierFilter] = useState<number>(0);
  const [page, setPage] = useState(0);

  const [gzRegion, setGzRegion] = useState<'all' | RegionId>('all');
  const [gzKind, setGzKind] = useState<'all' | GazetteEntry['kind']>('all');

  const regionDef = WORLD_REGIONS.find((r) => r.id === selectedRegion)!;
  const hegemon = getRegionalHegemon(state.worldOrgs, selectedRegion);
  const activeTotal = state.worldOrgs.filter((o) => o.active).length;
  const currentRegionDef = WORLD_REGIONS.find((r) => r.id === state.travel.currentRegion);
  const travelCost = getRegionTravelActionCost(
    state.travel.currentRegion,
    selectedRegion,
    state.travel,
    state.cultivator.qiPath.tierIndex,
    false,
  );
  const nextMountTier =
    state.travel.mountTier === 'None'
      ? 'Mortal'
      : state.travel.mountTier === 'Mortal'
        ? 'Earth'
        : state.travel.mountTier === 'Earth'
          ? 'Heaven'
          : null;
  const activeEncounter = state.travel.activeEncounter;

  const regionalOrgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.worldOrgs
      .filter((o) => {
        if (!o.active || o.region !== selectedRegion) return false;
        if (archFilter !== 'all' && o.archetype !== archFilter) return false;
        if (alignFilter !== 'all' && o.alignment !== alignFilter) return false;
        if (tierFilter > 0 && o.prestigeTier !== tierFilter) return false;
        if (q && !o.name.toLowerCase().includes(q) && !o.leaderName.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.power - a.power);
  }, [state.worldOrgs, selectedRegion, archFilter, alignFilter, tierFilter, search]);

  const totalPages = Math.max(1, Math.ceil(regionalOrgs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageOrgs = regionalOrgs.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const filteredGazette = useMemo(() => {
    return state.gazette.filter((g) => {
      if (gzRegion !== 'all' && g.region !== gzRegion) return false;
      if (gzKind !== 'all' && g.kind !== gzKind) return false;
      return true;
    });
  }, [state.gazette, gzRegion, gzKind]);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="5-Region World Map">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(920px, 100%)', maxHeight: '92vh' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Compass size={17} />
              5-Region Realm of Canglan ({activeTotal} / 200 Active Orgs)
            </h2>
            <div className="tiny">Autonomous organizations earn Vault Stones, auto-upgrade Halls Lv.1–5, wage wars, and succeed fallen leaders each season.</div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="tab-bar" style={{ margin: 0 }}>
          <button type="button" className={`tab-btn ${tab === 'map' ? 'active' : ''}`} onClick={() => setTab('map')}>
            <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            5-Region Map & Directory
          </button>
          <button type="button" className={`tab-btn ${tab === 'gazette' ? 'active' : ''}`} onClick={() => setTab('gazette')}>
            <Newspaper size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Jianghu Gazette ({state.gazette.length})
          </button>
        </div>

        {tab === 'map' && (
          <div className="stack" style={{ gap: 10 }}>
            {/* Current Travel Status & Upgrades */}
            <div className="ink-panel card-pad row-between" style={{ padding: '8px 12px', gap: 8 }}>
              <div className="row" style={{ gap: 6 }}>
                <span className="badge badge-success">
                  <Navigation size={11} /> Here: {currentRegionDef?.name.split(' ')[0]}
                </span>
                <span className="badge">Mount: {state.travel.mountTier}</span>
                <span className="badge">
                  <Feather size={11} /> Sword: {state.travel.hasFlyingSword ? 'Ready (Instant)' : 'Locked'}
                </span>
              </div>
              <div className="row" style={{ gap: 6 }}>
                {nextMountTier && (
                  <button
                    type="button"
                    className="btn"
                    style={{ fontSize: 11, padding: '4px 8px' }}
                    disabled={state.cultivator.spiritStones < MOUNT_COSTS[nextMountTier]}
                    onClick={() => onUpgradeTravel('mount')}
                  >
                    Mount: {nextMountTier} ({MOUNT_COSTS[nextMountTier]})
                  </button>
                )}
                {!state.travel.hasFlyingSword && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ fontSize: 11, padding: '4px 8px' }}
                    disabled={state.cultivator.qiPath.tierIndex < 2 || state.cultivator.spiritStones < FLYING_SWORD_COST}
                    onClick={() => onUpgradeTravel('flying_sword')}
                  >
                    Flying Sword ({FLYING_SWORD_COST})
                  </button>
                )}
              </div>
            </div>

            {/* Road Encounter Resolution Panel */}
            {activeEncounter && (
              <div
                className="ink-panel card-pad stack"
                style={{
                  gap: 6,
                  padding: 12,
                  borderColor: 'var(--border-bright)',
                  background: 'rgba(32, 62, 52, 0.72)',
                }}
              >
                <div className="row-between">
                  <strong style={{ fontSize: 13, color: 'var(--accent-strong)', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Sparkles size={14} /> Road Encounter: {activeEncounter.title}
                  </strong>
                  <span className="badge">{activeEncounter.region}</span>
                </div>
                <div className="tiny" style={{ color: 'var(--text-main)' }}>{activeEncounter.description}</div>
                <div className="row" style={{ gap: 6 }}>
                  {activeEncounter.kind === 'hidden_cave' && (
                    <button type="button" className="btn btn-primary" onClick={() => onResolveEncounter('primary')}>
                      Explore Cave & Claim Loot
                    </button>
                  )}
                  {activeEncounter.kind === 'wounded_elder' && (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => onResolveEncounter('primary')}>
                        Heal with Pill (+Karma, Favor)
                      </button>
                      <button type="button" className="btn btn-danger" onClick={() => onResolveEncounter('secondary')}>
                        Finish Off & Loot (+420 Stones)
                      </button>
                    </>
                  )}
                  {activeEncounter.kind === 'bandit_ambush' && (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => onResolveEncounter('primary')}>
                        Fight Raiders (Disciples Assist)
                      </button>
                      <button type="button" className="btn" onClick={() => onResolveEncounter('secondary')}>
                        Pay Toll (80 Stones)
                      </button>
                      <button type="button" className="btn btn-jade" onClick={() => onResolveEncounter('tertiary')}>
                        Intimidate (Renown)
                      </button>
                    </>
                  )}
                  {activeEncounter.kind === 'wandering_master' && (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => onResolveEncounter('primary')}>
                        Spar Sword Saint (+Skill/Qi)
                      </button>
                      <button type="button" className="btn" onClick={() => onResolveEncounter('secondary')}>
                        Buy Relic ({activeEncounter.relicPrice} Stones)
                      </button>
                      <button type="button" className="btn btn-jade" onClick={() => onResolveEncounter('tertiary')}>
                        Recruit {activeEncounter.prodigyName}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Interactive 5-Region Painted Map Stage */}
            <div
              className="world-map-stage"
              style={{
                backgroundImage: `linear-gradient(180deg, rgba(10,22,20,0.45), rgba(10,22,20,0.65)), url('assets/panoramas/sanctuary.jpg')`,
              }}
            >
              {WORLD_REGIONS.map((reg) => {
                const count = state.worldOrgs.filter((o) => o.active && o.region === reg.id).length;
                const active = selectedRegion === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    className={`map-pin world-region-pin ${reg.id === 'central' ? 'world-region-central' : ''}`}
                    style={{ left: reg.left, top: reg.top }}
                    onClick={() => { setSelectedRegion(reg.id); setPage(0); }}
                  >
                    <span
                      className="map-pin-plate"
                      style={{
                        borderColor: active ? '#fff0b8' : undefined,
                        background: active ? 'var(--jade-btn)' : undefined,
                        fontSize: 11,
                        padding: '4px 10px',
                      }}
                    >
                      <MapPin size={12} color="var(--border-bright)" />
                      <span>{reg.name.split(' ')[0]} ({count})</span>
                    </span>
                    <span className="map-pin-sub">{reg.hanzi}</span>
                  </button>
                );
              })}
            </div>

            {/* Regional Hegemon Banner */}
            <div className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
              <div className="row-between">
                <div>
                  <strong className="font-display" style={{ fontSize: 15, color: 'var(--accent-strong)' }}>
                    {regionDef.name} <span className="font-hanzi tiny">{regionDef.hanzi}</span>
                  </strong>
                  <div className="tiny">{regionDef.climate}</div>
                </div>
                {hegemon && (
                  <span className="badge badge-success" style={{ gap: 4 }}>
                    <Crown size={11} />
                    Hegemon: {hegemon.name} ({formatNumber(hegemon.power)})
                  </span>
                )}
              </div>
              <div className="row-between">
                <div className="tiny">
                  Elements: <strong>{regionDef.dominantElements.join(' / ')}</strong> · Secret Realms: <strong>{regionDef.secretRealms.join(', ')}</strong>
                </div>
                {state.travel.currentRegion !== selectedRegion ? (
                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ fontSize: 11, padding: '4px 10px' }}
                      disabled={travelCost > state.calendar.actionsRemaining || !state.cultivator.alive}
                      onClick={() => onTravel(selectedRegion, false)}
                    >
                      <Navigation size={12} />
                      Travel Here ({travelCost === 0 ? 'Instant' : `${travelCost} Act`})
                    </button>
                    {travelCost > 0 && (
                      <button
                        type="button"
                        className="btn btn-jade"
                        style={{ fontSize: 11, padding: '4px 10px' }}
                        disabled={!state.cultivator.alive}
                        onClick={() => onTravel(selectedRegion, true)}
                      >
                        Void-Step (Instant)
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="badge badge-success">Current Region</span>
                )}
              </div>
            </div>

            {/* Filters */}
            <div className="grid-3" style={{ gap: 8 }}>
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: 9, top: 10, opacity: 0.65 }} />
                <input
                  className="text-input"
                  style={{ paddingLeft: 28 }}
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                  placeholder="Search faction or leader..."
                />
              </div>
              <select className="select-input" value={archFilter} onChange={(e) => { setArchFilter(e.target.value as 'all' | OrgArchetypeId); setPage(0); }}>
                <option value="all">All Archetypes</option>
                <option value="clan">Clan</option>
                <option value="sect">Sect</option>
                <option value="cult">Cult</option>
                <option value="gang">Gang</option>
              </select>
              <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                <select className="select-input" value={alignFilter} onChange={(e) => { setAlignFilter(e.target.value as 'all' | AlignmentBand); setPage(0); }}>
                  <option value="all">All Align</option>
                  <option value="righteous">Righteous</option>
                  <option value="neutral">Neutral</option>
                  <option value="demonic">Demonic</option>
                </select>
                <select className="select-input" value={tierFilter} onChange={(e) => { setTierFilter(Number(e.target.value)); setPage(0); }}>
                  <option value={0}>All Tiers</option>
                  {[1, 2, 3, 4, 5].map((t) => <option key={t} value={t}>T{t}</option>)}
                </select>
              </div>
            </div>

            {/* Directory List */}
            <div className="stack" style={{ gap: 6, maxHeight: '34vh', overflowY: 'auto', paddingRight: 4 }}>
              {pageOrgs.map((o) => {
                const avgHall = (
                  Object.values(o.halls).reduce((s, v) => s + v, 0) / 6
                ).toFixed(1);
                return (
                  <div key={o.id} className="list-row" style={{ padding: '8px 10px' }}>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div className="row" style={{ gap: 6 }}>
                        <strong style={{ fontSize: 13 }}>{o.name}</strong>
                        <span className="badge">T{o.prestigeTier} {o.archetype}</span>
                        <span className={`badge ${o.alignment === 'demonic' ? 'badge-danger' : o.alignment === 'righteous' ? 'badge-success' : ''}`}>
                          {o.alignment}
                        </span>
                        {o.vassalOfId && <span className="badge">Vassal</span>}
                      </div>
                      <div className="tiny">
                        Leader: {o.leaderName} (Age {o.leaderAge}) · Disciples: {o.disciples} · Veins: {o.spiritVeins} · Avg Hall Lv.{avgHall}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-strong)' }}>CP {formatNumber(o.power)}</div>
                      <div className="tiny">Vault {formatNumber(o.vaultStones)} · Rel {o.relations}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="row-between">
              <button type="button" className="btn" disabled={safePage <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                <ChevronLeft size={14} /> Prev
              </button>
              <span className="tiny">{regionalOrgs.length} factions · Page {safePage + 1} / {totalPages}</span>
              <button type="button" className="btn" disabled={safePage >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}>
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        {tab === 'gazette' && (
          <div className="stack" style={{ gap: 8 }}>
            <div className="row">
              <select className="select-input" style={{ width: 170 }} value={gzRegion} onChange={(e) => setGzRegion(e.target.value as 'all' | RegionId)}>
                <option value="all">All Regions</option>
                {WORLD_REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              <select className="select-input" style={{ width: 170 }} value={gzKind} onChange={(e) => setGzKind(e.target.value as 'all' | GazetteEntry['kind'])}>
                <option value="all">All Events</option>
                <option value="war">Wars</option>
                <option value="diplomacy">Diplomacy</option>
                <option value="upgrade">Hall Upgrades</option>
                <option value="succession">Successions</option>
                <option value="founded">New Factions</option>
              </select>
            </div>

            <div className="stack" style={{ gap: 6, maxHeight: '50vh', overflowY: 'auto' }}>
              {filteredGazette.length === 0 ? (
                <div className="muted">No Jianghu Gazette chronicles match yet. Advance seasons to watch 200 organizations rise, trade, and clash.</div>
              ) : (
                filteredGazette.map((g) => (
                  <div key={g.id} className="list-row" style={{ padding: '7px 10px' }}>
                    <div className="row" style={{ gap: 6 }}>
                      <span className="badge">Y{g.year} {g.season}</span>
                      <span className="badge">{g.region}</span>
                      <span className={`badge ${g.kind === 'war' ? 'badge-danger' : g.kind === 'founded' ? 'badge-success' : ''}`}>{g.kind}</span>
                      <span style={{ fontSize: 13 }}>{g.headline}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
