import { useState } from 'react';
import { Backpack, Coins, Eye, Gavel, Lock, Store, Users, X } from 'lucide-react';
import { FACTIONS_CONFIG, MANUALS_CONFIG, getArchetype, getItemDef, getManualDef } from '../engine/data';
import { formatNumber } from '../engine/formulas';
import type { GameState, ShopId } from '../engine/types';

interface CityHubScreenProps {
  state: GameState;
  onBuyItem: (shopId: ShopId, refId: string) => void;
  onOpenInventory: () => void;
}

type HubModal = ShopId | 'factions' | null;

const CITY_PINS: Array<{
  id: ShopId | 'factions' | 'satchel';
  label: string;
  hanzi: string;
  left: string;
  top: string;
  icon: typeof Store;
}> = [
  { id: 'city_shop', label: 'City Shop', hanzi: '坊市', left: '26%', top: '42%', icon: Store },
  { id: 'sect_pavilion', label: 'Treasure Pavilion', hanzi: '藏宝阁', left: '52%', top: '26%', icon: Coins },
  { id: 'seasonal_auction', label: 'Seasonal Auction', hanzi: '拍卖行', left: '72%', top: '46%', icon: Gavel },
  { id: 'black_market', label: 'Black Market', hanzi: '黑市', left: '22%', top: '70%', icon: Eye },
  { id: 'factions', label: 'Rival Sects (8)', hanzi: '江湖势力', left: '50%', top: '64%', icon: Users },
  { id: 'satchel', label: 'Satchel', hanzi: '行囊', left: '76%', top: '72%', icon: Backpack },
];

export function CityHubScreen({ state, onBuyItem, onOpenInventory }: CityHubScreenProps) {
  const [modal, setModal] = useState<HubModal>(null);
  const { cultivator, stronghold } = state;

  const activeShop = modal && modal !== 'factions'
    ? MANUALS_CONFIG.shops.find((s) => s.id === modal) ?? null
    : null;
  const shopLocked = activeShop
    ? (activeShop.requiresOrg && !stronghold.orgId) ||
      (activeShop.requiresDarkKarma && cultivator.karma > 15)
    : false;

  return (
    <section className="scenic-stage" style={{ justifyContent: 'center' }}>
      <div className="pin-canvas" style={{ maxWidth: 1220, margin: '0 auto', minHeight: 460 }}>
        {CITY_PINS.map((pin) => {
          const Icon = pin.icon;
          return (
            <button
              key={pin.id}
              type="button"
              className="map-pin"
              style={{ left: pin.left, top: pin.top }}
              onClick={() => (pin.id === 'satchel' ? onOpenInventory() : setModal(pin.id))}
            >
              <span className="map-pin-plate">
                <Icon size={14} color="var(--border-bright)" />
                <span>{pin.label}</span>
              </span>
              <span className="map-pin-sub">{pin.hanzi}</span>
            </button>
          );
        })}
      </div>

      <div className="qi-progress-dock">
        <div className="qi-ticker">
          Qiyun Mountain City · Click any pavilion to trade, inspect the eight factions, or visit the Black Market.
        </div>
      </div>

      {/* Shop Modal */}
      {activeShop && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={activeShop.name}>
          <div className="modal-box ink-panel-strong stack" style={{ width: 'min(700px, 100%)' }}>
            <div className="row-between">
              <div>
                <h2 className="section-title">{activeShop.name}</h2>
                <div className="tiny">{activeShop.tierLabel} · {formatNumber(cultivator.spiritStones)} Spirit Stones</div>
              </div>
              <button type="button" className="icon-square-btn" onClick={() => setModal(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            {shopLocked && (
              <div className="list-row">
                <div className="row">
                  <Lock size={15} color="var(--danger)" />
                  <span className="muted">
                    {activeShop.requiresOrg
                      ? 'Join or found an organization to access the Sect Treasure Pavilion.'
                      : 'Black Market access requires Karma <= 15.'}
                  </span>
                </div>
              </div>
            )}

            <div className="grid-2">
              {activeShop.listings.map((listing) => {
                const isManual = listing.kind === 'manual';
                const def = isManual ? getManualDef(listing.refId) : getItemDef(listing.refId);
                if (!def) return null;
                const alreadyOwned = isManual && cultivator.ownedManuals.some((m) => m.id === listing.refId);
                const cantAfford =
                  cultivator.spiritStones < listing.price ||
                  (listing.contributionCost !== undefined && cultivator.contribution < listing.contributionCost);
                return (
                  <div key={`${activeShop.id}-${listing.refId}`} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                    <div className="row-between">
                      <strong style={{ fontSize: 13 }}>{def.name}</strong>
                      <span className="badge">{isManual ? 'Manual' : (def as { kind: string }).kind}</span>
                    </div>
                    <div className="tiny">{def.description}</div>
                    <div className="row-between">
                      <span className="tiny">
                        <strong>{listing.price}</strong> Stones
                        {listing.contributionCost ? ` · ${listing.contributionCost} Contrib` : ''}
                      </span>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={shopLocked || alreadyOwned || cantAfford || !cultivator.alive}
                        onClick={() => onBuyItem(activeShop.id, listing.refId)}
                      >
                        {alreadyOwned ? 'Owned' : 'Acquire'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Rival Organizations Directory Modal */}
      {modal === 'factions' && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Eight Rival Organizations">
          <div className="modal-box ink-panel-strong stack" style={{ width: 'min(740px, 100%)' }}>
            <div className="row-between">
              <h2 className="section-title">The Eight Starting Organizations of Canglan</h2>
              <button type="button" className="icon-square-btn" onClick={() => setModal(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="grid-2">
              {FACTIONS_CONFIG.rivalOrganizations.map((org) => (
                <div key={org.id} className="ink-panel card-pad stack" style={{ gap: 4, padding: 12 }}>
                  <div className="row-between">
                    <strong className="font-display" style={{ fontSize: 13 }}>{org.name}</strong>
                    <span className={`badge ${org.alignment === 'demonic' ? 'badge-danger' : org.alignment === 'righteous' ? 'badge-success' : ''}`}>
                      {org.alignment}
                    </span>
                  </div>
                  <div className="tiny">
                    {getArchetype(org.archetype).name} · Leader: <strong>{org.leader}</strong> · Tier {org.regionTier}
                  </div>
                  <div className="tiny">{org.focus}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
