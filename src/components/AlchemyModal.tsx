import { FlaskConical, Shield, X } from 'lucide-react';
import { ALCHEMY_RECIPES, getItemDef } from '../engine/data';
import { formatNumber } from '../engine/formulas';
import type { GameState } from '../engine/types';

interface AlchemyModalProps {
  state: GameState;
  onClose: () => void;
  onRefinePill: (recipeId: string) => void;
}

export function AlchemyModal({ state, onClose, onRefinePill }: AlchemyModalProps) {
  const { cultivator, stronghold } = state;
  const hallLevel = stronghold.halls.alchemy_hall;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Alchemy Cauldron">
      <div className="modal-box ink-panel-strong stack">
        <div className="row-between">
          <div>
            <h2 className="section-title">
              <FlaskConical size={17} />
              Alchemy Cauldron (Hall Lv.{hallLevel})
            </h2>
            <div className="tiny">
              Higher Alchemy Hall levels raise pill purity & chance for double-yield Perfect batches.
            </div>
          </div>
          <div className="row">
            <span className="badge">
              <Shield size={11} />
              Tox {cultivator.pillToxicity}/100
            </span>
            <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="tiny">
          Spirit Stones: <strong>{formatNumber(cultivator.spiritStones)}</strong>
        </div>

        <div className="stack" style={{ gap: 8 }}>
          {ALCHEMY_RECIPES.map((recipe) => {
            const herb = getItemDef(recipe.herbId);
            const output = getItemDef(recipe.outputItemId);
            const ownedHerbs = cultivator.inventory[recipe.herbId] ?? 0;
            const canCraft =
              cultivator.alive &&
              ownedHerbs >= recipe.herbQty &&
              cultivator.spiritStones >= recipe.stoneCost;
            return (
              <div key={recipe.id} className="list-row">
                <div style={{ flex: 1, minWidth: 190 }}>
                  <div className="row" style={{ gap: 6 }}>
                    <strong style={{ fontSize: 13 }}>{recipe.name}</strong>
                    <span className="badge">+{recipe.baseToxicity} Tox</span>
                  </div>
                  <div className="tiny" style={{ marginTop: 2 }}>
                    Requires {recipe.herbQty}x <strong>{herb?.name ?? recipe.herbId}</strong> (Owned: {ownedHerbs}) & {recipe.stoneCost} Stones
                  </div>
                  <div className="tiny">{output?.description}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canCraft}
                  onClick={() => onRefinePill(recipe.id)}
                >
                  Refine
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
