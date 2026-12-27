import {
  campaignBlocker, CELESTIAL_LAWS, decreeDutyAt, upperCampaign,
} from '../engine/campaign';
import type { CampaignAction, CelestialLaw } from '../engine/campaign';
import { BROKEN_SEA, PORT_NAMES } from '../engine/crossings';
import { seasonLabel } from '../engine/people';
import { numberedUpperStage, upperRealmLabel } from '../engine/system10';
import type { GameState } from '../engine/types';

interface CampaignProps {
  state: GameState;
  onAction: (action: CampaignAction) => void;
}

function CampaignButton({ state, onAction, action, children }: CampaignProps & { action: CampaignAction; children: string }) {
  const blocker = campaignBlocker(state, action);
  return <div className="crossing-control">
    <button className="btn btn-primary" disabled={!!blocker} onClick={() => onAction(action)}>{children}</button>
    {blocker && <span className="tiny">{blocker}</span>}
  </div>;
}

export function OuterProvince({ state, onAction }: CampaignProps) {
  const domain = state.upperRealm.domain;
  const sea = domain === BROKEN_SEA;
  const campaign = upperCampaign(state);
  return <div className="stack">
    <div className={`province-illustration ${sea ? 'broken-sea-illustration' : 'borderlands-illustration'}`}>
      <div><h3>{PORT_NAMES[domain]}</h3>
        <p>{sea ? 'Driftwood Harbor gives the Free Pilots shelter between storms.' : 'Independent settlements gather at the Treaty Gate.'}</p>
      </div>
    </div>
    <div className="crossings-status">
      <strong>{state.upperRealm.immortalCrystals.toLocaleString()} crystals · {state.calendar.actionsRemaining} seasonal actions</strong>
      {state.lastEventMessage && <span role="status">{state.lastEventMessage}</span>}
    </div>
    {sea ? <div className="crossings-grid">
      <section className="ink-panel card-pad stack">
        <h3>Lost Fleet</h3>
        <p>Escort trapped ships to clear the Heaven Immortal trial and earn a Free Pilots’ seal. The seal reduces Wreckline tolls by 15 crystals.</p>
        {campaign.rescuedFleet ? <strong>Fleet rescued</strong> : <CampaignButton state={state} onAction={onAction} action={{ type: 'rescue' }}>Rescue the Lost Fleet · 1 action, 45 crystals</CampaignButton>}
      </section>
      <section className="ink-panel card-pad stack">
        <h3>Beacon Island</h3>
        <p>Relight the beacon to clear the Heaven Immortal trial and make Stormbreak a year-round one-season voyage.</p>
        {campaign.repairedBeacon ? <strong>Beacon restored</strong> : <CampaignButton state={state} onAction={onAction} action={{ type: 'beacon' }}>Restore the beacon · 1 action, 65 crystals</CampaignButton>}
      </section>
      <section className="ink-panel card-pad stack">
        <h3>Driftwood Harbor</h3>
        <p>Haul wreckage back for the harbor shipwrights once per season.</p>
        <CampaignButton state={state} onAction={onAction} action={{ type: 'salvage' }}>Take salvage commission · 1 action, earn 90 crystals</CampaignButton>
      </section>
    </div> : <div className="crossings-grid">
      <section className="ink-panel card-pad stack">
        <h3>Treaty Gate</h3>
        <p>Fund joint relief for the settlements. The treaty clears the Golden Immortal and Immortal King trials and reduces Pilgrim Road and Lantern Bridge tolls by 15 crystals.</p>
        {campaign.borderTreaty ? <strong>Borderlands Treaty in force</strong> : <CampaignButton state={state} onAction={onAction} action={{ type: 'treaty' }}>Sign the Borderlands Treaty · 1 action, 100 crystals</CampaignButton>}
      </section>
      <section className="ink-panel card-pad stack">
        <h3>Pilgrim Rest</h3>
        <p>Hear a dispute between travelers and settle a sanctuary petition once per season.</p>
        <CampaignButton state={state} onAction={onAction} action={{ type: 'petition' }}>Hear a petition · 1 action, earn 65 crystals and 80 Faith</CampaignButton>
      </section>
    </div>}
    {decreeDutyAt(state, domain).map(duty => <CampaignButton key={duty.index} state={state} onAction={onAction}
      action={{ type: 'resolve', duty: duty.index }}>{`${duty.text} · 1 action, ${duty.cost} crystals`}</CampaignButton>)}
  </div>;
}

export function CelestialLegacy({ state, onAction }: CampaignProps) {
  const ur = state.upperRealm;
  const campaign = upperCampaign(state);
  const decree = campaign.decree;
  const law = decree && CELESTIAL_LAWS[decree.law];
  const eligible = ur.immortalRealm === 12 && numberedUpperStage(ur) === 10;
  return <div className="stack">
    <h3 className="section-title">Celestial Legacy</h3>
    <strong>{upperRealmLabel(ur)}</strong>
    {decree && law ? <div className="crossings-status">
      <strong>{decree.status === 'resolved' ? 'Upper Realm campaign complete' : law.crisis}</strong>
      <span>{law.name} · {decree.status === 'active' ? `Deadline ${seasonLabel(decree.deadline)}` : decree.status === 'failed' ? 'Deadline missed. You can renew or change the decree at the Court.' : 'Your celestial law is in force. You can continue playing.'}</span>
      {state.lastEventMessage && <span role="status">{state.lastEventMessage}</span>}
    </div> : <p className="tiny">At Immortal Emperor 10, travel to the Heavenly Court to proclaim a law. Its first crisis tests how you uphold it across two ports.</p>}
    {decree?.status === 'active' && law && <div className="crossings-grid">
      {law.duties.map((duty, index) => <section className="ink-panel card-pad stack" key={duty.port}>
        <h3>{PORT_NAMES[duty.port]}</h3>
        <p>{duty.text}.</p>
        {decree.completed.includes(index) ? <strong>Completed</strong> :
          <CampaignButton state={state} onAction={onAction} action={{ type: 'resolve', duty: index }}>
            {`Fulfill obligation · 1 action, ${duty.cost} crystals`}
          </CampaignButton>}
      </section>)}
    </div>}
    {(!decree || decree.status === 'failed') && <div className="crossings-grid">
      {(Object.keys(CELESTIAL_LAWS) as CelestialLaw[]).map(id => <section key={id} className="ink-panel card-pad stack">
        <h3>{CELESTIAL_LAWS[id].name}</h3>
        <p>{CELESTIAL_LAWS[id].summary}</p>
        <p>First crisis: {CELESTIAL_LAWS[id].crisis}.</p>
        {eligible && <CampaignButton state={state} onAction={onAction} action={{ type: 'proclaim', law: id }}>Proclaim law · 1 action</CampaignButton>}
      </section>)}
    </div>}
  </div>;
}
