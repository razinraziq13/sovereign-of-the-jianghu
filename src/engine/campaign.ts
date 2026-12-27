import { BROKEN_SEA, REALM_BORDERLANDS, HEAVENLY_COURT, CHAOS_VOID, PORT_NAMES } from './crossings';
import { recordPersonalEvent, seasonNumber } from './people';
import { FIRST_DOMAIN } from './province';
import type { GameState, UpperDomainId } from './types';

export const CELESTIAL_LAWS = {
  open_gates: { name: 'Open Gates', summary: 'Cuts two common travel tolls by 20 crystals.', crisis: 'The First Pilgrimage',
    duties: [
      { port: FIRST_DOMAIN, text: 'Shelter the stranded ascendants', cost: 80 },
      { port: HEAVENLY_COURT, text: 'Fund an independent gate registry', cost: 120 },
    ] },
  autonomy: { name: 'Realm Autonomy', summary: 'Reduces the Pilgrim Road and Lantern Bridge tolls by 20 crystals.', crisis: 'The Right to Refuse',
    duties: [
      { port: REALM_BORDERLANDS, text: 'Convene the independent charter holders', cost: 80 },
      { port: HEAVENLY_COURT, text: 'Release the old tribute bonds', cost: 120 },
    ] },
  protection: { name: 'Imperial Protection', summary: 'Cuts the Wardship Convoy and Stormbreak Passage tolls by 25 crystals.', crisis: 'The First Convoy',
    duties: [
      { port: BROKEN_SEA, text: 'Crew the relief fleet', cost: 80 },
      { port: CHAOS_VOID, text: 'Resupply Wardlight Outpost', cost: 120 },
    ] },
} as const;
export type CelestialLaw = keyof typeof CELESTIAL_LAWS;
interface Decree {
  law: CelestialLaw;
  deadline: number;
  completed: number[];
  status: 'active' | 'failed' | 'resolved';
}
export interface UpperCampaign {
  rescuedFleet: boolean;
  repairedBeacon: boolean;
  borderTreaty: boolean;
  lastSeaContract: number;
  lastBorderContract: number;
  decree?: Decree;
}

export function upperCampaign(state: GameState): UpperCampaign {
  return state.upperRealm.campaign ?? {
    rescuedFleet: false, repairedBeacon: false, borderTreaty: false, lastSeaContract: -1, lastBorderContract: -1,
  };
}

export function trialBlocker(state: GameState, tier: number): string | undefined {
  const campaign = upperCampaign(state);
  const frontier = state.upperRealm.frontier;
  if (tier === 9 && !campaign.rescuedFleet && !campaign.repairedBeacon) {
    return 'Heaven Immortal trial: rescue the Lost Fleet or restore Beacon Island in the Broken Sky Sea.';
  }
  if (tier === 10 && !campaign.borderTreaty && !frontier?.laws.voidWards && !frontier?.voidRecord.completed.abyss) {
    return 'Golden Immortal trial: sign the Borderlands treaty, pass the Frontier Protection Act, or fully explore the Abyssal Archive.';
  }
  if (tier === 11 && !campaign.borderTreaty && !state.upperRealm.rivalKings.some(king => king.defeated)) {
    return 'Immortal King trial: negotiate the Borderlands treaty or defeat a rival Immortal King.';
  }
}

export type CampaignAction =
  | { type: 'rescue' | 'beacon' | 'salvage' | 'petition' | 'treaty' }
  | { type: 'proclaim'; law: CelestialLaw }
  | { type: 'resolve'; duty: number };

export function campaignBlocker(state: GameState, action: CampaignAction): string | undefined {
  const ur = state.upperRealm;
  if (!ur.unlocked || !state.cultivator.alive) return 'Cross the Heavenly Gate first.';
  if (ur.crossings?.voyage || ur.frontier?.expedition) return 'Finish your journey before taking this action.';
  if (state.calendar.actionsRemaining < 1) return 'This choice costs one seasonal action.';
  const campaign = upperCampaign(state);
  const now = seasonNumber(state);
  switch (action.type) {
    case 'rescue':
    case 'beacon':
    case 'salvage':
      if (ur.domain !== BROKEN_SEA) return 'Travel to the Broken Sky Sea.';
      if (action.type === 'rescue' && campaign.rescuedFleet) return 'The fleet is already safely in port.';
      if (action.type === 'beacon' && campaign.repairedBeacon) return 'The beacon is already operational.';
      if (action.type === 'salvage' && campaign.lastSeaContract === now) return 'You already took a salvage commission this season.';
      if (action.type === 'rescue' && ur.immortalCrystals < 45) return 'The rescue needs 45 crystals in provisions.';
      if (action.type === 'beacon' && ur.immortalCrystals < 65) return 'Repairs need 65 crystals in materials.';
      return;
    case 'petition':
    case 'treaty':
      if (ur.domain !== REALM_BORDERLANDS) return 'Travel to the Realm Borderlands.';
      if (action.type === 'petition' && campaign.lastBorderContract === now) return 'You already heard a petition this season.';
      if (action.type === 'treaty' && campaign.borderTreaty) return 'The treaty is already in force.';
      if (action.type === 'treaty' && ur.immortalCrystals < 100) return 'The treaty needs 100 crystals for its relief fund.';
      return;
    case 'proclaim':
      if (ur.immortalRealm !== 12 || (ur.numberedStage ?? (ur.immortalStage === 'Apex' ? 10 : 1)) !== 10) return 'Reach Immortal Emperor 10.';
      if (ur.domain !== HEAVENLY_COURT) return 'Proclaim the law at the Heavenly Court.';
      if (campaign.decree && campaign.decree.status !== 'failed') return 'Your law is already on record.';
      return;
    case 'resolve': {
      const decree = campaign.decree;
      if (!decree || decree.status !== 'active') return 'Proclaim a celestial law first.';
      const duty = CELESTIAL_LAWS[decree.law].duties[action.duty];
      if (!duty || decree.completed.includes(action.duty)) return 'This obligation is already settled.';
      if (ur.domain !== duty.port) return `Travel to ${PORT_NAMES[duty.port]}.`;
      if (ur.immortalCrystals < duty.cost) return `You need ${duty.cost} crystals.`;
      return;
    }
  }
}

export function applyCampaignAction(input: GameState, action: CampaignAction): GameState {
  if (campaignBlocker(input, action)) return input;
  const state = structuredClone(input);
  const ur = state.upperRealm;
  const campaign = ur.campaign ??= upperCampaign(state);
  const now = seasonNumber(state);
  state.calendar.actionsRemaining -= 1;
  let message: string;
  switch (action.type) {
    case 'rescue':
      campaign.rescuedFleet = true;
      ur.immortalCrystals -= 45;
      message = 'Escorted the Lost Fleet through the squall and earned the Free Pilots’ passage seal.';
      break;
    case 'beacon':
      campaign.repairedBeacon = true;
      ur.immortalCrystals -= 65;
      message = 'Relit Beacon Island. The Stormbreak Passage is now open year-round.';
      break;
    case 'salvage':
      campaign.lastSeaContract = now;
      ur.immortalCrystals += 90;
      message = 'Delivered salvage to Driftwood Harbor and earned 90 crystals.';
      break;
    case 'petition':
      campaign.lastBorderContract = now;
      ur.immortalCrystals += 65;
      ur.incenseFaith += 80;
      message = 'Settled a pilgrim petition and earned 65 crystals and 80 Faith.';
      break;
    case 'treaty':
      campaign.borderTreaty = true;
      ur.immortalCrystals -= 100;
      message = 'Signed the Borderlands Treaty, securing cheaper crossings for pilgrims and charter holders.';
      break;
    case 'proclaim':
      campaign.decree = { law: action.law, deadline: now + 16, completed: [], status: 'active' };
      message = `Proclaimed ${CELESTIAL_LAWS[action.law].name}. Its first crisis is ${CELESTIAL_LAWS[action.law].crisis}.`;
      break;
    case 'resolve': {
      const decree = campaign.decree!;
      const law = CELESTIAL_LAWS[decree.law];
      ur.immortalCrystals -= law.duties[action.duty].cost;
      decree.completed.push(action.duty);
      message = law.duties[action.duty].text + ' completed.';
      if (decree.completed.length === law.duties.length) {
        decree.status = 'resolved';
        ur.incenseFaith += 1000;
        message = `Settled ${law.crisis}. ${law.name} endures and the Upper Realm campaign is complete.`;
      }
      break;
    }
  }
  recordPersonalEvent(state, message, action.type, 'upper_realm',
    action.type === 'proclaim' || (action.type === 'resolve' && campaign.decree?.status === 'resolved'));
  state.lastEventMessage = message;
  return state;
}

export function settleCampaign(state: GameState): string | undefined {
  const decree = state.upperRealm.campaign?.decree;
  if (!state.upperRealm.unlocked || !decree || decree.status !== 'active' || seasonNumber(state) <= decree.deadline) return;
  decree.status = 'failed';
  const message = `The deadline for ${CELESTIAL_LAWS[decree.law].crisis} passed. Return to the Court to renew or replace your decree.`;
  recordPersonalEvent(state, message, 'decree', 'upper_realm');
  return message;
}

export function decreeDutyAt(state: GameState, domain: UpperDomainId) {
  const decree = state.upperRealm.campaign?.decree;
  if (decree?.status !== 'active') return [];
  return CELESTIAL_LAWS[decree.law].duties
    .map((duty, index) => ({ ...duty, index }))
    .filter(duty => duty.port === domain && !decree.completed.includes(duty.index));
}
