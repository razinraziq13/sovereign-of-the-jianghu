import { useState } from 'react';
import {
  ACCORDS, CARGO, CONTACTS, PORT_NAMES, ROUTES, SKYSHIPS,
  contactLocation, crossingBlocker, crossingsState, routeDestination, routeTerms, NINE_STARS,
} from '../engine/crossings';
import type { Accord, ContactId, CrossingAction } from '../engine/crossings';
import { FIRST_DOMAIN } from '../engine/province';
import { seasonLabel } from '../engine/people';
import type { GameState } from '../engine/types';

export type CrossingTab = 'routes' | 'travelers' | 'dispute';
const TABS: Record<CrossingTab, string> = { routes: 'Sky routes', travelers: 'Travelers', dispute: 'Crossing dispute' };
const OUTCOMES: Record<Accord, string> = {
  court: 'Ask Registrar Lan in Azure Cloud and Astronomer Su in Nine Stars for their testimony. File the charter once both are on record.',
  free_ports: 'Speak to Captain Yan and deliver a market shipment between the ports. Use the delivery to negotiate a free passage agreement.',
  rescue: 'Load Azure medicines aboard a Star Junk, invite Physician Mei in Azure Cloud, and carry both to Nine Stars via Freewake.',
};

export function VoyagingNotice({ state }: { state: GameState }) {
  const voyage = state.upperRealm.crossings?.voyage;
  if (!voyage) return null;
  return <div className="crossings-status" role="status">
    <strong>Underway to {PORT_NAMES[voyage.destination]}</strong>
    <span>{ROUTES[voyage.route].name} · Arrival {seasonLabel(voyage.arrival)}. Advance the calendar to continue sailing.</span>
  </div>;
}

export function CrossingsPanel({ state, tab, onTab, onAction }: {
  state: GameState;
  tab: CrossingTab;
  onTab: (tab: CrossingTab) => void;
  onAction: (action: CrossingAction) => void;
}) {
  const crossing = crossingsState(state);
  const domain = state.upperRealm.domain;
  const port = crossing.port;
  const [conversation, setConversation] = useState<ContactId | null>(null);
  const ship = crossing.ship ? SKYSHIPS[crossing.ship] : null;
  const list = Object.entries(CONTACTS) as [ContactId, (typeof CONTACTS)[ContactId]][];
  const accordIds: Accord[] = ['court', 'free_ports', 'rescue'];

  const button = (action: CrossingAction, text: string, primary = false) => {
    const blocked = crossingBlocker(state, action);
    return <div className="crossing-control">
      <button className={`btn ${primary ? 'btn-primary' : ''}`} disabled={!!blocked}
        onClick={() => onAction(action)}>{text}</button>
      {blocked && <span className="tiny">{blocked}</span>}
    </div>;
  };

  return <div className="stack">
    <div className="crossings-controls" role="group" aria-label="Crossings sections">
      {(Object.keys(TABS) as CrossingTab[]).map(id => <button key={id} className="btn"
        aria-pressed={tab === id} onClick={() => onTab(id)}>{TABS[id]}</button>)}
    </div>
    <div className="crossings-status">
      <strong>{ship ? ship.name : 'No skyship'} · {crossing.voyage ? 'In flight' : `Home port: ${PORT_NAMES[port]}`}</strong>
      <span>{state.upperRealm.immortalCrystals.toLocaleString()} crystals · {state.calendar.actionsRemaining} actions
        {ship ? ` · ${Number(!!crossing.cargo) + Number(!!crossing.passenger)}/${ship.berths} spaces used` : ''}</span>
      {state.lastEventMessage && <span role="status">{state.lastEventMessage}</span>}
    </div>

    {tab === 'routes' && <>
      <div className="crossings-status" aria-label="Skyship network">
        <strong>Departures from {PORT_NAMES[port]}</strong>
        <span>Nine Stars connects Azure Cloud to the Court, the Void, and the Broken Sky Sea. Reach the Borderlands from the Court or Driftwood Harbor.</span>
      </div>
      <div className="crossings-grid">
        {(Object.keys(ROUTES) as (keyof typeof ROUTES)[]).map(route => {
          const destination = routeDestination(route, port);
          if (!destination) return null;
          const terms = routeTerms(state, route);
          return <section className="ink-panel card-pad stack" key={route}>
            <h3>{ROUTES[route].name}</h3>
            <strong>To {PORT_NAMES[destination]}</strong>
            <p>{crossing.accord === 'rescue' && route === 'freewake'
              ? 'Volunteer beacons now guide ships through the islands.' : ROUTES[route].detail}</p>
            <strong>{terms.seasons} {terms.seasons === 1 ? 'season' : 'seasons'} · {terms.toll} crystals · {terms.open ? 'Open' : 'Closed'}</strong>
            {button({ type: 'depart', route }, `Sail via ${ROUTES[route].name} · 1 action`, true)}
          </section>;
        })}
      </div>
      <div className="crossings-grid">
        <section className="ink-panel card-pad stack">
          <h3>Shipyard</h3>
          <p>A skiff carries one shipment. A Star Junk can carry a shipment and a passenger together.</p>
          {(Object.keys(SKYSHIPS) as (keyof typeof SKYSHIPS)[]).map(id => <div key={id}>
            {button({ type: 'buy_ship', ship: id }, `Buy ${SKYSHIPS[id].name} · ${SKYSHIPS[id].price} crystals`)}
          </div>)}
        </section>
        <section className="ink-panel card-pad stack">
          <h3>Freight and passengers</h3>
          {crossing.cargo ? <>
            <p>Aboard: {CARGO[crossing.cargo].name}</p>
            {button({ type: 'deliver' }, `Deliver for ${CARGO[crossing.cargo].reward + (crossing.accord === 'free_ports' ? 25 : 0)} crystals`)}
          </> : (domain === FIRST_DOMAIN || domain === NINE_STARS) && button({ type: 'load', cargo: domain === FIRST_DOMAIN ? 'medicine' : 'charts' },
            domain === FIRST_DOMAIN ? 'Load Azure medicines · 25 crystals' : 'Load Nine Stars charts · 30 crystals')}
          {crossing.passenger ? <>
            <p>Physician Mei is aboard.</p>
            {button({ type: 'disembark_mei' }, 'Let Mei go ashore')}
          </> : button({ type: 'invite_mei' }, 'Invite Physician Mei aboard')}
        </section>
      </div>
    </>}

    {tab === 'travelers' && <div className="crossings-grid">
      {list.map(([id, contact]) => {
        const location = contactLocation(state, id);
        const met = crossing.contacts[id];
        const canSpeak = location === domain && !crossing.voyage && state.cultivator.alive;
        return <section className="ink-panel card-pad stack" key={id}>
          <h3>{contact.name}</h3>
          <div className="tiny">{contact.role} · {location !== 'aboard' && location !== 'transit'
            ? PORT_NAMES[location] : location === 'aboard' ? 'Aboard your ship' : 'In transit'}</div>
          <p className="tiny">{contact.itinerary.map((stop, index) => (
            <span key={index}>{index ? ' → ' : ''}{stop === 'transit' ? 'In transit' : PORT_NAMES[stop]}</span>
          ))}</p>
          {met && <p className="tiny">Last met in {PORT_NAMES[met.metAt]}, {seasonLabel(met.metSeason)}{met.testimony ? ' · Testimony recorded' : ''}.</p>}
          <button className="btn" disabled={!canSpeak} onClick={() => {
            setConversation(id);
            onAction({ type: 'speak', contact: id });
          }}>Talk to {contact.name}</button>
          {conversation === id && canSpeak && <p className="people-quote" role="status">{contact.offer}</p>}
        </section>;
      })}
    </div>}

    {tab === 'dispute' && <div className="stack">
      {crossing.accord ? <div className="crossings-status">
        <strong>{ACCORDS[crossing.accord].name} is in force</strong>
        <span>{ACCORDS[crossing.accord].benefit}</span>
      </div> : <>
        <h3 className="section-title">Who controls the crossings?</h3>
        <p className="tiny">The Court charges for safe passage. Free captains want a public route, and Wayfarer crews need beacons before they can reopen the island clinic. Choose one settlement for both ports.</p>
        <div className="crossings-grid">
          {accordIds.map(accord => <section className="ink-panel card-pad stack" key={accord}>
            <h3>{ACCORDS[accord].name}</h3>
            <p>{OUTCOMES[accord]}</p>
            <strong>{ACCORDS[accord].benefit}</strong>
            {button({ type: 'sign', accord }, `Sign ${ACCORDS[accord].name} · 1 action${ACCORDS[accord].fee ? `, ${ACCORDS[accord].fee} crystals` : ''}`, true)}
          </section>)}
        </div>
      </>}
    </div>}
  </div>;
}
