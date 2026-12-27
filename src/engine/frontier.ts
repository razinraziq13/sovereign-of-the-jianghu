import { CHAOS_VOID, HEAVENLY_COURT } from './crossings';
import { recordPersonalEvent, seasonNumber } from './people';
import type { GameState } from './types';

export const COURT_FACTIONS = {
  seals: { name: 'Board of Seals', patron: 'Chancellor Du', duty: 'Review disputed gate permits', perk: '10 crystals off Jade Causeway tolls.' },
  stars: { name: 'Star League', patron: 'Envoy Qiao', duty: 'Survey the ports’ relic markets', perk: '15% more crystals when extracting Void relics.' },
  wardens: { name: 'Void Wardens', patron: 'Marshal Shen', duty: 'Requisition supplies for the frontier', perk: '10 percentage points less expedition risk.' },
} as const;
export type CourtFaction = keyof typeof COURT_FACTIONS;

export const COURT_BILLS = {
  openSky: { name: 'Open Sky Act', sponsor: 'stars', effect: 'Jade Causeway tolls drop by 25 crystals.' },
  voidWards: { name: 'Frontier Protection Act', sponsor: 'wardens', effect: 'Wardship tolls drop by 35 crystals, winter Rift access opens, and expedition risk drops by 8 points.' },
  relicExchange: { name: 'Relic Exchange Act', sponsor: 'seals', effect: 'Void relics fetch 25% more crystals on extraction.' },
} as const;
export type CourtBill = keyof typeof COURT_BILLS;

export const VOID_SITES = {
  lantern: {
    name: 'Lantern Wrecks', supply: 25, law: 'space',
    depths: [
      { name: 'Wreck Lanterns', danger: 12, crystals: 55, qi: 2_000_000 },
      { name: 'Broken Cargo Deck', danger: 28, crystals: 85, qi: 5_000_000 },
      { name: 'Captain’s Vault', danger: 43, crystals: 150, qi: 10_000_000 },
    ],
  },
  abyss: {
    name: 'Abyssal Archive', supply: 45, law: 'chaos',
    depths: [
      { name: 'Carved Rift', danger: 23, crystals: 85, qi: 4_000_000 },
      { name: 'Sealed Index', danger: 42, crystals: 150, qi: 9_000_000 },
      { name: 'Archive Heart', danger: 62, crystals: 270, qi: 19_000_000 },
    ],
  },
} as const;
export type VoidSite = keyof typeof VOID_SITES;
export interface VoidExpedition {
  site: VoidSite;
  cleared: number;
  crystals: number;
  qi: number;
}

export interface FrontierState {
  faction: CourtFaction | null;
  influence: Record<CourtFaction, number>;
  laws: Record<CourtBill, boolean>;
  lastLobby: number;
  lastVote: number;
  currentOfficeSeason: number;
  expedition: VoidExpedition | null;
  voidRecord: { extracted: number; setbacks: number; completed: Record<VoidSite, number>; lastResult: string | null };
}

export function frontierState(state: GameState): FrontierState {
  return state.upperRealm.frontier ?? {
    faction: null, influence: { seals: 0, stars: 0, wardens: 0 }, laws: { openSky: false, voidWards: false, relicExchange: false },
    lastLobby: -1, lastVote: -1, currentOfficeSeason: -1, expedition: null,
    voidRecord: { extracted: 0, setbacks: 0, completed: { lantern: 0, abyss: 0 }, lastResult: null },
  };
}

export type FrontierAction =
  | { type: 'join'; faction: CourtFaction }
  | { type: 'lobby'; faction: CourtFaction }
  | { type: 'vote'; bill: CourtBill; influence: number }
  | { type: 'prepare'; site: VoidSite }
  | { type: 'explore' }
  | { type: 'extract' };

export function legislativeSupport(state: GameState, bill: CourtBill, influence: number) {
  const frontier = frontierState(state);
  const sponsor = COURT_BILLS[bill].sponsor;
  return 2 + influence + (frontier.faction === sponsor ? 1 : 0);
}

export function voidDanger(state: GameState, expedition: VoidExpedition): number {
  const frontier = frontierState(state);
  const record = VOID_SITES[expedition.site];
  const level = record.depths[expedition.cleared];
  if (!level) return 0;
  return Math.max(5, level.danger - state.upperRealm.daoLaws[record.law] * 2 -
    (frontier.faction === 'wardens' ? 10 : 0) - (frontier.laws.voidWards ? 8 : 0) -
    (state.upperRealm.crossings?.ship === 'star_junk' ? 5 : 0));
}

export function expeditionPayout(state: GameState, crystals: number): number {
  const frontier = frontierState(state);
  return Math.floor(crystals * (100 + (frontier.faction === 'stars' ? 15 : 0) + (frontier.laws.relicExchange ? 25 : 0)) / 100);
}

export function frontierBlocker(state: GameState, action: FrontierAction): string | undefined {
  if (!state.upperRealm.unlocked || !state.cultivator.alive) return 'Cross the Heavenly Gate first.';
  if (state.upperRealm.crossings?.voyage) return 'Wait until your skyship docks.';
  const frontier = frontierState(state);
  const domain = state.upperRealm.domain;
  const now = seasonNumber(state);
  const actions = state.calendar.actionsRemaining;
  const crystals = state.upperRealm.immortalCrystals;
  switch (action.type) {
    case 'join':
      if (domain !== HEAVENLY_COURT) return 'Swear allegiance at the Heavenly Court.';
      if (frontier.faction === action.faction) return 'You already represent this faction.';
      if (frontier.currentOfficeSeason === now) return 'You can change factions once each season.';
      if (actions < 1) return 'Swearing allegiance costs one action.';
      return;
    case 'lobby':
      if (domain !== HEAVENLY_COURT) return 'Lobby at the Heavenly Court.';
      if (frontier.lastLobby === now) return 'You can lobby once each season.';
      if (actions < 1 || crystals < 20) return 'Lobbying costs one action and 20 crystals.';
      return;
    case 'vote': {
      const sponsor = COURT_BILLS[action.bill].sponsor;
      if (domain !== HEAVENLY_COURT) return 'Bring motions to the Heavenly Court.';
      if (frontier.lastVote === now) return 'The assembly has heard its motion for this season.';
      if (actions < 1) return 'A motion costs one action.';
      if (!Number.isInteger(action.influence) || action.influence < 0 || action.influence > frontier.influence[sponsor]) {
        return 'You do not have that much influence with the sponsor.';
      }
      if (legislativeSupport(state, action.bill, action.influence) < 5) return 'You need five votes to carry this motion.';
      return;
    }
    case 'prepare':
      if (domain !== CHAOS_VOID) return 'Prepare your expedition at the Void outpost.';
      if (frontier.expedition) return 'Finish your current expedition first.';
      if (actions < 1 || crystals < VOID_SITES[action.site].supply) return 'You need one action and enough crystals for supplies.';
      return;
    case 'explore':
      if (domain !== CHAOS_VOID || !frontier.expedition) return 'Prepare a Void expedition first.';
      if (frontier.expedition.cleared >= VOID_SITES[frontier.expedition.site].depths.length) return 'The site is fully explored. Extract your finds.';
      if (actions < 1) return 'Exploring a depth costs one action.';
      return;
    case 'extract':
      if (domain !== CHAOS_VOID || !frontier.expedition) return 'You have no active expedition.';
      return;
  }
}

export function applyFrontierAction(input: GameState, action: FrontierAction, rng: () => number = Math.random): GameState {
  if (frontierBlocker(input, action)) return input;
  const next = structuredClone(input);
  const state = next.upperRealm;
  const frontier = state.frontier ??= frontierState(next);
  const now = seasonNumber(next);
  let message: string;
  switch (action.type) {
    case 'join':
      next.calendar.actionsRemaining -= 1;
      frontier.faction = action.faction;
      frontier.currentOfficeSeason = now;
      message = `Swore allegiance to the ${COURT_FACTIONS[action.faction].name}.`;
      break;
    case 'lobby': {
      next.calendar.actionsRemaining -= 1;
      state.immortalCrystals -= 20;
      frontier.lastLobby = now;
      const influence = frontier.faction === action.faction ? 3 : 2;
      frontier.influence[action.faction] += influence;
      message = `${COURT_FACTIONS[action.faction].duty} completed. Earned ${influence} influence.`;
      break;
    }
    case 'vote': {
      next.calendar.actionsRemaining -= 1;
      frontier.lastVote = now;
      frontier.influence[COURT_BILLS[action.bill].sponsor] -= action.influence;
      frontier.laws[action.bill] = !frontier.laws[action.bill];
      message = `The assembly ${frontier.laws[action.bill] ? 'passed' : 'repealed'} the ${COURT_BILLS[action.bill].name} with ${legislativeSupport(next, action.bill, action.influence)} votes.`;
      break;
    }
    case 'prepare':
      next.calendar.actionsRemaining -= 1;
      state.immortalCrystals -= VOID_SITES[action.site].supply;
      frontier.expedition = { site: action.site, cleared: 0, crystals: 0, qi: 0 };
      message = `Made camp at the entrance to ${VOID_SITES[action.site].name}.`;
      break;
    case 'explore': {
      next.calendar.actionsRemaining -= 1;
      const expedition = frontier.expedition!;
      const depth = VOID_SITES[expedition.site].depths[expedition.cleared];
      if (rng() * 100 < voidDanger(next, expedition)) {
        frontier.voidRecord.setbacks += 1;
        frontier.expedition = null;
        next.cultivator.heartDemons = Math.min(100, next.cultivator.heartDemons + 10);
        message = `A ward collapsed at ${depth.name}. Your party escaped, leaving its unbanked finds behind. Gained 10 Heart Demons.`;
        frontier.voidRecord.lastResult = message;
        break;
      }
      expedition.cleared += 1;
      expedition.crystals += depth.crystals;
      expedition.qi += depth.qi;
      message = `Explored ${depth.name}. The party is carrying ${expedition.crystals} crystals’ worth of relics.`;
      break;
    }
    case 'extract': {
      const expedition = frontier.expedition!;
      const payout = expeditionPayout(next, expedition.crystals);
      state.immortalCrystals += payout;
      state.immortalQi += expedition.qi;
      if (expedition.cleared) frontier.voidRecord.extracted += 1;
      if (expedition.cleared === VOID_SITES[expedition.site].depths.length) frontier.voidRecord.completed[expedition.site] += 1;
      frontier.expedition = null;
      message = `Returned from ${VOID_SITES[expedition.site].name} with ${payout} crystals and ${expedition.qi.toLocaleString()} Immortal Qi.`;
      frontier.voidRecord.lastResult = message;
      break;
    }
  }
  recordPersonalEvent(next, message, action.type, 'upper_realm');
  next.lastEventMessage = message;
  return next;
}
