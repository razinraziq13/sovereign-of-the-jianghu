import {
  COURT_BILLS, COURT_FACTIONS, VOID_SITES, expeditionPayout, frontierBlocker,
  frontierState, legislativeSupport, voidDanger,
} from '../engine/frontier';
import type { CourtBill, CourtFaction, FrontierAction, VoidSite } from '../engine/frontier';
import type { GameState } from '../engine/types';

interface FrontierProps {
  state: GameState;
  onAction: (action: FrontierAction) => void;
}

function FrontierButton({ state, onAction, action, text, primary = false }: FrontierProps & {
  action: FrontierAction;
  text: string;
  primary?: boolean;
}) {
  const blocked = frontierBlocker(state, action);
  return <div className="crossing-control">
    <button className={`btn ${primary ? 'btn-primary' : ''}`} disabled={!!blocked}
      onClick={() => onAction(action)}>{text}</button>
    {blocked && <span className="tiny">{blocked}</span>}
  </div>;
}

export function CourtPanel({ state, onAction }: FrontierProps) {
  const frontier = frontierState(state);
  const factions = Object.keys(COURT_FACTIONS) as CourtFaction[];
  const bills = Object.keys(COURT_BILLS) as CourtBill[];
  return <div className="stack">
    <div className="province-illustration court-illustration">
      <div><h3>Supreme Heavenly Court</h3><p>Win support in the assembly and decide the rules for the crossings.</p></div>
    </div>
    <div className="crossings-status">
      <strong>Allegiance: {frontier.faction ? COURT_FACTIONS[frontier.faction].name : 'Independent'}</strong>
      <span>{state.upperRealm.immortalCrystals.toLocaleString()} crystals · {state.calendar.actionsRemaining} seasonal actions</span>
      {state.lastEventMessage && <span role="status">{state.lastEventMessage}</span>}
    </div>
    <h3 className="section-title">Court factions</h3>
    <div className="crossings-grid">
      {factions.map(id => {
        const faction = COURT_FACTIONS[id];
        return <section className="ink-panel card-pad stack" key={id}>
          <h3>{faction.name}</h3>
          <p>{faction.patron} · {frontier.influence[id]} influence</p>
          <p>{faction.perk} Members gain one extra vote on this faction’s motions.</p>
          <FrontierButton state={state} onAction={onAction} action={{ type: 'join', faction: id }}
            text={frontier.faction === id ? 'Current allegiance' : `Join ${faction.name} · 1 action`} />
          <FrontierButton state={state} onAction={onAction} action={{ type: 'lobby', faction: id }}
            text={`Lobby ${faction.patron} · 1 action, 20 crystals`} />
        </section>;
      })}
    </div>
    <h3 className="section-title">Assembly motions</h3>
    <p className="tiny">One motion may pass per season. A majority takes five votes. Each point of influence spent with the sponsor adds one vote.</p>
    <div className="crossings-grid">
      {bills.map(id => {
        const bill = COURT_BILLS[id];
        const needed = 5 - legislativeSupport(state, id, 0);
        return <section className="ink-panel card-pad stack" key={id}>
          <h3>{bill.name}</h3>
          <p>{frontier.laws[id] ? 'In force' : 'Proposed'} · Sponsored by {COURT_FACTIONS[bill.sponsor].name}</p>
          <p>{bill.effect}</p>
          <FrontierButton state={state} onAction={onAction} action={{ type: 'vote', bill: id, influence: needed }}
            text={`${frontier.laws[id] ? 'Repeal' : 'Pass'} ${bill.name} · 1 action, ${needed} influence`} primary />
        </section>;
      })}
    </div>
  </div>;
}

export function VoidPanel({ state, onAction }: FrontierProps) {
  const frontier = frontierState(state);
  const expedition = frontier.expedition;
  const site = expedition && VOID_SITES[expedition.site];
  const nextDepth = expedition && site?.depths[expedition.cleared];
  return <div className="stack">
    <div className="province-illustration void-illustration">
      <div><h3>Chaos Void</h3><p>Wardlight Outpost marks the last safe dock before the rift.</p></div>
    </div>
    <div className="crossings-status">
      <strong>{expedition ? `Camp at ${site!.name}` : 'Wardlight Outpost'}</strong>
      <span>{state.upperRealm.immortalCrystals.toLocaleString()} crystals · {state.calendar.actionsRemaining} seasonal actions</span>
      {state.lastEventMessage && <span role="status">{state.lastEventMessage}</span>}
    </div>
    {expedition ? <section className="ink-panel card-pad stack">
      <h3 className="section-title">{site!.name}</h3>
      <p>{expedition.cleared} of {site!.depths.length} depths cleared · Unbanked finds worth {expeditionPayout(state, expedition.crystals)} crystals and {expedition.qi.toLocaleString()} Immortal Qi.</p>
      {nextDepth ? <>
        <p>{nextDepth.name} · {voidDanger(state, expedition)}% chance of losing your unbanked finds and retreating.</p>
        <FrontierButton state={state} onAction={onAction} action={{ type: 'explore' }}
          text={`Explore ${nextDepth.name} · 1 action`} primary />
      </> : <p>You reached the deepest chamber. Extract to record the site as fully explored.</p>}
      <FrontierButton state={state} onAction={onAction} action={{ type: 'extract' }}
        text={expedition.cleared ? 'Extract with finds' : 'Return to outpost'} />
    </section> : <>
      <div className="crossings-grid">
        {(Object.keys(VOID_SITES) as VoidSite[]).map(id => {
          const entry = VOID_SITES[id];
          return <section className="ink-panel card-pad stack" key={id}>
            <h3>{entry.name}</h3>
            <p>{id === 'lantern' ? 'Search a fallen skyship for its last cargo.' : 'Enter a sealed archive beyond the frontier wards.'}</p>
            <p>{entry.depths.length} depths · {voidDanger(state, { site: id, cleared: 0, crystals: 0, qi: 0 })}% initial risk
              {frontier.voidRecord.completed[id] > 0 && ` · Fully explored ${frontier.voidRecord.completed[id]} time(s)`}</p>
            <FrontierButton state={state} onAction={onAction} action={{ type: 'prepare', site: id }}
              text={`Prepare ${entry.name} · 1 action, ${entry.supply} crystals`} primary />
          </section>;
        })}
      </div>
      <p className="tiny">Wardens, Court protection, Dao training, and the Star Junk improve your odds. You can wait at camp for the next season or extract at any depth.</p>
      {frontier.voidRecord.lastResult && <p className="tiny">Last expedition: {frontier.voidRecord.lastResult}</p>}
    </>}
  </div>;
}
