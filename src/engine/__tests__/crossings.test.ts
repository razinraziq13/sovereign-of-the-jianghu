import { describe, expect, it } from 'vitest';
import {
  applyCrossingAction, contactLocation, crossingBlocker, crossingsState, HEAVENLY_COURT, NINE_STARS, routeTerms,
} from '../crossings';
import { FIRST_DOMAIN, provinceAction } from '../province';
import { advanceSeason, createInitialGameState } from '../simulation';
import { deserializeSave, serializeSave } from '../storage';
import { mineImmortalCrystals, shatterVoidAndAscend } from '../system10';
import { seasonNumber } from '../people';

function ascend() {
  const state = createInitialGameState({
    name: 'Mei', gender: 'female', hairStyle: 'wild', facialMark: 'unmarked',
    robePalette: 'ivory_jade', rootTier: 'dual', rootElements: ['Metal', 'Water'],
    rootVariant: null, fateTraitId: 'celestial_orphan',
  }, 1000);
  state.cultivator.qiPath = { tierIndex: 6, subRealm: 10, mastered: true, storedQi: 2_000_000 };
  return shatterVoidAndAscend(state, null, '', '');
}

describe('Upper Realm skyship crossings', () => {
  it('requires a ship, pays the route toll once, and resumes a two-season voyage from a save', () => {
    let state = ascend();
    const depart = { type: 'depart', route: 'freewake' } as const;
    expect(applyCrossingAction(state, depart)).toBe(state);
    expect(applyCrossingAction(state, { type: 'depart', route: 'jade' })).toBe(state);
    state = applyCrossingAction(state, { type: 'buy_ship', ship: 'cloud_skiff' });
    state = applyCrossingAction(state, depart);
    expect(state.upperRealm.immortalCrystals).toBe(148);
    expect(state.calendar.actionsRemaining).toBe(1);
    expect(crossingsState(state).voyage?.arrival).toBe(seasonNumber(state) + 2);
    expect(applyCrossingAction(state, depart)).toBe(state);
    expect(applyCrossingAction(state, { type: 'depart', route: 'jade' })).toBe(state);
    expect(provinceAction(state, 'contract')).toBe(state);
    expect(mineImmortalCrystals(state)).toBe(state);
    state = advanceSeason(deserializeSave(serializeSave(state)), 2000);
    expect(crossingsState(state).voyage).not.toBeNull();
    state = advanceSeason(state, 3000);
    expect(state.upperRealm.domain).toBe(NINE_STARS);
    expect(crossingsState(state).voyage).toBeNull();
    expect(state.upperRealm.immortalCrystals).toBe(148);
    expect(state.lastEventMessage).toContain('Docked at Nine Stars');
  });

  it('preserves an old save already in Nine Stars and prevents bypasses through other domains', () => {
    const legacy = ascend();
    legacy.upperRealm.domain = NINE_STARS;
    let state = deserializeSave(serializeSave(legacy));
    expect(crossingsState(state).port).toBe(NINE_STARS);
    state = applyCrossingAction(state, { type: 'buy_ship', ship: 'cloud_skiff' });
    state = advanceSeason(applyCrossingAction(state, { type: 'depart', route: 'jade' }));
    expect(state.upperRealm.domain).toBe(HEAVENLY_COURT);
    expect(applyCrossingAction(state, { type: 'depart', route: 'imperial' })).toBe(state);
  });

  it('follows independent itineraries and settles the court path with both port testimonies', () => {
    let state = ascend();
    expect(contactLocation(state, 'yan')).toBe(FIRST_DOMAIN);
    expect(contactLocation(state, 'su')).toBe(NINE_STARS);
    expect(applyCrossingAction(state, { type: 'speak', contact: 'su' })).toBe(state);
    state = applyCrossingAction(state, { type: 'speak', contact: 'lan' });
    expect(crossingsState(state).contacts.lan?.testimony).toBe(true);
    state = applyCrossingAction(state, { type: 'buy_ship', ship: 'cloud_skiff' });
    state = applyCrossingAction(state, { type: 'depart', route: 'imperial' });
    state = advanceSeason(state, 2000);
    expect(contactLocation(state, 'yan')).toBe(NINE_STARS);
    state = applyCrossingAction(state, { type: 'speak', contact: 'su' });
    state = applyCrossingAction(state, { type: 'sign', accord: 'court' });
    expect(crossingsState(state).accord).toBe('court');
    expect(routeTerms(state, 'imperial').toll).toBe(15);
    const calibrated = applyCrossingAction(state, { type: 'calibrate' });
    expect(calibrated.upperRealm.daoLaws.space).toBe(state.upperRealm.daoLaws.space + 1);
    expect(applyCrossingAction(calibrated, { type: 'calibrate' })).toBe(calibrated);
  });

  it('settles the free ports path using freight and awards the delivery bonus', () => {
    let state = ascend();
    state = applyCrossingAction(state, { type: 'speak', contact: 'yan' });
    state = applyCrossingAction(state, { type: 'buy_ship', ship: 'cloud_skiff' });
    state = applyCrossingAction(state, { type: 'load', cargo: 'medicine' });
    expect(applyCrossingAction(state, { type: 'deliver' })).toBe(state);
    state = applyCrossingAction(state, { type: 'depart', route: 'imperial' });
    state = applyCrossingAction(advanceSeason(state), { type: 'deliver' });
    state = applyCrossingAction(state, { type: 'sign', accord: 'free_ports' });
    expect(routeTerms(state, 'freewake').toll).toBe(0);
    state = applyCrossingAction(state, { type: 'load', cargo: 'charts' });
    state = applyCrossingAction(state, { type: 'depart', route: 'imperial' });
    state = advanceSeason(state);
    const crystals = state.upperRealm.immortalCrystals;
    const delivered = applyCrossingAction(state, { type: 'deliver' });
    expect(delivered.upperRealm.immortalCrystals - crystals).toBe(135);
    expect(applyCrossingAction(delivered, { type: 'sign', accord: 'court' })).toBe(delivered);
  });

  it('rescues the clinic with a passenger and cargo and opens the winter route', () => {
    let state = provinceAction(ascend(), 'contract');
    state = applyCrossingAction(state, { type: 'buy_ship', ship: 'star_junk' });
    state = applyCrossingAction(state, { type: 'load', cargo: 'medicine' });
    state = applyCrossingAction(state, { type: 'invite_mei' });
    expect(contactLocation(state, 'mei')).toBe('aboard');
    state = applyCrossingAction(state, { type: 'depart', route: 'freewake' });
    state = advanceSeason(advanceSeason(state));
    expect(crossingsState(state)).toMatchObject({ clinicSupplied: true, cargo: null, passenger: null, deliveries: 1 });
    expect(contactLocation(state, 'mei')).toBe(NINE_STARS);
    state = advanceSeason(state);
    expect(crossingBlocker(state, { type: 'depart', route: 'freewake' })).toBe('Closed by winter storms.');
    state = applyCrossingAction(state, { type: 'sign', accord: 'rescue' });
    expect(routeTerms(state, 'freewake')).toMatchObject({ open: true, seasons: 1 });
  });
});
