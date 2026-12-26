import { Briefcase, Building2, Lock, UserCheck, X } from 'lucide-react';
import { BUSINESSES } from '../engine/data';
import { formatNumber } from '../engine/formulas';
import type { GameState } from '../engine/types';

interface BusinessModalProps {
  state: GameState;
  onClose: () => void;
  onBuyBusiness: (businessId: string) => void;
  onToggleManager: (businessId: string) => void;
  onAdminister: (businessId: string) => void;
}

export function BusinessModal({
  state,
  onClose,
  onBuyBusiness,
  onToggleManager,
  onAdminister,
}: BusinessModalProps) {
  const { cultivator, calendar, businesses } = state;
  const unlocked = cultivator.age >= 16;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Jianghu Businesses">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(780px, 100%)' }}>
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <Building2 size={17} />
              Jianghu Commercial Empire (8)
            </h2>
            <div className="tiny">
              {formatNumber(cultivator.spiritStones)} Stones · {cultivator.rumors} Rumors · Wages & upkeep deduct before profit
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {!unlocked && (
          <div className="list-row">
            <div className="row">
              <Lock size={15} color="var(--accent-strong)" />
              <span className="muted">
                Personal businesses unlock at <strong>Adulthood (Age 16)</strong>. Currently Age {cultivator.age}.
              </span>
            </div>
          </div>
        )}

        <div className="grid-2">
          {BUSINESSES.map((def) => {
            const owned = businesses.find((b) => b.businessId === def.id);
            const operating = owned ? owned.hasManager || owned.administeredThisSeason : false;
            const net = def.baseProfit - def.upkeep - (owned?.hasManager ? def.managerWage : 0);
            return (
              <div key={def.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                <div className="row-between">
                  <strong className="font-display" style={{ fontSize: 13 }}>
                    {def.name} <span className="font-hanzi tiny">{def.hanzi}</span>
                  </strong>
                  <span className={`badge ${owned ? (operating ? 'badge-success' : 'badge-danger') : ''}`}>
                    {owned ? (operating ? 'Operating' : 'Idle') : `${def.purchaseCost} Stones`}
                  </span>
                </div>
                <div className="tiny">{def.role}</div>
                <div className="tiny">
                  Profit +{def.baseProfit} · Upkeep -{def.upkeep} · Mgr Wage -{def.managerWage}
                  {owned && (
                    <> · Net: <strong style={{ color: net >= 0 ? 'var(--success)' : 'var(--danger)' }}>{operating ? `+${net}` : `-${def.upkeep}`}</strong></>
                  )}
                </div>

                {owned ? (
                  <div className="row">
                    <button
                      type="button"
                      className="btn"
                      style={{ flex: 1, fontSize: 11, padding: '5px 8px' }}
                      onClick={() => onToggleManager(def.id)}
                    >
                      <UserCheck size={12} />
                      {owned.hasManager ? 'Dismiss Mgr' : 'Hire Mgr'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1, fontSize: 11, padding: '5px 8px' }}
                      disabled={owned.administeredThisSeason || calendar.actionsRemaining <= 0 || !cultivator.alive}
                      onClick={() => onAdminister(def.id)}
                    >
                      <Briefcase size={12} />
                      {owned.administeredThisSeason ? 'Overseen' : 'Administer (1 Act)'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!unlocked || cultivator.spiritStones < def.purchaseCost || !cultivator.alive}
                    onClick={() => onBuyBusiness(def.id)}
                  >
                    Acquire Business
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
