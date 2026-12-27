import { describe, expect, it } from 'vitest';
import { applyCampaignAction, campaignBlocker, upperCampaign } from '../campaign';
import {
  applyCrossingAction, BROKEN_SEA, crossingsState, HEAVENLY_COURT, NINE_STARS, REALM_BORDERLANDS, routeTerms,
} from '../crossings';
import type { RouteId } from '../crossings';
import { advanceSeason, createInitialGameState } from '../simulation';
import { deserializeSave, serializeSave } from '../storage';
import { attemptUpperBreakthrough, shatterVoidAndAscend, upperRealmLabel } from '../system10';
import type { GameState, UpperDomainId } from '../types';

function start() {
  const state = createInitialGameState({
    name: 'Lan', gender: 'female', hairStyle: 'wild', facialMark: 'unmarked',
    robePalette: 'ivory_jade', rootTier: 'dual', rootElements: ['Metal', 'Water'],
    rootVariant: null, fateTraitId: 'celestial_orphan',
  }, 1000);
  state.cultivator.qiPath = { tierIndex: 6, subRealm: 10, mastered: true, storedQi: 2_000_000 };
  const ascended = shatterVoidAndAscend(state, null, '', '');
  ascended.upperRealm.immortalCrystals = 2000;
  return applyCrossingAction(ascended, { type: 'buy_ship', ship: 'star_junk' });
}

function sail(input: GameState, route: RouteId, destination: UpperDomainId) {
  let state = applyCrossingAction(input, { type: 'depart', route });
  expect(crossingsState(state).voyage?.destination).toBe(destination);
  for (let turns = 0; turns < 3 && crossingsState(state).voyage; turns++) state = advanceSeason(state);
  expect(state.upperRealm.domain).toBe(destination);
  return state;
}

describe('Upper Realm campaign finale', () => {
  it('links the outer ports and rewards pilots, beacon repairs, and a border treaty', () => {
    let state = sail(start(), 'imperial', NINE_STARS);
    expect(applyCampaignAction(state, { type: 'beacon' })).toBe(state);
    state = sail(state, 'wreckline', BROKEN_SEA);
    state = applyCampaignAction(state, { type: 'rescue' });
    expect(routeTerms(state, 'wreckline').toll).toBe(30);
    state = applyCampaignAction(state, { type: 'beacon' });
    expect(routeTerms(state, 'stormbreak').seasons).toBe(1);
    state = sail(advanceSeason(state), 'bridge', REALM_BORDERLANDS);
    state = applyCampaignAction(state, { type: 'treaty' });
    expect(routeTerms(state, 'pilgrims').toll).toBe(40);
    expect(applyCampaignAction(state, { type: 'treaty' })).toBe(state);
    expect(sail(state, 'pilgrims', HEAVENLY_COURT).upperRealm.domain).toBe(HEAVENLY_COURT);
  });

  it('checks the trials and walks every numbered stage up to Immortal Emperor 10', () => {
    let state = start();
    state.upperRealm.immortalQi = 1e13;
    for (const law of Object.keys(state.upperRealm.daoLaws) as (keyof GameState['upperRealm']['daoLaws'])[]) {
      state.upperRealm.daoLaws[law] = 10;
    }
    for (const realm of ['True Immortal', 'Heaven Immortal', 'Golden Immortal', 'Immortal King', 'Immortal Emperor']) {
      expect(upperRealmLabel(state.upperRealm)).toBe(`${realm} 1`);
      for (let stage = 2; stage <= 10; stage++) {
        state = attemptUpperBreakthrough(state);
        expect(upperRealmLabel(state.upperRealm)).toBe(`${realm} ${stage}`);
      }
      if (realm === 'Heaven Immortal') {
        const blocked = attemptUpperBreakthrough(state);
        expect(blocked.upperRealm.immortalQi).toBe(state.upperRealm.immortalQi);
        expect(blocked.lastEventMessage).toContain('Heaven Immortal trial');
        state = sail(sail(state, 'imperial', NINE_STARS), 'wreckline', BROKEN_SEA);
        state = applyCampaignAction(state, { type: 'rescue' });
      }
      if (realm === 'Golden Immortal') {
        expect(attemptUpperBreakthrough(state).lastEventMessage).toContain('Golden Immortal trial');
        state = sail(state, 'bridge', REALM_BORDERLANDS);
        state = applyCampaignAction(state, { type: 'treaty' });
      }
      if (realm !== 'Immortal Emperor') state = attemptUpperBreakthrough(state);
    }
    const qi = state.upperRealm.immortalQi;
    expect(attemptUpperBreakthrough(state).upperRealm.immortalQi).toBe(qi);
    expect(upperRealmLabel(deserializeSave(serializeSave(state)).upperRealm)).toBe('Immortal Emperor 10');
  });

  it('preserves the equivalent stages for older saves', () => {
    const state = start();
    state.upperRealm.immortalRealm = 11;
    state.upperRealm.immortalStage = 'Late';
    expect(upperRealmLabel(deserializeSave(serializeSave(state)).upperRealm)).toBe('Immortal King 7');
    state.upperRealm.immortalRealm = 12;
    state.upperRealm.immortalStage = 'Apex';
    expect(upperRealmLabel(deserializeSave(serializeSave(state)).upperRealm)).toBe('Immortal Emperor 10');
  });

  it('enforces the Court proclamation and both law obligations before completing the campaign', () => {
    let state = start();
    const proclaim = { type: 'proclaim', law: 'autonomy' } as const;
    expect(applyCampaignAction(state, proclaim)).toBe(state);
    state.upperRealm.immortalRealm = 12;
    state.upperRealm.numberedStage = 10;
    state = sail(sail(state, 'imperial', NINE_STARS), 'jade', HEAVENLY_COURT);
    state = applyCampaignAction(state, proclaim);
    expect(routeTerms(state, 'pilgrims').toll).toBe(35);
    expect(campaignBlocker(state, { type: 'resolve', duty: 0 })).toContain('Realm Borderlands');
    state = applyCampaignAction(state, { type: 'resolve', duty: 1 });
    expect(upperCampaign(state).decree?.status).toBe('active');
    state = sail(advanceSeason(state), 'pilgrims', REALM_BORDERLANDS);
    state = applyCampaignAction(state, { type: 'resolve', duty: 0 });
    expect(upperCampaign(state).decree?.status).toBe('resolved');
    expect(state.lastEventMessage).toContain('campaign is complete');
    expect(applyCampaignAction(state, { type: 'resolve', duty: 0 })).toBe(state);
    expect(upperCampaign(deserializeSave(serializeSave(state))).decree?.completed).toEqual([1, 0]);
  });

  it('ends an overdue decree, removes its discount, and permits a second attempt', () => {
    let state = start();
    state.upperRealm.immortalRealm = 12;
    state.upperRealm.numberedStage = 10;
    state = sail(sail(state, 'imperial', NINE_STARS), 'jade', HEAVENLY_COURT);
    state = applyCampaignAction(state, { type: 'proclaim', law: 'open_gates' });
    expect(routeTerms(state, 'jade').toll).toBe(35);
    for (let turn = 0; turn < 17; turn++) state = advanceSeason(state);
    expect(upperCampaign(state).decree?.status).toBe('failed');
    expect(routeTerms(state, 'jade').toll).toBe(55);
    expect(upperCampaign(applyCampaignAction(state, { type: 'proclaim', law: 'protection' })).decree).toMatchObject({
      status: 'active', law: 'protection', completed: [],
    });
  });
});
