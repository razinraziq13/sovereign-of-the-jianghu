import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Dumbbell,
  Flame,
  Hammer,
  ScrollText,
  Sparkles,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  MAX_SEASON_PASSIVE_SECONDS,
  SEASONS,
  getDilemmaDef,
  getRealm,
  getRootTier,
  getVariantDef,
} from '../engine/data';
import {
  calcBreakthroughBreakdown,
  calcSubRealmStepCost,
  formatNumber,
  getAlignmentLabel,
  resolvePortraitPath,
} from '../engine/formulas';
import type { SeasonalActionKind } from '../engine/simulation';
import type { GameState } from '../engine/types';

interface SanctuaryScreenProps {
  state: GameState;
  offlineNotice: { seconds: number; qi: number } | null;
  onDismissOfflineNotice: () => void;
  onAllocateQi: (path: 'qi' | 'body', amount?: number) => void;
  onAttemptBreakthrough: () => void;
  onPerformAction: (action: SeasonalActionKind) => void;
  onResolveDilemma: (choiceIndex: number) => void;
  onAdvanceSeason: () => void;
  onOpenRealms: () => void;
}

function StageArc({ level }: { level: number }) {
  return (
    <g aria-hidden="true">
      {Array.from({length: 10}, (_, i) => (
        <rect key={i} x="108" y="17" width="8" height="8" rx="1"
          transform={`rotate(${(i - 4.5) * 13} 112 112) rotate(45 112 21)`}
          stroke="#f3d799" fill={i < level ? '#ffe3a0' : '#102823'} />
      ))}
    </g>
  );
}

export function SanctuaryScreen({
  state,
  offlineNotice,
  onDismissOfflineNotice,
  onAllocateQi,
  onAttemptBreakthrough,
  onPerformAction,
  onResolveDilemma,
  onAdvanceSeason,
  onOpenRealms,
}: SanctuaryScreenProps) {
  const { cultivator, calendar } = state;
  const [showDilemma, setShowDilemma] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const root = getRootTier(cultivator.rootTier);
  const variant = getVariantDef(cultivator.rootVariant);
  const qiStepCost = calcSubRealmStepCost(cultivator.qiPath.tierIndex);
  const bodyStepCost = calcSubRealmStepCost(cultivator.bodyPath.tierIndex);
  const qiPct = Math.min(100, (cultivator.qiPath.storedQi / qiStepCost) * 100);
  const bodyPct = Math.min(100, (cultivator.bodyPath.storedQi / bodyStepCost) * 100);

  const readyToBreakthrough =
    !cultivator.qiPath.mastered &&
    cultivator.qiPath.subRealm === 10 &&
    cultivator.qiPath.storedQi + 1e-6 >= qiStepCost;
  const breakdown = calcBreakthroughBreakdown(state);
  const dilemma = getDilemmaDef(calendar.activeDilemmaId);
  const dilemmaUnresolved = calendar.dilemmaResolvedChoice === null;
  const remainingSec = Math.max(0, Math.round(MAX_SEASON_PASSIVE_SECONDS - calendar.seasonCreditedSeconds));
  const nextSeason = SEASONS[(calendar.seasonIndex + 1) % 4];
  const nextYear = calendar.seasonIndex === 3 ? calendar.year + 1 : calendar.year;

  const r = 104;
  const circumference = 2 * Math.PI * r;
  const qiDashOffset = circumference * (1 - qiPct / 100);
  const bodyDashOffset = circumference * (1 - bodyPct / 100);

  const qiRealmTitle = `${getRealm(cultivator.qiPath.tierIndex).qiName} ${cultivator.qiPath.subRealm}`;
  const bodyRealmTitle = `${getRealm(cultivator.bodyPath.tierIndex).bodyName} ${cultivator.bodyPath.subRealm}`;

  return (
    <section className="scenic-stage">
      {/* Offline Qi Banner */}
      {offlineNotice && offlineNotice.qi > 0 && (
        <div className="scenic-toast" style={{ position: 'relative', top: 0, left: 0, transform: 'none', margin: '0 auto 10px' }}>
          <span>
            While away, your meridians absorbed <strong>+{formatNumber(offlineNotice.qi)} Qi</strong> ({Math.round(offlineNotice.seconds)}s).
          </span>
          <button
            type="button"
            className="btn"
            style={{ padding: '2px 8px', fontSize: 11 }}
            onClick={onDismissOfflineNotice}
          >
            OK
          </button>
        </div>
      )}

      {/* 3-COLUMN SCENIC COMPOSITION (matching Reference Image 1) */}
      <div className="sanctuary-grid">
        {/* LEFT: Qi Realm Circular Medallion */}
        <div className="medallion-col">
          <div className="medallion-header">Qi Realm</div>
          <div className="realm-medallion">
            <svg className="medallion-ring-svg" viewBox="0 0 224 224" aria-hidden="true">
              <circle cx="112" cy="112" r={r} fill="none" stroke="rgba(232,207,144,0.18)" strokeWidth="5" />
              <circle
                cx="112"
                cy="112"
                r={r}
                fill="none"
                stroke="var(--border-bright)"
                strokeWidth="5"
                strokeDasharray={circumference}
                strokeDashoffset={qiDashOffset}
                strokeLinecap="round"
                transform="rotate(-90 112 112)"
              />
              <StageArc level={cultivator.qiPath.subRealm} />
            </svg>
            <div className="medallion-art">
              <svg viewBox="0 0 120 120" width="116" height="116" aria-hidden="true">
                <defs>
                  <radialGradient id="qiOrbGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#99fff0" stopOpacity="0.9" />
                    <stop offset="60%" stopColor="#35b39c" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#0f2c27" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="60" r="46" fill="url(#qiOrbGrad)" />
                <path
                  d="M28 60 C28 36, 56 26, 70 42 C84 58, 60 76, 44 66 C34 60, 44 46, 58 50"
                  fill="none"
                  stroke="#a4fff0"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  opacity="0.9"
                />
                <path
                  d="M92 60 C92 84, 64 94, 50 78 C36 62, 60 44, 76 54 C86 60, 76 74, 62 70"
                  fill="none"
                  stroke="#f5dc93"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  opacity="0.88"
                />
                <text
                  x="60"
                  y="68"
                  textAnchor="middle"
                  fill="#fff7de"
                  fontSize="30"
                  fontFamily="Noto Serif SC, serif"
                  fontWeight="700"
                >
                  道
                </text>
              </svg>
            </div>
            <div className="medallion-sublabel">{qiRealmTitle}</div>
          </div>

          <button
            type="button"
            className="medallion-action-btn"
            disabled={
              !cultivator.alive ||
              cultivator.qiPath.mastered ||
              (readyToBreakthrough ? calendar.actionsRemaining <= 0 : cultivator.qiReserve < 1)
            }
            onClick={() => (readyToBreakthrough ? onAttemptBreakthrough() : onAllocateQi('qi'))}
          >
            <Zap size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {readyToBreakthrough ? 'Overcome Tribulation' : 'Channel Qi'}
          </button>

          <div className="medallion-meta-pill">
            <span>{readyToBreakthrough ? `Odds: ${breakdown.finalOdds}% (1 Action)` : `${qiPct.toFixed(0)}% to next stage`}</span>
          </div>
        </div>

        {/* CENTER: Cultivator Shrine & Compact Floating Actions */}
        <div className="center-shrine">
          <div className="shrine-aura-wrap">
            <div className="shrine-aura-ring" />
            <div className="shrine-portrait-card">
              <img src={resolvePortraitPath(cultivator)} alt={cultivator.name} />
              <div className="shrine-portrait-footer">
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#fff4d8' }}>
                  {root.name}{variant ? ` · ${variant.name}` : ''}
                </div>
                <div className="tiny" style={{ color: 'var(--accent-strong)', fontSize: 11 }}>
                  {getAlignmentLabel(cultivator.karma)} · +{calendar.seasonQiRate.toFixed(2)} Qi/s
                </div>
              </div>
            </div>
          </div>

          {/* Floating pill bar — leaves the beautiful painted mountain visible! */}
          <div className="shrine-quick-controls">
            <button
              type="button"
              className="scenic-pill-btn"
              disabled={calendar.actionsRemaining <= 0 || !cultivator.alive}
              onClick={() => onPerformAction('meditate')}
            >
              <Sparkles size={13} />
              Meditate (+{Math.round(calendar.seasonQiRate * 300)} Qi)
            </button>

            <button
              type="button"
              className="scenic-pill-btn"
              onClick={() => setShowActions(true)}
            >
              <Briefcase size={13} />
              Actions ({calendar.actionsRemaining})
            </button>

            <button
              type="button"
              className="scenic-pill-btn"
              onClick={() => setShowDilemma(true)}
            >
              {dilemmaUnresolved && <span className="pulse-dot" />}
              <ScrollText size={13} />
              {dilemmaUnresolved ? 'Seasonal Dilemma' : 'Dilemma Resolved'}
            </button>

            <button
              type="button"
              className="scenic-pill-btn primary"
              disabled={!cultivator.alive}
              onClick={onAdvanceSeason}
            >
              {nextSeason} Y{nextYear}
              <ArrowRight size={13} />
            </button>
          </div>
        </div>

        {/* RIGHT: Body Refining Circular Medallion */}
        <div className="medallion-col">
          <div className="medallion-header">Body Refining</div>
          <div className="realm-medallion">
            <svg className="medallion-ring-svg" viewBox="0 0 224 224" aria-hidden="true">
              <circle cx="112" cy="112" r={r} fill="none" stroke="rgba(232,207,144,0.18)" strokeWidth="5" />
              <circle
                cx="112"
                cy="112"
                r={r}
                fill="none"
                stroke="#e8c373"
                strokeWidth="5"
                strokeDasharray={circumference}
                strokeDashoffset={bodyDashOffset}
                strokeLinecap="round"
                transform="rotate(-90 112 112)"
              />
              <StageArc level={cultivator.bodyPath.subRealm} />
            </svg>
            <div className="medallion-art">
              {/* Golden Meridian Silhouette SVG */}
              <svg viewBox="0 0 120 120" width="114" height="114" aria-hidden="true">
                <circle cx="60" cy="60" r="46" fill="rgba(219, 179, 94, 0.14)" stroke="rgba(240, 210, 140, 0.35)" strokeWidth="1.2" />
                <circle cx="60" cy="28" r="10" fill="none" stroke="#f3d284" strokeWidth="2.2" />
                <path
                  d="M42 48 C42 42, 78 42, 78 48 L82 78 L72 78 L69 56 L69 96 L62 96 L60 72 L58 96 L51 96 L51 56 L48 78 L38 78 Z"
                  fill="rgba(243, 210, 132, 0.2)"
                  stroke="#f3d284"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Glowing meridian points */}
                <circle cx="60" cy="48" r="3" fill="#fff3c4" />
                <circle cx="60" cy="60" r="3.5" fill="#99fff0" />
                <circle cx="24" cy="46" r="6" fill="rgba(243,210,132,0.16)" stroke="#e8c373" strokeWidth="1.2" />
                <circle cx="96" cy="46" r="6" fill="rgba(243,210,132,0.16)" stroke="#e8c373" strokeWidth="1.2" />
                <circle cx="24" cy="74" r="6" fill="rgba(243,210,132,0.16)" stroke="#e8c373" strokeWidth="1.2" />
                <circle cx="96" cy="74" r="6" fill="rgba(243,210,132,0.16)" stroke="#e8c373" strokeWidth="1.2" />
              </svg>
            </div>
            <div className="medallion-sublabel">{bodyRealmTitle}</div>
          </div>

          <button
            type="button"
            className="medallion-action-btn jade"
            disabled={!cultivator.alive || cultivator.bodyPath.mastered || cultivator.qiReserve < 1}
            onClick={() => onAllocateQi('body')}
          >
            <Hammer size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Temper Flesh
          </button>

          <div className="medallion-meta-pill">
            <span>{bodyPct.toFixed(0)}% · +{breakdown.bodyBonus}% odds</span>
          </div>
        </div>
      </div>

      {/* BOTTOM QI PROGRESS DOCK & ATMOSPHERIC TICKER (Reference Image 1) */}
      <div className="qi-progress-dock">
        <div className="qi-dock-bar">
          <div className="qi-dock-fill" style={{ width: `${qiPct}%` }} />
          <div className="qi-dock-label">
            Qi Progress: {formatNumber(cultivator.qiPath.storedQi)} / {formatNumber(qiStepCost)} ({qiPct.toFixed(1)}%)
          </div>
        </div>
        <div className="qi-ticker">
          Year {calendar.year} · {SEASONS[calendar.seasonIndex]}: Absorbing mountain spirit Qi (+{calendar.seasonQiRate.toFixed(2)}/sec · {remainingSec}s left) · Breakthrough odds: {breakdown.finalOdds}%
          {state.relationships?.marriageType === 'love' && state.relationships.spouseId ? ' · Dual Cultivation (+40% Qi)' : ''}
          {!cultivator.alive ? ' · Life concluded' : ''}
        </div>
      </div>

      {/* Seasonal Dilemma Modal */}
      {showDilemma && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Seasonal Dilemma">
          <div className="modal-box ink-panel-strong stack">
            <div className="row-between">
              <h2 className="section-title">
                <span className="seal-stamp">劫</span>
                {dilemma.title}
              </h2>
              <button type="button" className="icon-square-btn" onClick={() => setShowDilemma(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <p className="muted" style={{ margin: 0, lineHeight: 1.55 }}>{dilemma.prompt}</p>

            {calendar.dilemmaResolvedChoice !== null ? (
              <div className="list-row" style={{ borderColor: 'var(--border-bright)' }}>
                <div className="row">
                  <CheckCircle2 size={16} color="var(--success)" />
                  <span style={{ fontSize: 13 }}>
                    Resolved: <strong>{dilemma.choices[calendar.dilemmaResolvedChoice]?.label}</strong>
                  </span>
                </div>
              </div>
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                {dilemma.choices.map((choice, idx) => {
                  const locked =
                    choice.requiresMinSpiritStones !== undefined &&
                    cultivator.spiritStones < choice.requiresMinSpiritStones;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className="option-tile"
                      disabled={locked || !cultivator.alive}
                      onClick={() => {
                        onResolveDilemma(idx);
                        setShowDilemma(false);
                      }}
                    >
                      <div className="row-between">
                        <strong style={{ fontSize: 13 }}>{choice.label}</strong>
                        {idx === dilemma.defaultChoiceIndex && <span className="tiny">Default</span>}
                      </div>
                      <div className="tiny" style={{ marginTop: 2 }}>{choice.summary}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Seasonal Actions Modal */}
      {showActions && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Seasonal Actions">
          <div className="modal-box ink-panel-strong stack">
            <div className="row-between">
              <h2 className="section-title">Seasonal Actions ({calendar.actionsRemaining} / {calendar.maxActions})</h2>
              <button type="button" className="icon-square-btn" onClick={() => setShowActions(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              {[
                {
                  id: 'meditate' as const,
                  icon: <Sparkles size={16} color="var(--accent-strong)" />,
                  title: 'Focused Meditation',
                  desc: `Gain +${Math.round(calendar.seasonQiRate * 300)} Qi (300s fixed rate).`,
                },
                {
                  id: 'body_drill' as const,
                  icon: <Dumbbell size={16} color="var(--accent-strong)" />,
                  title: 'Body Tempering Drills',
                  desc: cultivator.bodyPath.mastered ? 'Your Body Path is already mastered.' :
                    `Channel up to ${Math.round(calendar.seasonQiRate * 300)} Qi directly into Body Path.`,
                  unavailable: cultivator.bodyPath.mastered,
                },
                {
                  id: 'study_manual' as const,
                  icon: <BookOpen size={16} color="var(--accent-strong)" />,
                  title: 'Comprehend Scripture',
                  desc: 'Advance an owned manual toward Perfected mastery.',
                },
                {
                  id: 'calm_mind' as const,
                  icon: <Wind size={16} color="var(--accent-strong)" />,
                  title: 'Purge Heart Demons',
                  desc: '-12+ Heart Demons and -8 Pill Toxicity.',
                  unavailable: !cultivator.heartDemons && !cultivator.pillToxicity,
                },
                {
                  id: 'sect_duty' as const,
                  icon: <Briefcase size={16} color="var(--accent-strong)" />,
                  title: state.stronghold.orgId ? 'Organization Mission' : 'Village Errands',
                  desc: state.stronghold.orgId
                    ? `Earn +${30 + state.stronghold.rank * 8} Contribution & +${40 + state.stronghold.rank * 12} Stones.`
                    : 'Earn +65 Spirit Stones.',
                },
              ].map((act) => (
                <button
                  key={act.id}
                  type="button"
                  className="list-row"
                  style={{ width: '100%', textAlign: 'left', cursor: calendar.actionsRemaining > 0 && cultivator.alive ? 'pointer' : 'not-allowed' }}
                  disabled={calendar.actionsRemaining <= 0 || !cultivator.alive || act.unavailable}
                  onClick={() => {
                    onPerformAction(act.id);
                    setShowActions(false);
                  }}
                >
                  <div className="row">
                    {act.icon}
                    <div>
                      <strong style={{ fontSize: 13 }}>{act.title}</strong>
                      <div className="tiny">{act.desc}</div>
                    </div>
                  </div>
                  <span className="badge">1 Action</span>
                </button>
              ))}
              <button
                type="button"
                className="list-row"
                style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
                onClick={() => {
                  setShowActions(false);
                  onOpenRealms();
                }}
              >
                <div className="row">
                  <Zap size={16} color="var(--accent-strong)" />
                  <div>
                    <strong style={{ fontSize: 13 }}>Enter 5-Stage Secret Realm</strong>
                    <div className="tiny">Push-your-luck ruins for aged herbs, Spirit Stones & rare manuals.</div>
                  </div>
                </div>
                <span className="badge">Expedition</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {!cultivator.alive && (
        <div className="scenic-toast" style={{ borderColor: 'var(--danger)', color: '#ffb5b0' }}>
          <Flame size={15} />
          <span>{cultivator.deathCause} — Open Save to begin a new life.</span>
        </div>
      )}
    </section>
  );
}
