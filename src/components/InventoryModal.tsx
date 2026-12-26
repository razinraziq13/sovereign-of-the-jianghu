import { Backpack, Shield, X } from 'lucide-react';
import { getItemDef } from '../engine/data';
import type { GameState } from '../engine/types';

interface InventoryModalProps {
  state: GameState;
  onClose: () => void;
  onUseItem: (itemId: string) => void;
}

export function InventoryModal({ state, onClose, onUseItem }: InventoryModalProps) {
  const { cultivator } = state;
  const entries = Object.entries(cultivator.inventory).filter(([, qty]) => qty > 0);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Inventory Satchel">
      <div className="modal-box ink-panel-strong stack">
        <div className="row-between">
          <h2 className="section-title">
            <Backpack size={17} />
            Cultivator Satchel
          </h2>
          <div className="row">
            <span className="badge">
              <Shield size={11} />
              Toxicity {cultivator.pillToxicity}/100
            </span>
            <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="muted">Your satchel is empty. Visit Qiyun Mountain City shops in the Jianghu tab to acquire pills, herbs, and talismans.</div>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {entries.map(([itemId, qty]) => {
              const item = getItemDef(itemId);
              if (!item) return null;
              return (
                <div key={itemId} className="list-row">
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div className="row" style={{ gap: 6 }}>
                      <strong style={{ fontSize: 13 }}>{item.name}</strong>
                      <span className="badge">x{qty}</span>
                      {item.toxicity > 0 && <span className="badge badge-danger">+{item.toxicity} Tox</span>}
                    </div>
                    <div className="tiny" style={{ marginTop: 2 }}>{item.description}</div>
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
          </div>
        )}
      </div>
    </div>
  );
}
