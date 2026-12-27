import { describe, expect, it } from 'vitest';
import { applyCrossingAction, CHAOS_VOID, crossingsState, HEAVENLY_COURT, NINE_STARS, routeTerms } from '../crossings';
import { applyFrontierAction, expeditionPayout, frontierState, voidDanger } from '../frontier';
import { advanceSeason, createInitialGameState } from '../simulation';
import { deserializeSave, serializeSave } from '../storage';
import { mineImmortalCrystals, shatterVoidAndAscend } from '../system10';

function ascend() {
  const start = createInitialGameState({
    name: 'Mei', gender: 'female', hairStyle: 'wild', facialMark: 'unmarked',
    robePalette: 'ivory_jade', rootTier: 'dual', rootElements: ['Metal', 'Water'],
    rootVariant: null, fateTraitId: 'celestial_orphan',
  }, 1000);
  start.cultivator.qiPath = { tierIndex: 6, subRealm: 10, mastered: true, storedQi: 2_000_000 };
  const state = shatterVoidAndAscend(start, null, '', '');
  state.upperRealm.immortalCrystals = 850;
  return applyCrossingAction(state, { type: 'buy_ship', ship: 'star_junk' });
}

function atCourt() {
  let state = ascend();
  state = advanceSeason(applyCrossingAction(state, { type: 'depart', route: 'imperial' }));
  return advanceSeason(applyCrossingAction(state, { type: 'depart', route: 'jade' }));
}

function atVoid() {
  return advanceSeason(applyCrossingAction(atCourt(), { type: 'depart', route: 'convoy' }));
}

describe('Heavenly Court and Chaos Void', () => {
  it('connects all ports by ship and preserves a legacy save already visiting the capital', () => {
    const start = ascend();
    expect(applyCrossingAction(start, { type: 'depart', route: 'rift' })).toBe(start);
    expect(applyFrontierAction(start, { type: 'join', faction: 'seals' })).toBe(start);
    start.upperRealm.domain = HEAVENLY_COURT;
    const restored = deserializeSave(serializeSave(start));
    expect(crossingsState(restored).port).toBe(HEAVENLY_COURT);
    const voyage = applyCrossingAction(restored, { type: 'depart', route: 'jade' });
    expect(crossingsState(voyage).voyage?.destination).toBe(NINE_STARS);
    expect(advanceSeason(voyage).upperRealm.domain).toBe(NINE_STARS);
    expect(atVoid().upperRealm.domain).toBe(CHAOS_VOID);
  });

  it('applies the faction and Court majority to tolls, winter access, and risk', () => {
    let state = atCourt();
    expect(routeTerms(state, 'convoy').toll).toBe(95);
    expect(applyFrontierAction(state, { type: 'vote', bill: 'voidWards', influence: 3 })).toBe(state);
    state = applyFrontierAction(state, { type: 'join', faction: 'wardens' });
    state = applyFrontierAction(state, { type: 'lobby', faction: 'wardens' });
    expect(frontierState(state).influence.wardens).toBe(3);
    state = advanceSeason(state);
    state = applyFrontierAction(state, { type: 'vote', bill: 'voidWards', influence: 2 });
    expect(frontierState(state).laws.voidWards).toBe(true);
    expect(frontierState(state).influence.wardens).toBe(1);
    expect(routeTerms(state, 'convoy').toll).toBe(60);
    expect(routeTerms(state, 'rift').open).toBe(true);
    expect(voidDanger(state, { site: 'abyss', cleared: 2, crystals: 0, qi: 0 })).toBe(39);
    expect(applyFrontierAction(state, { type: 'vote', bill: 'voidWards', influence: 1 })).toBe(state);
    state = applyFrontierAction(state, { type: 'lobby', faction: 'wardens' });
    state = advanceSeason(state);
    state = applyFrontierAction(state, { type: 'vote', bill: 'voidWards', influence: 2 });
    expect(frontierState(state).laws.voidWards).toBe(false);
    expect(routeTerms(state, 'convoy').toll).toBe(95);
  });

  it('closes unwarded winter entry on the Rift Current but allows ships to leave the Void', () => {
    const state = atCourt();
    state.upperRealm.domain = NINE_STARS;
    state.upperRealm.crossings!.port = NINE_STARS;
    state.calendar.seasonIndex = 3;
    expect(routeTerms(state, 'rift').open).toBe(false);
    expect(applyCrossingAction(state, { type: 'depart', route: 'rift' })).toBe(state);
    state.upperRealm.domain = CHAOS_VOID;
    state.upperRealm.crossings!.port = CHAOS_VOID;
    expect(routeTerms(state, 'rift').open).toBe(true);
  });

  it('saves a camp, tracks unbanked finds, and pays once at extraction', () => {
    let state = atVoid();
    state = applyFrontierAction(state, { type: 'prepare', site: 'lantern' });
    const initialCrystals = state.upperRealm.immortalCrystals;
    state = applyFrontierAction(state, { type: 'explore' }, () => 0.99);
    expect(state.upperRealm.immortalCrystals).toBe(initialCrystals);
    expect(applyCrossingAction(state, { type: 'depart', route: 'convoy' })).toBe(state);
    expect(mineImmortalCrystals(state)).toBe(state);
    state = advanceSeason(deserializeSave(serializeSave(state)));
    expect(frontierState(state).expedition?.cleared).toBe(1);
    state = applyFrontierAction(state, { type: 'explore' }, () => 0.99);
    state = applyFrontierAction(state, { type: 'explore' }, () => 0.99);
    expect(frontierState(state).expedition?.cleared).toBe(3);
    const before = state.upperRealm.immortalQi;
    state = applyFrontierAction(state, { type: 'extract' });
    expect(state.upperRealm.immortalCrystals).toBe(initialCrystals + 290);
    expect(state.upperRealm.immortalQi).toBe(before + 17_000_000);
    expect(frontierState(state).voidRecord.completed.lantern).toBe(1);
    expect(applyFrontierAction(state, { type: 'extract' })).toBe(state);
  });

  it('loses unbanked relics on a failed push and unlocks travel again', () => {
    let state = applyFrontierAction(atVoid(), { type: 'prepare', site: 'abyss' });
    state = advanceSeason(applyFrontierAction(state, { type: 'explore' }, () => 0.99));
    const crystals = state.upperRealm.immortalCrystals;
    const demons = state.cultivator.heartDemons;
    state = applyFrontierAction(state, { type: 'explore' }, () => 0);
    expect(state.upperRealm.immortalCrystals).toBe(crystals);
    expect(state.cultivator.heartDemons).toBe(demons + 10);
    expect(frontierState(state).voidRecord.setbacks).toBe(1);
    expect(frontierState(state).expedition).toBeNull();
    expect(crossingsState(applyCrossingAction(state, { type: 'depart', route: 'rift' })).voyage?.destination).toBe(NINE_STARS);
  });

  it('combines League allegiance and the Relic Exchange Act in the extraction payout', () => {
    let state = atCourt();
    state = applyFrontierAction(state, { type: 'join', faction: 'stars' });
    state = applyFrontierAction(state, { type: 'lobby', faction: 'seals' });
    state = advanceSeason(state);
    state = applyFrontierAction(state, { type: 'lobby', faction: 'seals' });
    state = applyFrontierAction(state, { type: 'vote', bill: 'relicExchange', influence: 3 });
    expect(expeditionPayout(state, 100)).toBe(140);
  });
});
