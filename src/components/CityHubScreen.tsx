import { useState } from 'react';
import { Backpack, Building2, Cloud, Coins, Compass, Eye, Gavel, Heart, Landmark, Lock, Store, Trophy, Users, X } from 'lucide-react';
import { FACTIONS_CONFIG, MANUALS_CONFIG, getArchetype, getItemDef, getManualDef } from '../engine/data';
import { formatNumber } from '../engine/formulas';
import type { GameState, ShopId } from '../engine/types';

interface CityHubScreenProps {
  state: GameState;
  onBuyItem: (shopId: ShopId, refId: string) => void;
  onBidAuction: (lotIndex: number) => void;
  onOpenInventory: () => void;
  onOpenBusinesses: () => void;
  onOpenRealms: () => void;
  onOpenFamily: () => void;
  onOpenTournament: () => void;
  onOpenWorldMap: () => void;
  onOpenImperial: () => void;
  onOpenUpperRealm: () => void;
}

type HubModal = ShopId | 'factions' | null;

const CITY_PINS: Array<{
  id: ShopId | 'factions' | 'satchel' | 'businesses' | 'realms' | 'family' | 'tournament';
  label: string;
  hanzi: string;
  left: string;
  top: string;
  icon: typeof Store;
}> = [
  { id: 'city_shop', label: 'City Shop', hanzi: '坊市', left: '20%', top: '34%', icon: Store },
  { id: 'businesses', label: 'Businesses (8)', hanzi: '商号', left: '37%', top: '50%', icon: Building2 },
  { id: 'sect_pavilion', label: 'Treasure Pavilion', hanzi: '藏宝阁', left: '46%', top: '18%', icon: Coins },
  { id: 'tournament', label: 'Grand Tournament', hanzi: '论剑大会', left: '76%', top: '24%', icon: Trophy },
  { id: 'seasonal_auction', label: 'Seasonal Auction', hanzi: '拍卖行', left: '76%', top: '42%', icon: Gavel },
  { id: 'realms', label: 'Secret Realms', hanzi: '秘境', left: '79%', top: '63%', icon: Compass },
  { id: 'black_market', label: 'Black Market', hanzi: '黑市', left: '16%', top: '62%', icon: Eye },
  { id: 'factions', label: 'Rival Sects (8)', hanzi: '江湖势力', left: '53%', top: '76%', icon: Users },
  { id: 'family', label: 'Dao Companions', hanzi: '姻缘', left: '62%', top: '56%', icon: Heart },
  { id: 'satchel', label: 'Satchel', hanzi: '行囊', left: '26%', top: '80%', icon: Backpack },
];

export function CityHubScreen({
  state,
  onBuyItem,
  onBidAuction,
  onOpenInventory,
  onOpenBusinesses,
  onOpenRealms,
  onOpenFamily,
  onOpenTournament,
  onOpenWorldMap,
  onOpenImperial,
  onOpenUpperRealm,
}: CityHubScreenProps) {
  const [modal, setModal] = useState<HubModal>(null);
  const { cultivator, stronghold, auction, rivals } = state;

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
              onClick={() => {
                if (pin.id === 'satchel') onOpenInventory();
                else if (pin.id === 'businesses') onOpenBusinesses();
                else if (pin.id === 'realms') onOpenRealms();
                else if (pin.id === 'family') onOpenFamily();
                else if (pin.id === 'tournament') onOpenTournament();
                else setModal(pin.id);
              }}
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
          Qiyun Mountain City · Trade, bid in the live Seasonal Auction, manage 8 businesses, court Dao Companions, or enter 5-stage Secret Realms.
        </div>
        <div className="row" style={{ justifyContent: 'center', marginTop: 6, gap: 8 }}>
          <button
            type="button"
            className="scenic-pill-btn primary"
            onClick={onOpenWorldMap}
          >
            <Compass size={14} />
            5-Region World Map (200 Orgs & Gazette)
          </button>
          <button
            type="button"
            className="scenic-pill-btn"
            onClick={onOpenImperial}
          >
            <Landmark size={14} />
            Imperial Citadel (朝廷)
          </button>
          <button
            type="button"
            className="scenic-pill-btn"
            onClick={onOpenUpperRealm}
          >
            <Cloud size={14} />
            Upper Realm (仙界)
          </button>
        </div>
      </div>

      {/* Live Seasonal Auction Modal */}
      {modal === 'seasonal_auction' && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Seasonal Auction">
          <div className="modal-box ink-panel-strong stack" style={{ width: 'min(720px, 100%)' }}>
            <div className="row-between">
              <div>
                <h2 className="section-title"><Gavel size={17} /> Seasonal Auction (Year {auction.year})</h2>
                <div className="tiny">
                  {formatNumber(cultivator.spiritStones)} Spirit Stones · Bid +15% to outbid rival Jianghu elders
                </div>
              </div>
              <button type="button" className="icon-square-btn" onClick={() => setModal(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              {auction.lots.map((lot, idx) => {
                const def = lot.kind === 'manual' ? getManualDef(lot.refId) : getItemDef(lot.refId);
                if (!def) return null;
                const nextBid = Math.round(lot.currentBid * 1.15);
                return (
                  <div key={lot.id} className="list-row">
                    <div style={{ flex: 1, minWidth: 190 }}>
                      <div className="row" style={{ gap: 6 }}>
                        <strong style={{ fontSize: 13 }}>{def.name}</strong>
                        <span className="badge">{lot.kind}</span>
                        {lot.closed && (
                          <span className="badge badge-success">{lot.wonByPlayer ? 'Won!' : 'Closed'}</span>
                        )}
                      </div>
                      <div className="tiny">{def.description}</div>
                      <div className="tiny" style={{ marginTop: 2 }}>
                        Current Bid: <strong>{lot.currentBid}</strong> Stones · Leading: {lot.leadingBidder}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={lot.closed || cultivator.spiritStones < nextBid || !cultivator.alive}
                      onClick={() => onBidAuction(idx)}
                    >
                      {lot.closed ? 'Sold' : `Bid ${nextBid}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Standard Shop Modal (City Shop, Sect Pavilion, Black Market) */}
      {activeShop && modal !== 'seasonal_auction' && (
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

      {/* Rival Organizations Live AI Directory */}
      {modal === 'factions' && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Eight Rival Organizations">
          <div className="modal-box ink-panel-strong stack" style={{ width: 'min(780px, 100%)' }}>
            <div className="row-between">
              <h2 className="section-title">The Eight Organizations of Canglan (Live AI)</h2>
              <button type="button" className="icon-square-btn" onClick={() => setModal(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="grid-2">
              {FACTIONS_CONFIG.rivalOrganizations.map((org) => {
                const live = rivals.find((r) => r.orgId === org.id);
                return (
                  <div key={org.id} className="ink-panel card-pad stack" style={{ gap: 4, padding: 12 }}>
                    <div className="row-between">
                      <strong className="font-display" style={{ fontSize: 13 }}>{org.name}</strong>
                      <span className={`badge ${org.alignment === 'demonic' ? 'badge-danger' : org.alignment === 'righteous' ? 'badge-success' : ''}`}>
                        {org.alignment}
                      </span>
                    </div>
                    <div className="tiny">
                      {getArchetype(org.archetype).name} · Leader: <strong>{org.leader}</strong>
                    </div>
                    {live && (
                      <>
                        <div className="tiny">
                          Power: <strong>{formatNumber(live.power)}</strong> · Veins: <strong>{live.spiritVeins}</strong> · Treasury: <strong>{formatNumber(live.treasury)}</strong>
                        </div>
                        <div className="tiny">
                          Attitude: <strong>{live.attitude}</strong>
                          {live.nonAggressionSeasons > 0 ? ` · NAP: ${live.nonAggressionSeasons} szn` : ''}
                        </div>
                        <div className="tiny" style={{ color: 'var(--accent-strong)' }}>Latest: {live.lastAction}</div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
