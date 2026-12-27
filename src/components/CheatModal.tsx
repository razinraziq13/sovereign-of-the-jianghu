import { useState } from 'react';
import { Cloud, Coins, Flame, Sparkles, Wand2, X, Zap } from 'lucide-react';
import { formatNumber, formatRealmLabel } from '../engine/formulas';
import type { CheatAction } from '../engine/cheats';
import type { GameState } from '../engine/types';

interface CheatModalProps {
  state: GameState;
  onClose: () => void;
  onApplyCheat: (action: CheatAction) => void;
}

export function CheatModal({ state, onClose, onApplyCheat }: CheatModalProps) {
  const [customAmount, setCustomAmount] = useState(50000);
  const { cultivator, stronghold, calendar, imperialCourt, upperRealm } = state;

  const safeAmount = Math.max(0, Math.round(Number(customAmount) || 0));

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Cheat Mode">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(740px, 100%)', maxHeight: '92vh' }}>
        <div className="row-between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <h2 className="section-title" style={{ flexWrap: 'wrap' }}>
              <Wand2 size={17} />
              Cheat Mode — Heavenly Dao Decree <span className="font-hanzi tiny" style={{ whiteSpace: 'nowrap' }}>天道</span>
            </h2>
            <div className="tiny">
              Instant sandbox tools for testing wealth, Qi, realms, Imperial politics, and the Upper Immortal Realm.
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {/* Live Resource Summary */}
        <div className="ink-panel card-pad row-between" style={{ padding: '10px 12px', gap: 10 }}>
          <span className="tiny">Stones: <strong>{formatNumber(cultivator.spiritStones)}</strong></span>
          <span className="tiny">Vault: <strong>{formatNumber(stronghold.vaultStones)}</strong></span>
          <span className="tiny">Qi: <strong>{formatNumber(cultivator.qiReserve)}</strong></span>
          <span className="tiny">Act: <strong>{calendar.actionsRemaining}</strong></span>
          <span className="tiny">Realm: <strong>{formatRealmLabel(cultivator.qiPath, 'qi')}</strong></span>
          {upperRealm.unlocked && (
            <span className="tiny">
              Crystals: <strong>{formatNumber(upperRealm.immortalCrystals)}</strong> · Faith: <strong>{formatNumber(upperRealm.incenseFaith)}</strong>
            </span>
          )}
        </div>

        {/* Custom Amount */}
        <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
          <label className="field-label" htmlFor="cheat-custom-amt" style={{ marginBottom: 0 }}>
            Custom Amount
          </label>
          <div className="row" style={{ gap: 6 }}>
            <input
              id="cheat-custom-amt"
              type="number"
              className="text-input"
              style={{ width: 170 }}
              min={0}
              value={customAmount}
              onChange={(e) => setCustomAmount(Number(e.target.value))}
            />
            <button type="button" className="btn btn-primary" onClick={() => onApplyCheat({ type: 'add_stones', amount: safeAmount })}>
              <Coins size={13} /> + Add Stones
            </button>
            <button type="button" className="btn btn-jade" onClick={() => onApplyCheat({ type: 'add_qi', amount: safeAmount })}>
              <Sparkles size={13} /> + Add Qi
            </button>
            <button type="button" className="btn" onClick={() => onApplyCheat({ type: 'add_vault', amount: safeAmount })}>
              + Add Vault
            </button>
          </div>
        </div>

        {/* Money & Resources */}
        <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
          <strong style={{ fontSize: 13, color: 'var(--accent-strong)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Coins size={14} /> Money & Resources
          </strong>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn btn-primary" onClick={() => onApplyCheat({ type: 'add_stones', amount: 10000 })}>
              +10,000 Stones
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onApplyCheat({ type: 'add_stones', amount: 100000 })}>
              +100,000 Stones
            </button>
            <button type="button" className="btn btn-jade" onClick={() => onApplyCheat({ type: 'add_vault', amount: 50000 })}>
              +50,000 Vault
            </button>
            <button type="button" className="btn" onClick={() => onApplyCheat({ type: 'add_contrib_rumors' })}>
              +1K Contrib & +20 Rumors
            </button>
            <button type="button" className="btn" onClick={() => onApplyCheat({ type: 'refill_actions' })}>
              Refill Actions (10)
            </button>
          </div>
        </div>

        {/* Qi & Realms */}
        <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
          <strong style={{ fontSize: 13, color: 'var(--accent-strong)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Zap size={14} /> Qi & Realms
          </strong>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn btn-jade" onClick={() => onApplyCheat({ type: 'add_qi', amount: 10000 })}>
              +10,000 Qi
            </button>
            <button type="button" className="btn btn-jade" onClick={() => onApplyCheat({ type: 'add_qi', amount: 1000000 })}>
              +1M Qi
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onApplyCheat({ type: 'advance_qi_realm' })}>
              Advance Qi Realm (+1)
            </button>
            <button type="button" className="btn" onClick={() => onApplyCheat({ type: 'advance_body_realm' })}>
              Advance Body (+1)
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onApplyCheat({ type: 'guaranteed_breakthrough' })}>
              100% Breakthrough Ready
            </button>
            <button type="button" className="btn" onClick={() => onApplyCheat({ type: 'add_lifespan' })}>
              +100 Lifespan
            </button>
          </div>
        </div>

        {/* Karma, Standing & Mastery */}
        <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
          <strong style={{ fontSize: 13, color: 'var(--accent-strong)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Flame size={14} /> Karma, Standing & Mastery
          </strong>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn btn-jade" onClick={() => onApplyCheat({ type: 'purge_afflictions' })}>
              Purge Heart Demons & Toxicity
            </button>
            <button type="button" className="btn" onClick={() => onApplyCheat({ type: 'shift_karma', delta: 50 })}>
              +50 Karma ({cultivator.karma})
            </button>
            <button type="button" className="btn btn-danger" onClick={() => onApplyCheat({ type: 'shift_karma', delta: -50 })}>
              -50 Karma
            </button>
            <button type="button" className="btn" onClick={() => onApplyCheat({ type: 'shift_standing', delta: 50 })}>
              +50 Standing ({imperialCourt.standing})
            </button>
            <button type="button" className="btn btn-danger" onClick={() => onApplyCheat({ type: 'shift_standing', delta: -50 })}>
              -50 Standing
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onApplyCheat({ type: 'max_skills' })}>
              Max Skills & Manuals
            </button>
          </div>
        </div>

        {/* Upper Immortal Realm */}
        <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
          <strong style={{ fontSize: 13, color: 'var(--accent-strong)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Cloud size={14} /> Upper Immortal Realm <span className="font-hanzi tiny">仙界</span>
          </strong>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn btn-primary" onClick={() => onApplyCheat({ type: 'unlock_upper_realm' })}>
              Instant Unlock Upper Realm
            </button>
            <button type="button" className="btn btn-jade" onClick={() => onApplyCheat({ type: 'add_upper_resources' })}>
              +5K Crystals, +5K Faith, +100M Qi & +1 Dao Laws
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
