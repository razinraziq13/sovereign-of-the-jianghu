import { Cloud, Coins, Compass, Crown, Flame, Save, ScrollText, Sparkles, Volume2, VolumeX, Wand2, Users } from 'lucide-react';
import { upperRealmLabel } from '../engine/system10';
import { SEASONS, getRealm } from '../engine/data';
import { formatNumber, resolvePortraitPath } from '../engine/formulas';
import type { GameState } from '../engine/types';

interface TopHudProps {
  state: GameState;
  audioOn: boolean;
  onToggleAudio: () => void;
  onOpenLegacy: () => void;
  onOpenWorldMap: () => void;
  onOpenUpperRealm: () => void;
  onOpenPeople: () => void;
  onOpenHistory: () => void;
  onOpenSave: () => void;
  onOpenCheats: () => void;
}

export function TopHud({ state, audioOn, onToggleAudio, onOpenLegacy, onOpenWorldMap, onOpenUpperRealm, onOpenPeople, onOpenHistory, onOpenSave, onOpenCheats }: TopHudProps) {
  const { cultivator, calendar } = state;
  const seasonName = SEASONS[calendar.seasonIndex];
  const qiRealmName = getRealm(cultivator.qiPath.tierIndex).qiName;
  const lifespanPct = cultivator.isEternal
    ? 100
    : Math.max(4, Math.min(100, ((cultivator.lifespan - cultivator.age) / cultivator.lifespan) * 100));

  return (
    <header className="ornate-topbar">
      {/* Left: Portrait Medallion & Name */}
      <div className="topbar-left">
        <div className="portrait-medallion">
          <img src={resolvePortraitPath(cultivator)} alt={cultivator.name} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div
            className="font-display"
            style={{
              fontWeight: 700,
              fontSize: 15,
              color: '#fff6e0',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {cultivator.name}
          </div>
          <div className="tiny" style={{ color: 'var(--accent-strong)', whiteSpace: 'nowrap' }}>
            {state.upperRealm.unlocked ? upperRealmLabel(state.upperRealm) : `${qiRealmName} ${cultivator.qiPath.subRealm}`}
          </div>
        </div>
      </div>

      {/* Center: Ornate Seasonal Crest Plaque */}
      <div className="topbar-center-plaque">
        <span className="font-hanzi" style={{ fontSize: 14, opacity: 0.85 }}>岁</span>
        <span>
          Year {calendar.year} · {seasonName}
        </span>
        <span className="font-hanzi" style={{ fontSize: 14, opacity: 0.85 }}>时</span>
      </div>

      {/* Right: Lifespan, Stones, Qi, Actions & Utility Icons */}
      <div className="topbar-right">
        <div className="hud-resource" title="Age and Lifespan">
          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
            Lifespan: <strong>{cultivator.age}</strong> /{' '}
            <strong>{cultivator.isEternal ? 'Eternal' : `${cultivator.lifespan} Yrs`}</strong>
          </span>
          <div className="hud-lifespan-bar">
            <div className="hud-lifespan-fill" style={{ width: `${lifespanPct}%` }} />
          </div>
        </div>

        <div className="row" style={{ gap: 6 }} title="Personal Spirit Stones">
          <Coins size={16} color="#7fe3ff" />
          <div className="hud-resource">
            <strong>{formatNumber(cultivator.spiritStones)}</strong>
            <span className="tiny" style={{ fontSize: 10 }}>Personal</span>
          </div>
        </div>

        {state.stronghold.orgId && (
          <div className="row" style={{ gap: 6 }} title="Organization Vault Stones">
            <Coins size={15} color="#f5dc8f" />
            <div className="hud-resource">
              <strong>{formatNumber(state.stronghold.vaultStones)}</strong>
              <span className="tiny" style={{ fontSize: 10 }}>Vault</span>
            </div>
          </div>
        )}

        <div className="row" style={{ gap: 6 }} title="Qi Reserve">
          <Sparkles size={15} color="#f5dc8f" />
          <div className="hud-resource">
            <strong>{formatNumber(cultivator.qiReserve)}</strong>
            <span className="tiny" style={{ fontSize: 10 }}>Qi</span>
          </div>
        </div>

        <div className="row" style={{ gap: 5 }} title="Heart Demons">
          <Flame size={15} color={cultivator.heartDemons >= 20 ? '#ff7c75' : '#e8b36d'} />
          <strong style={{ fontSize: 13 }}>{cultivator.heartDemons}</strong>
        </div>

        <div className="action-pips" title={`${calendar.actionsRemaining} Seasonal Actions Left`}>
          {Array.from({ length: calendar.maxActions }).map((_, i) => (
            <span
              key={i}
              className={`action-pip ${i < calendar.actionsRemaining ? 'filled' : ''}`}
            />
          ))}
        </div>

        <div className="row" style={{ gap: 5 }}>
          <button type="button" className="icon-square-btn" onClick={onOpenPeople} title="People" aria-label="People">
            <Users size={15} />
          </button>
          <button
            type="button"
            className="icon-square-btn"
            onClick={onToggleAudio}
            title={audioOn ? 'Mute Ambient Music' : 'Play Ambient Music'}
            aria-label={audioOn ? 'Mute Ambient Music' : 'Play Ambient Music'}
          >
            {audioOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button
            type="button"
            className="icon-square-btn"
            onClick={onOpenWorldMap}
            title="5-Region World Map (200 Orgs)"
            aria-label="5-Region World Map"
          >
            <Compass size={15} />
          </button>
          <button
            type="button"
            className="icon-square-btn"
            onClick={onOpenUpperRealm}
            title="Upper Immortal Realm (仙界)"
            aria-label="Upper Immortal Realm"
          >
            <Cloud size={15} />
          </button>
          <button
            type="button"
            className="icon-square-btn"
            onClick={onOpenLegacy}
            title="Succession and Reincarnation"
            aria-label="Succession and Reincarnation"
          >
            <Crown size={15} />
          </button>
          <button
            type="button"
            className="icon-square-btn"
            onClick={onOpenHistory}
            title="Jianghu History Book"
            aria-label="Jianghu History Book"
          >
            <ScrollText size={15} />
          </button>
          <button
            type="button"
            className="icon-square-btn"
            onClick={onOpenCheats}
            title="Cheat Mode (天道)"
            aria-label="Cheat Mode"
          >
            <Wand2 size={15} />
          </button>
          <button
            type="button"
            className="icon-square-btn"
            onClick={onOpenSave}
            title="Save and Transfer"
            aria-label="Save and Transfer"
          >
            <Save size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}
