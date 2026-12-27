import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, FlaskConical, Hammer, ScrollText, Search, ShoppingBag, X } from 'lucide-react';
import { CATALOG_1850, CATALOG_CATEGORIES, CATALOG_TIERS, MATERIAL_TAG_LABELS } from '../engine/catalog';
import { calcPerfectCraftChance, countMatchingMaterial, getMaxCraftableQty } from '../engine/crafting';
import { formatNumber } from '../engine/formulas';
import type { BatchAmount, CatalogKind, CatalogTier, CraftStation, GameState } from '../engine/types';

interface CatalogCraftModalProps {
  state: GameState;
  initialStation?: 'all' | CraftStation;
  onClose: () => void;
  onCraft: (itemId: string, batch: BatchAmount) => void;
  onBuy: (itemId: string, batch: BatchAmount) => void;
  onToggleScholarly: () => void;
}

const PAGE_SIZE = 20;
const BATCH_OPTIONS: BatchAmount[] = [1, 5, 10, 'max'];

export function CatalogCraftModal({
  state,
  initialStation = 'all',
  onClose,
  onCraft,
  onBuy,
  onToggleScholarly,
}: CatalogCraftModalProps) {
  const [search, setSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<'all' | CatalogKind>('all');
  const [tierFilter, setTierFilter] = useState<'all' | CatalogTier>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stationFilter, setStationFilter] = useState<'all' | CraftStation>(initialStation);
  const [batch, setBatch] = useState<BatchAmount>(1);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CATALOG_1850.filter((e) => {
      if (catalogFilter !== 'all' && e.catalog !== catalogFilter) return false;
      if (tierFilter !== 'all' && e.tier !== tierFilter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (stationFilter !== 'all' && e.station !== stationFilter) return false;
      if (q && !e.name.toLowerCase().includes(q) && !e.id.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [search, catalogFilter, tierFilter, categoryFilter, stationFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const activeStation: CraftStation = stationFilter === 'all' ? 'alchemy_hall' : stationFilter;
  const perfectPct = calcPerfectCraftChance(state, activeStation);

  const stationIcon = (st: CraftStation) => {
    if (st === 'alchemy_hall') return <FlaskConical size={12} />;
    if (st === 'forging_pavilion') return <Hammer size={12} />;
    if (st === 'talisman_desk') return <ScrollText size={12} />;
    if (st === 'blood_altar') return <Flame size={12} />;
    return <ShoppingBag size={12} />;
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="1,850-Entry Crafting Codex">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(920px, 100%)', maxHeight: '92vh' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <FlaskConical size={17} />
              Grand Catalog & Crafting Forge (1,850 Entries)
            </h2>
            <div className="tiny">
              Personal Pouch: <strong>{formatNumber(state.cultivator.spiritStones)}</strong> · Master Skill: <strong>{state.cultivator.masterSkill}</strong> · Perfect Chance: <strong style={{ color: 'var(--success)' }}>{perfectPct}%</strong>
            </div>
          </div>
          <div className="row">
            <button
              type="button"
              className={`btn ${state.stronghold.scholarlyMaster ? 'btn-jade' : ''}`}
              style={{ fontSize: 11, padding: '5px 10px' }}
              onClick={onToggleScholarly}
              title="Scholarly Hall Masters add +20% Perfect craft chance"
            >
              {state.stronghold.scholarlyMaster ? 'Scholarly Master (+20%)' : 'Standard Master'}
            </button>
            <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Catalog Tabs + Batch Selector */}
        <div className="row-between">
          <div className="tab-bar" style={{ margin: 0 }}>
            {([
              { id: 'all', label: 'All (1,850)' },
              { id: 'Pill', label: 'Pills (200)' },
              { id: 'Item', label: 'Items (1,500)' },
              { id: 'Talisman', label: 'Talismans (150)' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${catalogFilter === t.id ? 'active' : ''}`}
                onClick={() => { setCatalogFilter(t.id); setPage(0); }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="row" style={{ gap: 4 }}>
            <span className="tiny">Batch:</span>
            {BATCH_OPTIONS.map((amt) => (
              <button
                key={String(amt)}
                type="button"
                className={`btn ${batch === amt ? 'btn-primary' : ''}`}
                style={{ fontSize: 11, padding: '4px 9px' }}
                onClick={() => setBatch(amt)}
              >
                {amt === 'max' ? 'Max' : `${amt}x`}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Tier + Station + Category Filters */}
        <div className="grid-3" style={{ gap: 8 }}>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 9, top: 10, opacity: 0.65 }} />
            <input
              className="text-input"
              style={{ paddingLeft: 28 }}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search name, ID (PIL-001)..."
            />
          </div>
          <select
            className="select-input"
            value={stationFilter}
            onChange={(e) => { setStationFilter(e.target.value as 'all' | CraftStation); setPage(0); }}
          >
            <option value="all">All Stations</option>
            <option value="alchemy_hall">Alchemy Hall</option>
            <option value="forging_pavilion">Forging Pavilion</option>
            <option value="talisman_desk">Talisman Desk</option>
            <option value="blood_altar">Blood Altar</option>
            <option value="gather_or_shop">Gather / Shop</option>
          </select>
          <select
            className="select-input"
            value={tierFilter}
            onChange={(e) => { setTierFilter(e.target.value as 'all' | CatalogTier); setPage(0); }}
          >
            <option value="all">All Tiers</option>
            {CATALOG_TIERS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <select
          className="select-input"
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(0); }}
        >
          <option value="all">All Categories ({CATALOG_CATEGORIES.length})</option>
          {CATALOG_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {/* Results */}
        <div className="tiny">
          Showing <strong>{pageItems.length}</strong> of <strong>{filtered.length}</strong> matches (Page {safePage + 1} / {totalPages})
        </div>

        <div className="stack" style={{ gap: 6, maxHeight: '46vh', overflowY: 'auto', paddingRight: 4 }}>
          {pageItems.map((entry) => {
            const isCraftable = entry.station !== 'gather_or_shop' && entry.recipe.length > 0;
            const maxCraft = isCraftable ? getMaxCraftableQty(state, entry.id) : 0;
            const verb = entry.catalog === 'Pill' ? 'Refine' : entry.catalog === 'Talisman' ? 'Inscribe' : 'Forge';
            const affordQty = Math.floor(state.cultivator.spiritStones / Math.max(1, entry.basePrice));
            const desiredQty = batch === 'max' ? Math.max(1, maxCraft) : batch;

            return (
              <div key={entry.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="tiny" style={{ opacity: 0.7 }}>{entry.id}</span>
                    <strong style={{ fontSize: 13 }}>{entry.name}</strong>
                    <span className="badge">{entry.tier}</span>
                    <span className="badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      {stationIcon(entry.station)}
                      {entry.category}
                    </span>
                  </div>
                  <div className="tiny" style={{ marginTop: 2 }}>{entry.effectText}</div>
                  <div className="tiny" style={{ marginTop: 2, color: 'var(--accent-strong)' }}>
                    {isCraftable ? (
                      entry.recipe.map((r, idx) => {
                        const have = countMatchingMaterial(state.cultivator.satchel, r.materialTag);
                        return (
                          <span key={r.materialTag}>
                            {idx > 0 ? ' + ' : ''}
                            <span style={{ color: have >= r.qty ? 'var(--success)' : 'var(--danger)' }}>
                              {r.qty}x {MATERIAL_TAG_LABELS[r.materialTag] ?? r.materialTag} ({have})
                            </span>
                          </span>
                        );
                      })
                    ) : (
                      <span>Base Value: {formatNumber(entry.basePrice)} Stones</span>
                    )}
                  </div>
                </div>

                <div className="row" style={{ gap: 6 }}>
                  {isCraftable && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ fontSize: 11, padding: '5px 10px' }}
                      disabled={maxCraft <= 0 || !state.cultivator.alive}
                      onClick={() => onCraft(entry.id, batch)}
                    >
                      {verb} {batch === 'max' ? `Max (${maxCraft})` : `${Math.min(desiredQty, maxCraft || desiredQty)}x`}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    style={{ fontSize: 11, padding: '5px 10px' }}
                    disabled={affordQty <= 0 || !state.cultivator.alive}
                    onClick={() => onBuy(entry.id, batch)}
                  >
                    Buy ({formatNumber(entry.basePrice)})
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        <div className="row-between">
          <button type="button" className="btn" disabled={safePage <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
            <ChevronLeft size={14} /> Prev
          </button>
          <span className="tiny">Page {safePage + 1} of {totalPages}</span>
          <button type="button" className="btn" disabled={safePage >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}>
            Next <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
