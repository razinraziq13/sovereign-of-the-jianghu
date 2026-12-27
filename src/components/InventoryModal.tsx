import { useMemo, useState } from 'react';
import { Backpack, Coins, FlaskConical, Gift, Search, Shield, X } from 'lucide-react';
import { getCatalogEntry, getGearSlotForEntry } from '../engine/catalog';
import { QUALITY_SPECS, calcSellPayout } from '../engine/crafting';
import { getCompanionDef, getItemDef } from '../engine/data';
import { formatNumber } from '../engine/formulas';
import type { BatchAmount, CraftQuality, GameState, SellChannel } from '../engine/types';

interface InventoryModalProps {
  state: GameState;
  onClose: () => void;
  onUseItem: (itemId: string) => void;
  onUseSatchel: (itemId: string, quality: CraftQuality, batch: BatchAmount) => void;
  onSellSatchel: (itemId: string, quality: CraftQuality, batch: BatchAmount, channel: SellChannel) => void;
  onGiftSatchel: (itemId: string, quality: CraftQuality, batch: BatchAmount, targetKind: 'companion' | 'heir', targetId: string) => void;
  onOpenCodex: () => void;
}

const BATCH_OPTIONS: BatchAmount[] = [1, 5, 10, 'max'];

export function InventoryModal({
  state,
  onClose,
  onUseItem,
  onUseSatchel,
  onSellSatchel,
  onGiftSatchel,
  onOpenCodex,
}: InventoryModalProps) {
  const [search, setSearch] = useState('');
  const [batch, setBatch] = useState<BatchAmount>(1);
  const [sellChannel, setSellChannel] = useState<SellChannel>('direct');
  const [giftTarget, setGiftTarget] = useState<string>(() => `companion:${state.relationships.companions[0]?.id ?? 'su_waner'}`);

  const { cultivator, relationships } = state;
  const legacyEntries = Object.entries(cultivator.inventory).filter(([, qty]) => qty > 0);

  const visibleSatchel = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cultivator.satchel.filter((s) => {
      const entry = getCatalogEntry(s.itemId);
      if (!entry) return false;
      if (!q) return true;
      return entry.name.toLowerCase().includes(q) || entry.category.toLowerCase().includes(q) || entry.tier.toLowerCase().includes(q);
    });
  }, [cultivator.satchel, search]);

  const handleGift = (itemId: string, quality: CraftQuality) => {
    const [kind, id] = giftTarget.split(':') as ['companion' | 'heir', string];
    onGiftSatchel(itemId, quality, batch, kind, id);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Inventory Satchel">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(860px, 100%)', maxHeight: '92vh' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Backpack size={17} />
              Cultivator Satchel ({cultivator.satchel.length} Stacks)
            </h2>
            <div className="tiny">
              Personal: <strong>{formatNumber(cultivator.spiritStones)}</strong> · Org Vault: <strong>{formatNumber(state.stronghold.vaultStones)}</strong> · Toxicity: <strong>{cultivator.pillToxicity}/100</strong>
            </div>
          </div>
          <div className="row">
            <button type="button" className="btn btn-jade" style={{ fontSize: 11, padding: '5px 10px' }} onClick={() => { onClose(); onOpenCodex(); }}>
              <FlaskConical size={13} />
              1,850 Codex & Craft
            </button>
            <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Batch, Sell Channel, Gift Target Bar */}
        <div className="grid-3" style={{ gap: 8 }}>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 9, top: 10, opacity: 0.65 }} />
            <input
              className="text-input"
              style={{ paddingLeft: 28 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter satchel..."
            />
          </div>

          <select className="select-input" value={sellChannel} onChange={(e) => setSellChannel(e.target.value as SellChannel)}>
            <option value="direct">Sell: Direct (70% + Gov)</option>
            <option value="auction">Sell: Auction (150–250%)</option>
            <option value="business">Sell: Own Shop (+35%)</option>
            <option value="donate">Donate: Org Vault (Contrib)</option>
          </select>

          <select className="select-input" value={giftTarget} onChange={(e) => setGiftTarget(e.target.value)}>
            {relationships.companions.map((c) => {
              const def = getCompanionDef(c.id);
              return (
                <option key={c.id} value={`companion:${c.id}`}>
                  Gift: {def?.name ?? c.id}{c.bottlenecked ? ' [Bottlenecked 2x]' : ''} (CP {c.combatPower})
                </option>
              );
            })}
            {relationships.heirs.map((h) => (
              <option key={h.id} value={`heir:${h.id}`}>
                Gift Heir: {h.name} (CP {h.combatPower})
              </option>
            ))}
          </select>
        </div>

        <div className="row-between">
          <div className="row" style={{ gap: 4 }}>
            <span className="tiny">Batch Qty:</span>
            {BATCH_OPTIONS.map((amt) => (
              <button
                key={String(amt)}
                type="button"
                className={`btn ${batch === amt ? 'btn-primary' : ''}`}
                style={{ fontSize: 11, padding: '4px 10px' }}
                onClick={() => setBatch(amt)}
              >
                {amt === 'max' ? 'Max' : `${amt}x`}
              </button>
            ))}
          </div>
          <span className="tiny">
            <Shield size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
            Equipped Gear — W: {cultivator.equippedGear.weapon ? getCatalogEntry(cultivator.equippedGear.weapon)?.name : 'None'} · A: {cultivator.equippedGear.armor ? getCatalogEntry(cultivator.equippedGear.armor)?.name : 'None'}
          </span>
        </div>

        {/* Satchel Stacks */}
        <div className="stack" style={{ gap: 6, maxHeight: '44vh', overflowY: 'auto', paddingRight: 4 }}>
          {visibleSatchel.map((stack) => {
            const entry = getCatalogEntry(stack.itemId);
            if (!entry) return null;
            const spec = QUALITY_SPECS[stack.quality];
            const gearSlot = getGearSlotForEntry(entry);
            const qtyToSell = batch === 'max' ? stack.qty : Math.min(stack.qty, batch);
            const est = calcSellPayout(state, stack.itemId, stack.quality, qtyToSell, sellChannel, () => 0.5);

            return (
              <div key={`${stack.itemId}-${stack.quality}`} className="list-row" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 210 }}>
                  <div className="row" style={{ gap: 6 }}>
                    <strong style={{ fontSize: 13 }}>{entry.name}</strong>
                    <span className="badge">{entry.tier}</span>
                    <span className={`badge ${stack.quality === 'perfect' ? 'badge-success' : stack.quality === 'impure' ? 'badge-danger' : ''}`}>
                      {spec.label}
                    </span>
                    <span className="badge">x{stack.qty}</span>
                  </div>
                  <div className="tiny" style={{ marginTop: 2 }}>{entry.effectText}</div>
                </div>
                <div className="row" style={{ gap: 5 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ fontSize: 11, padding: '4px 9px' }}
                    onClick={() => onUseSatchel(stack.itemId, stack.quality, batch)}
                  >
                    {gearSlot ? 'Equip' : 'Use'}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{ fontSize: 11, padding: '4px 9px' }}
                    onClick={() => onSellSatchel(stack.itemId, stack.quality, batch, sellChannel)}
                    title={est.eligible ? `Estimated payout: ${est.payout}` : est.reason}
                  >
                    <Coins size={12} />
                    {sellChannel === 'donate' ? 'Donate' : `Sell (${formatNumber(est.payout)})`}
                  </button>
                  <button
                    type="button"
                    className="btn btn-jade"
                    style={{ fontSize: 11, padding: '4px 9px' }}
                    onClick={() => handleGift(stack.itemId, stack.quality)}
                  >
                    <Gift size={12} />
                    Gift
                  </button>
                </div>
              </div>
            );
          })}

          {legacyEntries.length > 0 && (
            <>
              <div className="divider" />
              <div className="tiny">Legacy Expedition & Shop Consumables</div>
              {legacyEntries.map(([itemId, qty]) => {
                const item = getItemDef(itemId);
                if (!item) return null;
                return (
                  <div key={itemId} className="list-row">
                    <div>
                      <div className="row" style={{ gap: 6 }}>
                        <strong style={{ fontSize: 13 }}>{item.name}</strong>
                        <span className="badge">x{qty}</span>
                        {item.toxicity > 0 && <span className="badge badge-danger">+{item.toxicity} Tox</span>}
                      </div>
                      <div className="tiny">{item.description}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!cultivator.alive}
                      onClick={() => onUseItem(itemId)}
                    >
                      Use
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
