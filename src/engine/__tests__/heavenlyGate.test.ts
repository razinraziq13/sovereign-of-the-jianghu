import { describe, expect, it } from 'vitest';
import { advanceSeason, allocateQi, createInitialGameState } from '../simulation';
import { interactWithPerson, personRecord } from '../people';
import { provinceAction } from '../province';
import { deserializeSave, serializeSave } from '../storage';
import { attemptUpperBreakthrough, shatterVoidAndAscend, upperRealmLabel } from '../system10';

const fresh = () => createInitialGameState({
  name: 'Mei', gender: 'female', hairStyle: 'wild', facialMark: 'unmarked',
  robePalette: 'ivory_jade', rootTier: 'dual', rootElements: ['Metal', 'Water'],
  rootVariant: null, fateTraitId: 'celestial_orphan',
}, 1000);

describe('People and the Heavenly Gate', () => {
  it('keeps a promise through training on its deadline and preserves the memory in saves', () => {
    let state = interactWithPerson(fresh(), 'liu', 'promise');
    state = advanceSeason(state, 2000);
    expect(personRecord(state, 'liu').promise?.status).toBe('open');
    state = interactWithPerson(state, 'liu', 'train');
    expect(personRecord(state, 'liu').trust).toBe(18);
    expect(interactWithPerson(state, 'liu', 'train')).toBe(state);
    const reloaded = deserializeSave(serializeSave(state));
    expect(personRecord(reloaded!, 'liu').promise?.status).toBe('kept');
    expect(personRecord(reloaded!, 'liu').memories[0].text).toContain('Kept a promise');
  });

  it('settles a missed deadline only once', () => {
    let state = interactWithPerson(fresh(), 'qing', 'promise');
    for (let i = 0; i < 3; i++) state = advanceSeason(state, 2000 + 1000 * i);
    const record = personRecord(state, 'qing');
    expect(record.trust).toBe(-20);
    expect(record.promise?.status).toBe('broken');
    expect(record.memories.filter(memory => memory.text.includes('Missed'))).toHaveLength(1);
  });

  it('requires mortal mastery, opens the province, carries contacts forward, and reaches all 10 stages', () => {
    let state = interactWithPerson(fresh(), 'liu', 'train');
    state.cultivator.qiPath = { tierIndex: 6, subRealm: 10, storedQi: 0, mastered: false };
    expect(shatterVoidAndAscend(state, null, '', '').upperRealm.unlocked).toBe(false);
    state.cultivator.qiReserve = 2_000_000;
    state = allocateQi(state, 'qi');
    state = shatterVoidAndAscend(state, null, '', 'Mei Lin');
    expect(upperRealmLabel(state.upperRealm)).toBe('True Immortal 1');
    expect(state.upperRealm.ownedLowerRealms[0].heirName).toBe('Mei Lin');
    state = provinceAction(state, 'survey');
    state = provinceAction(state, 'claim');
    expect(state.upperRealm.province?.residence).toBe('sanctuary');
    expect(provinceAction(state, 'patron')).toBe(state);
    state = advanceSeason(state, 2000);
    expect(state.upperRealm.province?.letterFrom).toBe('liu');
    state.upperRealm.immortalQi = 500_000_000;
    for (let stage = 2; stage <= 10; stage++) {
      state = attemptUpperBreakthrough(state);
      expect(upperRealmLabel(state.upperRealm)).toBe(`True Immortal ${stage}`);
    }
    state = attemptUpperBreakthrough(state);
    expect(upperRealmLabel(state.upperRealm)).toBe('Heaven Immortal · Early');
  });

  it('rehydrates an existing ascended save at the corresponding numbered stage', () => {
    const state = fresh();
    state.upperRealm.unlocked = true;
    state.upperRealm.immortalStage = 'Late';
    const reloaded = deserializeSave(serializeSave(state))!;
    expect(upperRealmLabel(reloaded.upperRealm)).toBe('True Immortal 7');
    expect(reloaded.upperRealm.province?.residence).toBe('guest');
  });
});
