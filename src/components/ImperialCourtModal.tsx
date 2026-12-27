import { useState } from 'react';
import {
  AlertTriangle,
  Crown,
  Flame,
  Gavel,
  Landmark,
  Shield,
  Skull,
  Swords,
  X,
} from 'lucide-react';
import { formatNumber } from '../engine/formulas';
import { calcControlledRegionsCount } from '../engine/system9';
import type { GameState, ImperialTitleId } from '../engine/types';

interface ImperialCourtModalProps {
  state: GameState;
  onClose: () => void;
  onPayTribute: () => void;
  onSuppressThreat: () => void;
  onClaimTitle: (title: ImperialTitleId) => void;
  onDeclareOutlaw: (orgId: string) => void;
  onResolveRaid: (mode: 'fight' | 'bribe') => void;
  onOverthrowCourt: () => void;
}

const TITLE_CARDS: Array<{
  id: ImperialTitleId;
  name: string;
  req: string;
  benefit: string;
}> = [
  {
    id: 'royal_alchemist',
    name: 'Royal Alchemist / Imperial Smith',
    req: 'Standing >= +40 + yearly tribute (10 Pure Pills or 350 Stones)',
    benefit: '100% Business Tax Immunity + Imperial Treasury Auctions',
  },
  {
    id: 'grand_protector',
    name: 'Grand Protector General',
    req: 'Standing >= +65 + suppress 2 Demonic/Bandit threats',
    benefit: '+3,000 Vault Stones/season + Imperial Guard War Auxiliaries (+25%)',
  },
  {
    id: 'dynastic_advisor',
    name: 'Dynastic Advisor',
    req: 'Rank 10 Hegemon + Standing >= +85',
    benefit: 'Veto rival charters & declare enemy orgs Imperial Outlaws (-25% CP)',
  },
  {
    id: 'outlaw_overlord',
    name: 'Outlaw Jianghu Overlord',
    req: 'Standing <= -40 or Demonic Karma <= -30',
    benefit: 'Zero Imperial tax +300 Black Market monopoly/szn; Dragon-Guard raids & Bounties',
  },
];

export function ImperialCourtModal({
  state,
  onClose,
  onPayTribute,
  onSuppressThreat,
  onClaimTitle,
  onDeclareOutlaw,
  onResolveRaid,
  onOverthrowCourt,
}: ImperialCourtModalProps) {
  const { imperialCourt, cultivator, stronghold, calendar, worldOrgs } = state;
  const activeOrgs = worldOrgs.filter((o) => o.active && !imperialCourt.outlawedOrgIds.includes(o.id)).slice(0, 40);
  const [targetOrgId, setTargetOrgId] = useState(activeOrgs[0]?.id ?? '');
  const controlledRegions = calcControlledRegionsCount(state);
  const standingPct = Math.round(((imperialCourt.standing + 100) / 200) * 100);
  const activeDiscipleCount = state.disciples.filter((d) => !d.isNemesis).length;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Great Canglan Imperial Court">
      <div className="modal-box ink-panel-strong stack" style={{ width: 'min(860px, 100%)', maxHeight: '92vh' }}>
        <div className="row-between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <h2 className="section-title" style={{ flexWrap: 'wrap' }}>
              <Landmark size={17} />
              Great Canglan Imperial Citadel <span className="font-hanzi tiny" style={{ whiteSpace: 'nowrap' }}>朝廷</span>
            </h2>
            <div className="tiny">
              {imperialCourt.courtOverthrown
                ? 'Immortal Sovereign Empire crowned — permanent tax immunity and supreme authority.'
                : `Standing: ${imperialCourt.standing} · Active Title: ${imperialCourt.activeTitle.replace('_', ' ')} · Bounty: ${formatNumber(imperialCourt.bountyStones)} Stones`}
            </div>
          </div>
          <button type="button" className="icon-square-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {/* Standing Gauge */}
        <div className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
          <div className="row-between">
            <span className="tiny"><strong>-100</strong> Outlaw Rebel</span>
            <strong style={{ fontSize: 13, color: 'var(--accent-strong)' }}>
              Imperial Standing: {imperialCourt.standing >= 0 ? `+${imperialCourt.standing}` : imperialCourt.standing}
            </strong>
            <span className="tiny">Imperial Pillar <strong>+100</strong></span>
          </div>
          <div style={{ height: 10, borderRadius: 6, background: 'rgba(0,0,0,0.45)', border: '1px solid var(--border-subtle)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${standingPct}%`,
                height: '100%',
                background:
                  imperialCourt.standing <= -40
                    ? 'linear-gradient(90deg, #7a191f, #e05a5a)'
                    : 'linear-gradient(90deg, #327a66, #ebd18f)',
              }}
            />
          </div>
          <div className="row-between tiny">
            <span>Yearly Tribute Quota: <strong>{imperialCourt.yearlyQuotaMet ? 'Met' : 'Pending'}</strong></span>
            <span>Threats Suppressed: <strong>{imperialCourt.threatsSuppressed}</strong></span>
            <span>Regions Controlled: <strong>{controlledRegions} / 3+</strong></span>
          </div>
        </div>

        {/* Pending Dragon-Guard Raid Alert */}
        {imperialCourt.pendingRaid && (
          <div
            className="ink-panel card-pad stack"
            style={{
              gap: 8,
              padding: 12,
              borderColor: 'rgba(212, 68, 68, 0.85)',
              background: 'rgba(92, 18, 22, 0.55)',
            }}
          >
            <div className="row-between">
              <strong style={{ fontSize: 13, color: '#ffb5b0', display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={15} />
                Imperial Dragon-Guard Raid (Enemy CP {formatNumber(imperialCourt.pendingRaid.enemyCP)})
              </strong>
              <span className="badge badge-danger">Tier {imperialCourt.pendingRaid.tier}</span>
            </div>
            <div className="tiny" style={{ color: '#f3d4d2' }}>
              {imperialCourt.pendingRaid.note}{' '}
              {activeDiscipleCount > 0
                ? `Your ${activeDiscipleCount} Personal Disciple(s) act as Sworn Bodyguards (+35% survival & CP defense).`
                : 'Recruit Personal Disciples for +35% bodyguard defense.'}
            </div>
            <div className="row">
              <button type="button" className="btn btn-danger" onClick={() => onResolveRaid('fight')}>
                <Swords size={13} /> Fight Off Raiders
              </button>
              <button
                type="button"
                className="btn"
                disabled={cultivator.spiritStones < 300}
                onClick={() => onResolveRaid('bribe')}
              >
                Bribe Captain (300 Stones)
              </button>
            </div>
          </div>
        )}

        {/* Court Actions */}
        <div className="row">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!cultivator.alive || imperialCourt.courtOverthrown}
            onClick={onPayTribute}
          >
            <Crown size={13} />
            Pay Yearly Tribute (10 Pure Pills or 350 Stones)
          </button>
          <button
            type="button"
            className="btn btn-jade"
            disabled={!cultivator.alive || calendar.actionsRemaining <= 0 || imperialCourt.courtOverthrown}
            onClick={onSuppressThreat}
          >
            <Shield size={13} />
            Suppress Threat (1 Action)
          </button>
        </div>

        {/* Titles Grid */}
        <div className="grid-2" style={{ gap: 8 }}>
          {TITLE_CARDS.map((card) => {
            const active = imperialCourt.activeTitle === card.id;
            const outlaw = card.id === 'outlaw_overlord';
            return (
              <div key={card.id} className="ink-panel card-pad stack" style={{ gap: 6, padding: 12 }}>
                <div className="row-between">
                  <strong style={{ fontSize: 13, color: outlaw ? '#ffb5b0' : 'var(--accent-strong)' }}>
                    {card.name}
                  </strong>
                  {active && <span className="badge badge-success">Active</span>}
                </div>
                <div className="tiny">Req: {card.req}</div>
                <div className="tiny" style={{ color: 'var(--text-main)' }}>{card.benefit}</div>
                <button
                  type="button"
                  className={`btn ${outlaw ? 'btn-danger' : 'btn-primary'}`}
                  disabled={active || !cultivator.alive || imperialCourt.courtOverthrown}
                  onClick={() => onClaimTitle(card.id)}
                >
                  {active ? 'Current Title' : 'Claim Title'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Dynastic Advisor Outlaw Decree */}
        {imperialCourt.activeTitle === 'dynastic_advisor' && !imperialCourt.courtOverthrown && (
          <div className="ink-panel card-pad stack" style={{ gap: 8, padding: 12 }}>
            <strong style={{ fontSize: 13, color: 'var(--accent-strong)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Gavel size={14} /> Declare Imperial Outlaw
            </strong>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <select
                className="select-input"
                value={targetOrgId}
                onChange={(e) => setTargetOrgId(e.target.value)}
              >
                {activeOrgs.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name} ({org.region} · CP {formatNumber(org.power)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-danger"
                style={{ whiteSpace: 'nowrap' }}
                disabled={!targetOrgId}
                onClick={() => onDeclareOutlaw(targetOrgId)}
              >
                <Skull size={13} /> Outlaw (-25% CP)
              </button>
            </div>
          </div>
        )}

        {/* Endgame Overthrow Campaign */}
        <div className="ink-panel card-pad row-between" style={{ padding: 12 }}>
          <div>
            <strong style={{ fontSize: 13, color: 'var(--accent-strong)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Flame size={14} /> Overthrow Imperial Court
            </strong>
            <div className="tiny">
              Requires Rank 10 Hegemon (yours: {stronghold.rank}) and 3+ controlled regions (yours: {controlledRegions}). Rewards +5,000 Vault Stones.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-danger"
            disabled={imperialCourt.courtOverthrown || stronghold.rank < 10 || controlledRegions < 3}
            onClick={onOverthrowCourt}
          >
            {imperialCourt.courtOverthrown ? 'Empire Crowned' : 'Launch Campaign'}
          </button>
        </div>
      </div>
    </div>
  );
}
