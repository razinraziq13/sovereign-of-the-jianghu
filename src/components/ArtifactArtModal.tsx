import { useState } from 'react';
import { Flame, Sparkles, X } from 'lucide-react';
import { NATAL_ARTIFACTS, getArtifactDef, getManualDef } from '../engine/data';
import type { GameState } from '../engine/types';

interface ArtifactArtModalProps {
  state: GameState;
  onClose: () => void;
  onBondArtifact: (artifactId: string) => void;
  onCreateArt: (name: string, parentAId: string, parentBId: string) => void;
}

export function ArtifactArtModal({ state, onClose, onBondArtifact, onCreateArt }: ArtifactArtModalProps) {
  const { cultivator, natalArtifact, customArts } = state;
  const minTier = cultivator.rootTier === 'mortal' ? 1 : 2;
  const perfected = cultivator.ownedManuals.filter((m) => m.mastery === 'Perfected' && getManualDef(m.id));

  const [artName, setArtName] = useState('Cloud-Splitting Verse');
  const [parentA, setParentA] = useState(perfected[0]?.id ?? '');
  const [parentB, setParentB] = useState(perfected[1]?.id ?? '');

  const bound = getArtifactDef(natalArtifact?.id);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Natal Artifacts and Signature Arts">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(740px, 100%)' }}>
        <div className="row-between">
          <h2 className="section-title">
            <Sparkles size={17} />
            Sentient Natal Artifact & Custom Signature Art
          </h2>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {/* Natal Artifacts */}
        <div className="stack" style={{ gap: 8 }}>
          <strong className="font-display" style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
            Sentient Natal Artifact {bound ? `(Bound: ${bound.name})` : '(Requires Foundation Est. & 400 Stones)'}
          </strong>
          <div className="grid-3">
            {NATAL_ARTIFACTS.map((art) => {
              const isBound = natalArtifact?.id === art.id;
              return (
                <div key={art.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                  <strong style={{ fontSize: 13 }}>{art.name}</strong>
                  <span className="font-hanzi tiny">{art.hanzi} · {art.alignment}</span>
                  <div className="tiny">{art.description}</div>
                  <div className="tiny">
                    +{Math.round(art.combatBonusPerTier * 100)}% CP/tier · +{Math.round(art.qiRateBonusPerTier * 100)}% Qi/tier
                  </div>
                  <button
                    type="button"
                    className={`btn ${isBound ? 'btn-jade' : 'btn-primary'}`}
                    disabled={Boolean(natalArtifact) || cultivator.qiPath.tierIndex < 1 || cultivator.spiritStones < art.bondCost}
                    onClick={() => onBondArtifact(art.id)}
                  >
                    {isBound ? 'Soul-Bound' : `Bond (${art.bondCost})`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="divider" />

        {/* Custom Signature Art Fusion */}
        <div className="stack" style={{ gap: 8 }}>
          <strong className="font-display" style={{ fontSize: 14, color: 'var(--accent-strong)' }}>
            <Flame size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Fuse Custom Signature Art
          </strong>
          <div className="tiny">
            {cultivator.rootTier === 'mortal'
              ? 'Mortal Root bonus: fuse two Perfected manuals starting at Foundation Establishment!'
              : 'Fuse two Perfected manuals starting at Golden Core (Mortal Root unlocks one realm earlier).'}
          </div>

          <div className="grid-3">
            <input className="text-input" value={artName} onChange={(e) => setArtName(e.target.value)} placeholder="Name your art..." />
            <select className="select-input" value={parentA} onChange={(e) => setParentA(e.target.value)}>
              <option value="">Parent A...</option>
              {perfected.map((m) => (
                <option key={m.id} value={m.id}>{getManualDef(m.id)?.name}</option>
              ))}
            </select>
            <select className="select-input" value={parentB} onChange={(e) => setParentB(e.target.value)}>
              <option value="">Parent B...</option>
              {perfected.map((m) => (
                <option key={m.id} value={m.id}>{getManualDef(m.id)?.name}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              cultivator.qiPath.tierIndex < minTier ||
              !parentA ||
              !parentB ||
              parentA === parentB ||
              !artName.trim()
            }
            onClick={() => onCreateArt(artName, parentA, parentB)}
          >
            Forge Signature Art
          </button>

          {customArts.length > 0 && (
            <div className="stack" style={{ gap: 5 }}>
              {customArts.map((a) => (
                <div key={a.id} className="list-row" style={{ padding: '6px 10px' }}>
                  <span style={{ fontSize: 13 }}><strong>{a.name}</strong> ({a.rarity} · {a.multiplier}x)</span>
                  <span className="tiny">Creator: {a.creatorName}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
