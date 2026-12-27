import { recordPersonalEvent, seasonNumber } from './people';
import { FIRST_DOMAIN } from './province';
import type { GameState, UpperDomainId } from './types';

export const NINE_STARS = 'nine_stars_immortal_continent';
export const HEAVENLY_COURT = 'supreme_heavenly_court';
export const CHAOS_VOID = 'chaos_void_demon_abyss';
export const BROKEN_SEA = 'broken_sky_sea';
export const REALM_BORDERLANDS = 'realm_borderlands';
export type Port = UpperDomainId;
export const PORT_NAMES: Record<Port, string> = {
  [FIRST_DOMAIN]: 'Azure Cloud',
  [NINE_STARS]: 'Nine Stars',
  [HEAVENLY_COURT]: 'Heavenly Court',
  [CHAOS_VOID]: 'Chaos Void',
  [BROKEN_SEA]: 'Broken Sky Sea',
  [REALM_BORDERLANDS]: 'Realm Borderlands',
};

export function isCrossingPort(domain: UpperDomainId): domain is Port {
  return Object.prototype.hasOwnProperty.call(PORT_NAMES, domain);
}

export const SKYSHIPS = {
  cloud_skiff: { name: 'Cloud Skiff', price: 90, berths: 1 },
  star_junk: { name: 'Star Junk', price: 230, berths: 2 },
};
export type ShipId = keyof typeof SKYSHIPS;

export const ROUTES = {
  imperial: { name: 'Court Lantern Route', ends: [FIRST_DOMAIN, NINE_STARS], toll: 45, seasons: 1, detail: 'A warded passage with a Court toll. Open through winter.' },
  freewake: { name: 'Freewake Passage', ends: [FIRST_DOMAIN, NINE_STARS], toll: 12, seasons: 2, detail: 'A cheaper route through the outer islands. Winter storms normally close departures.' },
  jade: { name: 'Jade Causeway', ends: [NINE_STARS, HEAVENLY_COURT], toll: 55, seasons: 1, detail: 'The Court registry connects Nine Stars to the capital year-round.' },
  rift: { name: 'Rift Current', ends: [NINE_STARS, CHAOS_VOID], toll: 65, seasons: 2, detail: 'A frontier passage. Winter departures into the Void need Space Dao 3 or Court convoy wards.' },
  convoy: { name: 'Wardship Convoy', ends: [HEAVENLY_COURT, CHAOS_VOID], toll: 95, seasons: 1, detail: 'A protected route between the capital and the Void outpost.' },
  wreckline: { name: 'Wreckline Route', ends: [NINE_STARS, BROKEN_SEA], toll: 45, seasons: 1, detail: 'A Free Pilots’ route from Nine Stars to Driftwood Harbor.' },
  stormbreak: { name: 'Stormbreak Passage', ends: [CHAOS_VOID, BROKEN_SEA], toll: 70, seasons: 2, detail: 'Winter departures from Wardlight require a repaired Beacon Island light.' },
  pilgrims: { name: 'Pilgrim Road', ends: [HEAVENLY_COURT, REALM_BORDERLANDS], toll: 55, seasons: 1, detail: 'Chartered passenger and supply route through the Treaty Gate.' },
  bridge: { name: 'Lantern Bridge', ends: [BROKEN_SEA, REALM_BORDERLANDS], toll: 40, seasons: 1, detail: 'An independent route between the harbor and the border settlements.' },
} satisfies Record<string, { name: string; ends: [Port, Port]; toll: number; seasons: number; detail: string }>;
export type RouteId = keyof typeof ROUTES;

export const CARGO = {
  medicine: { name: 'Azure medicines', origin: FIRST_DOMAIN, cost: 25, reward: 95 },
  charts: { name: 'Nine Stars charts', origin: NINE_STARS, cost: 30, reward: 110 },
} as const;
export type CargoId = keyof typeof CARGO;

export const CONTACTS = {
  lan: { name: 'Registrar Lan', role: 'Cloud Court registrar', itinerary: [FIRST_DOMAIN, FIRST_DOMAIN, NINE_STARS, NINE_STARS],
    offer: 'I can file the Azure Court testimony. The Nine Stars observatory must supply the other half.' },
  yan: { name: 'Captain Yan', role: 'Free Captains’ delegate', itinerary: [FIRST_DOMAIN, NINE_STARS, NINE_STARS, FIRST_DOMAIN],
    offer: 'Deliver a shipment to either port and you’ll have the proof we need to bargain for independent passage.' },
  mei: { name: 'Physician Mei', role: 'Wayfarers’ physician', itinerary: [FIRST_DOMAIN, FIRST_DOMAIN, 'transit', NINE_STARS],
    offer: 'Take me and Azure medicines through Freewake. I can reopen the island clinic once we reach Nine Stars.' },
  su: { name: 'Astronomer Su', role: 'Nine Stars observatory keeper', itinerary: [NINE_STARS, NINE_STARS, FIRST_DOMAIN, 'transit'],
    offer: 'The observatory logs prove the Lantern Route can remain open. I’ll give you a copy for the petition.' },
  lu: { name: 'Pilot Lu', role: 'Free Pilots’ navigator', itinerary: [BROKEN_SEA, BROKEN_SEA, NINE_STARS, 'transit'],
    offer: 'Help the Lost Fleet at Driftwood Harbor and the Free Pilots will cut your Wreckline tolls.' },
  xie: { name: 'Mediator Xie', role: 'Borderlands envoy', itinerary: [REALM_BORDERLANDS, HEAVENLY_COURT, REALM_BORDERLANDS, BROKEN_SEA],
    offer: 'The settlements can end their charter dispute if someone funds relief and witnesses a treaty at the Gate.' },
} as const;
export type ContactId = keyof typeof CONTACTS;
export type Accord = 'court' | 'free_ports' | 'rescue';
export const ACCORDS = {
  court: { name: 'Court Charter', fee: 60, benefit: 'The Court lowers its Lantern toll to 15 crystals.' },
  free_ports: { name: 'Free Ports Compact', fee: 35, benefit: 'Freewake tolls end and deliveries pay 25 more crystals.' },
  rescue: { name: 'Wayfarers’ Accord', fee: 0, benefit: 'Volunteer beacons keep Freewake open all year and cut transit to one season.' },
};

interface Voyage {
  route: RouteId;
  from: Port;
  destination: Port;
  arrival: number;
}
interface ContactRecord {
  metAt: Port;
  metSeason: number;
  testimony?: boolean;
}

export interface CrossingsState {
  port: Port;
  ship: ShipId | null;
  voyage: Voyage | null;
  cargo: CargoId | null;
  passenger: 'mei' | null;
  meiArrival?: { port: Port; through: number };
  contacts: Partial<Record<ContactId, ContactRecord>>;
  deliveries: number;
  clinicSupplied: boolean;
  lastObservatorySeason?: number;
  accord: Accord | null;
}

export function crossingsState(state: GameState): CrossingsState {
  const domain = state.upperRealm.domain;
  return state.upperRealm.crossings ?? {
    port: isCrossingPort(domain) ? domain : FIRST_DOMAIN,
    ship: null, voyage: null, cargo: null, passenger: null, contacts: {}, deliveries: 0, clinicSupplied: false, accord: null,
  };
}

export function routeDestination(route: RouteId, port: Port): Port | undefined {
  const [first, second] = ROUTES[route].ends;
  if (port === first) return second;
  if (port === second) return first;
}

export function contactLocation(state: GameState, id: ContactId): Port | 'transit' | 'aboard' {
  const crossings = crossingsState(state);
  if (id === 'mei') {
    if (crossings.passenger === 'mei') return 'aboard';
    if (crossings.meiArrival && seasonNumber(state) <= crossings.meiArrival.through) return crossings.meiArrival.port;
  }
  return CONTACTS[id].itinerary[state.calendar.seasonIndex];
}

export type CrossingAction =
  | { type: 'buy_ship'; ship: ShipId }
  | { type: 'load'; cargo: CargoId }
  | { type: 'deliver' }
  | { type: 'calibrate' }
  | { type: 'speak'; contact: ContactId }
  | { type: 'invite_mei' }
  | { type: 'disembark_mei' }
  | { type: 'depart'; route: RouteId }
  | { type: 'sign'; accord: Accord };

export function routeTerms(state: GameState, route: RouteId) {
  const { accord } = crossingsState(state);
  const campaign = state.upperRealm.campaign;
  const decree = campaign?.decree;
  const celestialLaw = decree?.status !== 'failed' ? decree?.law : undefined;
  const toll = (base: number, discount: number) => Math.max(0, base - discount);
  if (route === 'imperial') return { toll: toll(accord === 'court' ? 15 : ROUTES.imperial.toll,
    celestialLaw === 'open_gates' ? 20 : 0), seasons: 1, open: true };
  if (route === 'freewake') return {
    toll: accord === 'free_ports' ? 0 : ROUTES.freewake.toll,
    seasons: accord === 'rescue' ? 1 : ROUTES.freewake.seasons,
    open: accord === 'rescue' || state.calendar.seasonIndex !== 3,
  };
  const { frontier, daoLaws } = state.upperRealm;
  const laws = frontier?.laws;
  if (route === 'jade') return { toll: toll(ROUTES.jade.toll, (laws?.openSky ? 25 : 0) +
    (frontier?.faction === 'seals' ? 10 : 0) + (celestialLaw === 'open_gates' ? 20 : 0)), seasons: 1, open: true };
  if (route === 'convoy') return { toll: toll(ROUTES.convoy.toll, (laws?.voidWards ? 35 : 0) +
    (celestialLaw === 'protection' ? 25 : 0)), seasons: 1, open: true };
  if (route === 'wreckline') return { toll: toll(ROUTES.wreckline.toll, campaign?.rescuedFleet ? 15 : 0), seasons: 1, open: true };
  if (route === 'stormbreak') return {
    toll: toll(ROUTES.stormbreak.toll, celestialLaw === 'protection' ? 25 : 0),
    seasons: campaign?.repairedBeacon ? 1 : 2,
    open: state.calendar.seasonIndex !== 3 || state.upperRealm.domain === BROKEN_SEA || !!campaign?.repairedBeacon,
  };
  if (route === 'pilgrims' || route === 'bridge') return {
    toll: toll(ROUTES[route].toll, (campaign?.borderTreaty ? 15 : 0) + (celestialLaw === 'autonomy' ? 20 : 0)),
    seasons: 1, open: true,
  };
  return {
    toll: ROUTES.rift.toll, seasons: ROUTES.rift.seasons,
    open: state.calendar.seasonIndex !== 3 || state.upperRealm.domain === CHAOS_VOID || daoLaws.space >= 3 || !!laws?.voidWards,
  };
}

export function crossingBlocker(state: GameState, action: CrossingAction): string | undefined {
  const crossing = crossingsState(state);
  const crystals = state.upperRealm.immortalCrystals;
  const actions = state.calendar.actionsRemaining;
  const domain = state.upperRealm.domain;
  if (!state.cultivator.alive || !state.upperRealm.unlocked) return 'Cross the Heavenly Gate first.';
  if (crossing.voyage) return 'Available again after you dock.';
  if (state.upperRealm.frontier?.expedition) return 'Return from your Void expedition first.';
  if (!isCrossingPort(domain)) return 'Return to your home port first.';

  switch (action.type) {
    case 'buy_ship':
      if (crossing.ship === action.ship) return 'Already in service.';
      if (crossing.ship === 'star_junk') return 'Your fleet already has a larger ship.';
      if (crystals < SKYSHIPS[action.ship].price) return 'You need more crystals.';
      return;
    case 'load':
      if (!crossing.ship) return 'Buy a skyship first.';
      if (crossing.cargo) return 'You already have a shipment aboard.';
      if (crossing.passenger && SKYSHIPS[crossing.ship].berths < 2) return 'The skiff berth is occupied.';
      if (CARGO[action.cargo].origin !== domain) return 'This cargo is sold at the other port.';
      if (crystals < CARGO[action.cargo].cost) return 'You need more crystals.';
      return;
    case 'deliver':
      if (!crossing.cargo || (domain !== FIRST_DOMAIN && domain !== NINE_STARS) || CARGO[crossing.cargo].origin === domain) return 'Carry a shipment here from the other port.';
      return;
    case 'calibrate':
      if (domain !== NINE_STARS) return 'Visit the Nine Stars observatory first.';
      if (crossing.lastObservatorySeason === seasonNumber(state)) return 'The beacon has already been calibrated this season.';
      if (actions < 1) return 'Calibration costs one seasonal action.';
      return;
    case 'speak':
      if (contactLocation(state, action.contact) !== domain) return 'This traveler is elsewhere this season.';
      if (crossing.contacts[action.contact]?.metSeason === seasonNumber(state)) return 'Already spoke this season.';
      return;
    case 'invite_mei':
      if (!crossing.ship || SKYSHIPS[crossing.ship].berths < 2) return 'A Star Junk can carry Mei and her supplies together.';
      if (crossing.clinicSupplied) return 'Mei has already reopened her clinic.';
      if (crossing.passenger) return 'Mei is already aboard.';
      if (domain !== FIRST_DOMAIN || contactLocation(state, 'mei') !== domain) return 'Meet Mei in Azure Cloud.';
      if (crossing.cargo !== 'medicine') return 'Load the Azure medicines before inviting Mei.';
      return;
    case 'disembark_mei':
      if (!crossing.passenger) return 'Mei is already ashore.';
      return;
    case 'depart': {
      if (!crossing.ship) return 'Buy a skyship first.';
      if (!routeDestination(action.route, domain)) return 'This route does not depart from your port.';
      const terms = routeTerms(state, action.route);
      if (!terms.open) return 'Closed by winter storms.';
      if (actions < 1) return 'Departure costs one seasonal action.';
      if (crystals < terms.toll) return 'You need more crystals for the toll.';
      return;
    }
    case 'sign':
      if (crossing.accord) return 'A crossing agreement is already in force.';
      if (actions < 1) return 'Signing costs one seasonal action.';
      if (crystals < ACCORDS[action.accord].fee) return 'You need more crystals for the agreement.';
      if (action.accord === 'court' && (!crossing.contacts.lan?.testimony || !crossing.contacts.su?.testimony)) return 'Collect testimony from Lan and Su.';
      if (action.accord === 'free_ports' && (!crossing.contacts.yan || !crossing.deliveries)) return 'Speak to Captain Yan and complete a cargo delivery.';
      if (action.accord === 'rescue' && !crossing.clinicSupplied) return 'Bring Mei and her medicines to Nine Stars via Freewake.';
      return;
  }
}

export function applyCrossingAction(input: GameState, action: CrossingAction): GameState {
  if (crossingBlocker(input, action)) return input;
  const next = structuredClone(input);
  const ur = next.upperRealm;
  const crossing = ur.crossings ??= crossingsState(next);
  const port = crossing.port;
  const now = seasonNumber(next);
  let message: string;
  switch (action.type) {
    case 'buy_ship':
      ur.immortalCrystals -= SKYSHIPS[action.ship].price;
      crossing.ship = action.ship;
      message = `Commissioned a ${SKYSHIPS[action.ship].name} at ${PORT_NAMES[port]}.`;
      break;
    case 'load':
      ur.immortalCrystals -= CARGO[action.cargo].cost;
      crossing.cargo = action.cargo;
      message = `Loaded ${CARGO[action.cargo].name}.`;
      break;
    case 'deliver': {
      const cargo = CARGO[crossing.cargo!];
      const reward = cargo.reward + (crossing.accord === 'free_ports' ? 25 : 0);
      ur.immortalCrystals += reward;
      crossing.cargo = null;
      crossing.deliveries += 1;
      message = `Delivered ${cargo.name} to ${PORT_NAMES[port]} for ${reward} crystals.`;
      break;
    }
    case 'calibrate':
      next.calendar.actionsRemaining -= 1;
      crossing.lastObservatorySeason = now;
      ur.daoLaws.space = Math.min(10, ur.daoLaws.space + 1);
      ur.incenseFaith += 80;
      message = 'Calibrated the Nine Stars beacon and earned 80 Faith.';
      break;
    case 'speak': {
      const testimony = (action.contact === 'lan' && port === FIRST_DOMAIN) ||
        (action.contact === 'su' && port === NINE_STARS) || crossing.contacts[action.contact]?.testimony;
      crossing.contacts[action.contact] = { metAt: port, metSeason: now, testimony };
      message = `Met ${CONTACTS[action.contact].name} at ${PORT_NAMES[port]}.`;
      break;
    }
    case 'invite_mei':
      crossing.passenger = 'mei';
      message = 'Physician Mei joined your crew for the clinic relief voyage.';
      break;
    case 'disembark_mei':
      crossing.passenger = null;
      crossing.meiArrival = { port, through: now + 1 };
      message = `Physician Mei went ashore at ${PORT_NAMES[port]}.`;
      break;
    case 'depart': {
      const terms = routeTerms(next, action.route);
      const destination = routeDestination(action.route, port)!;
      crossing.voyage = { route: action.route, from: port, destination, arrival: now + terms.seasons };
      ur.immortalCrystals -= terms.toll;
      next.calendar.actionsRemaining -= 1;
      message = `Departed for ${PORT_NAMES[destination]} via the ${ROUTES[action.route].name}.`;
      break;
    }
    case 'sign':
      crossing.accord = action.accord;
      ur.immortalCrystals -= ACCORDS[action.accord].fee;
      next.calendar.actionsRemaining -= 1;
      message = `Settled the crossing dispute with the ${ACCORDS[action.accord].name}. ${ACCORDS[action.accord].benefit}`;
      break;
  }
  if (action.type !== 'load') recordPersonalEvent(next, message, action.type, 'upper_realm');
  next.lastEventMessage = message;
  return next;
}

export function settleCrossing(state: GameState): string | undefined {
  const crossing = state.upperRealm.crossings;
  const voyage = crossing?.voyage;
  if (!state.upperRealm.unlocked || !state.cultivator.alive || !crossing || !voyage ||
      seasonNumber(state) < voyage.arrival) return;
  crossing.voyage = null;
  crossing.port = voyage.destination;
  state.upperRealm.domain = voyage.destination;
  let message = `Docked at ${PORT_NAMES[voyage.destination]} after sailing the ${ROUTES[voyage.route].name}.`;
  if (crossing.passenger === 'mei') {
    crossing.passenger = null;
    crossing.meiArrival = { port: voyage.destination, through: seasonNumber(state) + 1 };
    if (voyage.destination === NINE_STARS && voyage.route === 'freewake' && crossing.cargo === 'medicine') {
      crossing.cargo = null;
      crossing.clinicSupplied = true;
      crossing.deliveries += 1;
      state.upperRealm.immortalCrystals += CARGO.medicine.reward;
      message += ' Mei took the medicine ashore and reopened the island clinic. Earned 95 crystals.';
    }
  }
  recordPersonalEvent(state, message, 'voyage', 'upper_realm');
  return message;
}
