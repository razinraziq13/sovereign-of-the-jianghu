import { useState } from 'react';
import { Dices, Sparkles, ArrowRight, ArrowLeft, BookOpen, Play } from 'lucide-react';
import { FATE_TRAITS, ROOTS_CONFIG } from '../engine/data';
import { resolvePortraitPath } from '../engine/formulas';
import type {
  CharacterCreationConfig,
  ElementId,
  FacialMark,
  Gender,
  HairStyle,
  RobePalette,
  RootTierId,
  VariantId,
} from '../engine/types';

interface CreationScreenProps {
  onConfirm: (config: CharacterCreationConfig) => void;
  hasExistingSave: boolean;
  onResumeSave: () => void;
}

const HAIR_OPTIONS: Array<{ id: HairStyle; label: string }> = [
  { id: 'wild', label: 'Wild Flowing' },
  { id: 'noble', label: 'Imperial Updo' },
  { id: 'ascetic', label: 'Simple Topknot' },
];

const MARK_OPTIONS: Array<{ id: FacialMark; label: string; desc: string }> = [
  { id: 'unmarked', label: 'Unmarked', desc: 'Clean youth visage' },
  { id: 'scar', label: 'Battle Scar', desc: 'Painted blade scar (Age 16+)' },
  { id: 'dao', label: 'Crimson Dao Mark', desc: 'Unmarked portrait' },
];

const ROBE_OPTIONS: Array<{ id: RobePalette; label: string }> = [
  { id: 'ivory_jade', label: 'Ivory & Jade' },
  { id: 'ink_bronze', label: 'Ink & Bronze' },
  { id: 'crimson_obsidian', label: 'Crimson & Obsidian' },
];

function randomElements(count: number): ElementId[] {
  const pool = [...ROOTS_CONFIG.elements];
  const picked: ElementId[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

export function CreationScreen({ onConfirm, hasExistingSave, onResumeSave }: CreationScreenProps) {
  const [name, setName] = useState('Xiao Chen');
  const [gender, setGender] = useState<Gender>('male');
  const [hairStyle, setHairStyle] = useState<HairStyle>('wild');
  const [facialMark, setFacialMark] = useState<FacialMark>('unmarked');
  const [robePalette, setRobePalette] = useState<RobePalette>('ivory_jade');
  const [rootTier, setRootTier] = useState<RootTierId>('dual');
  const [rootElements, setRootElements] = useState<ElementId[]>(['Metal', 'Water']);
  const [rootVariant, setRootVariant] = useState<VariantId | null>(null);
  const [fateTraitId, setFateTraitId] = useState<string>(FATE_TRAITS[0].id);
  const [previewAge, setPreviewAge] = useState<number>(10);

  const selectedTier = ROOTS_CONFIG.tiers.find((t) => t.id === rootTier)!;
  const selectedVariant = rootVariant ? ROOTS_CONFIG.variants.find((v) => v.id === rootVariant) : null;
  const selectedTrait = FATE_TRAITS.find((t) => t.id === fateTraitId)!;

  const handleSelectTier = (id: RootTierId) => {
    setRootTier(id);
    const tier = ROOTS_CONFIG.tiers.find((t) => t.id === id)!;
    if (id === 'variant') {
      setRootVariant('sword');
      setRootElements(['Metal']);
    } else {
      setRootVariant(null);
      setRootElements(randomElements(tier.elementCount));
    }
  };

  const handleRollRoot = () => {
    const roll = Math.random();
    let tierId: RootTierId = 'mixed';
    if (roll < 0.22) tierId = 'mortal';
    else if (roll < 0.56) tierId = 'mixed';
    else if (roll < 0.8) tierId = 'dual';
    else if (roll < 0.93) tierId = 'heavenly';
    else tierId = 'variant';
    handleSelectTier(tierId);
    if (tierId === 'variant') {
      const v = ROOTS_CONFIG.variants[Math.floor(Math.random() * ROOTS_CONFIG.variants.length)];
      setRootVariant(v.id);
    }
  };

  const portraitSrc = resolvePortraitPath({ gender, age: previewAge, facialMark });

  const [step, setStep] = useState(-1);
  const [guide, setGuide] = useState(false);
  const chapters = ['Identity', 'Spiritual root', 'Fate trait'];
  const go = (next: number) => {
    setStep(next);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.opening h1')?.focus());
  };

  if (step < 0) return (
    <main className="title-scene">
      <div className="title-copy">
        <div className="title-seal" lang="zh">江湖至尊</div>
        <h1 tabIndex={-1}>Sovereign <em>of the</em> Jianghu</h1>
        <div className="title-rule" aria-hidden="true">◆</div>
        {guide ? <div className="guide">
          <h2>The first season</h2>
          <p>Qi gathers as you play. Use it to advance your Qi realm or temper your body in the Sanctuary.</p>
          <p>Spend two actions each season. Resolve the dilemma before turning the season, or accept its default outcome.</p>
          <p>Your life saves automatically in this browser.</p>
          <button onClick={() => setGuide(false)}><ArrowLeft size={17}/> Back</button>
        </div> : <div className="title-actions">
          {hasExistingSave && <button className="start" onClick={onResumeSave}><Play size={18}/> Continue life</button>}
          <button className={hasExistingSave ? '' : 'start'} onClick={() => go(0)}>New journey <ArrowRight size={19}/></button>
          <button onClick={() => setGuide(true)}><BookOpen size={17}/> How to play</button>
        </div>}
      </div>
    </main>
  );

  return (
    <div className="creation-shell">
      <div className="creation-card ink-panel-strong">
        <div className="stack identity">
          <div className="portrait-frame">
            <img src={portraitSrc} alt={`${gender} portrait preview`} />
            <div className="portrait-caption">
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>
                {name.trim() || 'Xiao Chen'}
              </div>
              <div className="tiny">
                {previewAge <= 15
                  ? 'Child (Ages 10–15)'
                  : previewAge <= 35
                    ? 'Youth / Prime (Ages 16–35)'
                    : 'Grandmaster (Ages 36+)'}
                {' · '}
                {facialMark === 'unmarked'
                  ? 'Unmarked'
                  : facialMark === 'scar'
                    ? 'Battle Scar'
                    : 'Dao Mark'}
              </div>
            </div>
          </div>

          <div>
            <span className="field-label">Portrait preview</span>
            <div className="row">
              {[
                { age: 10, label: 'Age 10' },
                { age: 22, label: 'Age 22' },
                { age: 50, label: 'Age 50' },
              ].map((m) => (
                <button
                  key={m.age}
                  type="button"
                  aria-pressed={previewAge === m.age} className={`btn ${previewAge === m.age ? 'btn-primary' : ''}`}
                  style={{ flex: 1, padding: '6px 8px', fontSize: 12 }}
                  onClick={() => setPreviewAge(m.age)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

        </div>
        <div className="stack choices">
          <div className="chapters">
            {chapters.map((label,i) => <button key={label} aria-current={step===i?'step':undefined} onClick={() => go(i)}>0{i+1} · {label}</button>)}
          </div>
          <h1 tabIndex={-1}>{['Create your cultivator','Awaken your root','Choose your fate'][step]}</h1>
          {step === 0 && <>
          <div className="grid-2">
            <div>
              <label className="field-label" htmlFor="cult-name">
                Cultivator Name
              </label>
              <input
                id="cult-name"
                className="text-input"
                value={name}
                maxLength={24}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter name..."
              />
            </div>
            <div>
              <span className="field-label">Gender</span>
              <div className="row">
                <button
                  type="button"
                  aria-pressed={gender === 'male'} className={`btn ${gender === 'male' ? 'btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setGender('male')}
                >
                  Male
                </button>
                <button
                  type="button"
                  aria-pressed={gender === 'female'} className={`btn ${gender === 'female' ? 'btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setGender('female')}
                >
                  Female
                </button>
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div>
              <span className="field-label">Hair Style</span>
              <select
                className="select-input" aria-label="Hair style"
                value={hairStyle}
                onChange={(e) => setHairStyle(e.target.value as HairStyle)}
              >
                {HAIR_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="field-label">Robe & Aura Palette</span>
              <select
                className="select-input" aria-label="Robe palette"
                value={robePalette}
                onChange={(e) => setRobePalette(e.target.value as RobePalette)}
              >
                {ROBE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="field-label">Facial mark</span>
            <div className="option-grid">
              {MARK_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={facialMark === o.id} className={`option-tile ${facialMark === o.id ? 'selected' : ''}`}
                  onClick={() => {
                    setFacialMark(o.id);
                    if (o.id !== 'unmarked' && previewAge < 16) setPreviewAge(22);
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{o.label}</div>
                  <div className="tiny">{o.desc}</div>
                </button>
              ))}
            </div>
          </div>

          </>}
          {step === 1 &&
          <div>
            <div className="row-between" style={{ marginBottom: 6 }}>
              <span className="field-label" style={{ margin: 0 }}>
                Awakened Spiritual Root
              </span>
              <button type="button" className="btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={handleRollRoot}>
                <Dices size={13} />
                Roll Fate
              </button>
            </div>
            <div className="option-grid">
              {ROOTS_CONFIG.tiers.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  aria-pressed={rootTier === tier.id} className={`option-tile ${rootTier === tier.id ? 'selected' : ''}`}
                  onClick={() => handleSelectTier(tier.id)}
                >
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{tier.name}</div>
                  <div className="tiny">{tier.qiMultiplier.toFixed(1)}x Qi Speed</div>
                </button>
              ))}
            </div>

            {rootTier === 'variant' && (
              <div className="row" style={{ marginTop: 8 }}>
                {ROOTS_CONFIG.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={rootVariant === v.id} className={`btn ${rootVariant === v.id ? 'btn-primary' : ''}`}
                    style={{ fontSize: 12, padding: '5px 10px' }}
                    onClick={() => setRootVariant(v.id)}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            )}

            <div className="ink-panel card-pad" style={{ marginTop: 8, padding: '10px 12px' }}>
              <div className="row-between">
                <strong style={{ fontSize: 13, color: 'var(--accent-strong)' }}>
                  {selectedTier.name}
                  {selectedVariant ? ` · ${selectedVariant.name}` : ` · ${rootElements.join(' / ')}`}
                </strong>
                <span className="badge">{selectedTier.qiMultiplier.toFixed(1)}x Speed</span>
              </div>
              <div className="tiny" style={{ marginTop: 4 }}>
                <strong style={{ color: 'var(--success)' }}>Strength:</strong>{' '}
                {selectedVariant ? selectedVariant.bonus : selectedTier.strength}
              </div>
              <div className="tiny" style={{ marginTop: 2 }}>
                <strong style={{ color: 'var(--danger)' }}>Drawback:</strong>{' '}
                {selectedVariant ? selectedVariant.drawback : selectedTier.drawback}
              </div>
              <div className="tiny" style={{ marginTop: 2 }}>
                <strong style={{ color: 'var(--accent-strong)' }}>First Decision:</strong>{' '}
                {selectedTier.distinctiveChoice}
              </div>
            </div>
          </div>

          }
          {step === 2 && <>
          <div>
            <span className="field-label">Starting gift</span>
            <div className="grid-2" style={{ gap: 8 }}>
              {FATE_TRAITS.map((trait) => (
                <button
                  key={trait.id}
                  type="button"
                  aria-pressed={fateTraitId === trait.id} className={`option-tile ${fateTraitId === trait.id ? 'selected' : ''}`}
                  onClick={() => setFateTraitId(trait.id)}
                >
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{trait.name}</div>
                  <div className="tiny">{trait.effectLabel}</div>
                </button>
              ))}
            </div>
            <div className="tiny" style={{ marginTop: 4 }}>{selectedTrait.summary}</div>
          </div>

          <div className="review">{name.trim() || 'Xiao Chen'} · Age 10 · {selectedTier.name} · {selectedVariant?.name ?? rootElements.join(' / ')}</div>
          </>}
          <div className="creation-controls">
            <button className="btn" onClick={() => go(step-1)}><ArrowLeft size={16}/> {step ? 'Back' : 'Title'}</button>
            {step < 2 ? <button className="btn btn-primary" onClick={() => go(step+1)}>
              {chapters[step+1]} <ArrowRight size={16}/>
            </button> : <button className="btn btn-primary" onClick={() => {
              if (hasExistingSave && !window.confirm('Replace your saved life with this new journey?')) return;
              onConfirm({ name: name.trim() || 'Xiao Chen', gender, hairStyle, facialMark, robePalette,
                rootTier, rootElements, rootVariant, fateTraitId });
            }}><Sparkles size={16}/> Begin life</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
