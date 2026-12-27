import { PEOPLE, personRecord, recordPersonalEvent, seasonNumber } from './people';
import type { GameState } from './types';

export const FIRST_DOMAIN = 'azure_cloud_lower_heavens';
export type ProvinceAction = 'patron' | 'charter' | 'survey' | 'claim' | 'contract' | 'incense';

export interface ProvinceState {
  arrived: number;
  residence: 'guest' | 'patron' | 'charter' | 'sanctuary';
  surveyed: boolean;
  lastContractSeason: number;
  letterFrom: string | null;
}

export function newProvince(state: GameState): ProvinceState {
  return { arrived: seasonNumber(state), residence: 'guest', surveyed: false, lastContractSeason: -1, letterFrom: null };
}

export function provinceAction(state: GameState, action: ProvinceAction): GameState {
  if (!state.upperRealm.unlocked || !state.cultivator.alive || state.upperRealm.domain !== FIRST_DOMAIN || state.upperRealm.crossings?.voyage) return state;
  const current = state.upperRealm.province ?? newProvince(state);
  const now = seasonNumber(state);
  const guest = current.residence === 'guest';
  const crystals = state.upperRealm.immortalCrystals;
  const hasAction = state.calendar.actionsRemaining > 0;
  const valid: Record<ProvinceAction, boolean> = {
    patron: guest,
    charter: guest && crystals >= 200,
    survey: guest && !current.surveyed && hasAction,
    claim: guest && current.surveyed && crystals >= 100,
    contract: hasAction && current.lastContractSeason !== now,
    incense: crystals >= 50,
  };
  if (!valid[action]) return state;
  const next = structuredClone(state);
  const ur = next.upperRealm;
  const province = ur.province ??= current;
  const messages: Record<ProvinceAction, string> = {
    patron: 'Accepted a Cloud Court guest hall and pledged a season of service.',
    charter: 'Purchased an independent residency charter at the Cloud Market.',
    survey: 'Cleared the broken ward and surveyed the abandoned Rainbell Sanctuary.',
    claim: 'Restored the ward and claimed Rainbell Sanctuary.',
    contract: 'Completed a Cloud Court commission at the Ascension Pool.',
    incense: 'Exchanged 50 Immortal Crystals for 150 Incense Faith at the Cloud Market.',
  };
  switch (action) {
    case 'patron': province.residence = 'patron'; break;
    case 'charter': province.residence = 'charter'; ur.immortalCrystals -= 200; break;
    case 'survey': province.surveyed = true; next.calendar.actionsRemaining -= 1; break;
    case 'claim': province.residence = 'sanctuary'; ur.immortalCrystals -= 100; break;
    case 'contract':
      next.calendar.actionsRemaining -= 1;
      province.lastContractSeason = now;
      ur.immortalCrystals += province.residence === 'patron' ? 100 : 60;
      break;
    case 'incense': ur.immortalCrystals -= 50; ur.incenseFaith += 150; break;
  }
  recordPersonalEvent(next, messages[action], action, 'upper_realm');
  next.lastEventMessage = messages[action];
  return next;
}

export function settleProvince(state: GameState) {
  const province = state.upperRealm.province;
  if (!state.upperRealm.unlocked || !province) return;
  const previous = seasonNumber(state) - 1;
  if (province.residence === 'patron' && province.lastContractSeason === previous) {
    state.upperRealm.incenseFaith += 100;
  }
  if (!province.letterFrom && previous >= province.arrived) {
    const contact = PEOPLE.filter(person => personRecord(state, person.id).trust > 0)
      .sort((first, second) => personRecord(state, second.id).trust - personRecord(state, first.id).trust)[0];
    if (contact) {
      province.letterFrom = contact.id;
      recordPersonalEvent(state, `A letter from ${contact.name} reached the Ascension Pool.`, 'letter', 'upper_realm');
    }
  }
}
