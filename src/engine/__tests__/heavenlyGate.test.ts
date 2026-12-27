import { describe, expect, it } from 'vitest';
import { advanceSeason, advanceUpperSeason, allocateQi, continueAsHeir, createInitialGameState, resolveDilemma } from '../simulation';
import { interactWithPerson, personRecord, promisesDueThisSeason, seasonNumber } from '../people';
import { provinceAction } from '../province';
import { deserializeSave, serializeSave } from '../storage';
import { attemptUpperBreakthrough, cultivateUpperRealm, issueEmergencyEdict, mineImmortalCrystals, shatterVoidAndAscend, tickUpperRealmSeason, upperRealmLabel } from '../system10';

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
    state.stronghold.rank = 10;
    state.stronghold.orgName = 'Rainbell Sect';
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
    state.cultivator.qiPath.tierIndex = 6;
    state.upperRealm.unlocked = true;
    state.upperRealm.immortalStage = 'Late';
    const reloaded = deserializeSave(serializeSave(state))!;
    expect(upperRealmLabel(reloaded.upperRealm)).toBe('True Immortal 7');
    expect(reloaded.upperRealm.province?.residence).toBe('guest');
  });
});

function ascend(withTerritory = false) {
  const state = fresh();
  state.cultivator.qiPath = { tierIndex: 6, subRealm: 10, mastered: true, storedQi: 2_000_000 };
  state.upperRealm.altarBuilt = true;
  if (withTerritory) {
    state.stronghold.rank = 10;
    state.stronghold.orgName = 'Rainbell Sect';
  }
  return shatterVoidAndAscend(state, null, '', 'Mei Lin');
}

describe('Ascension pacing, succession and season review', () => {
  it('archives the former ascendant and resets the heir’s access and personal promises', () => {
    let state = interactWithPerson(ascend(true), 'liu', 'promise');
    state = provinceAction(state, 'patron');
    state.upperRealm.trueImmortalStage = 7;
    state.relationships.heirs.push({
      id: 'mei-lin', name: 'Mei Lin', age: 16, rootTier: 'mixed', elements: ['Metal'], cultivationLevel: 1,
      aptitude: 1, combatPower: 100, equippedWeaponId: null, equippedArmorId: null,
    });
    const heir = continueAsHeir(state, 'mei-lin');
    expect(heir.upperRealm.unlocked).toBe(false);
    expect(heir.upperRealm.province).toBeUndefined();
    expect(heir.cultivator.isEternal).toBe(false);
    expect(personRecord(heir, 'liu').promise).toBeUndefined();
    expect(personRecord(heir, 'liu').memories).toHaveLength(1);
    expect(heir.legacy.ascendedAncestors?.[0]).toMatchObject({
      name: 'Mei', realm: 'True Immortal 7', upperRealm: { province: { residence: 'patron' } },
    });
    expect(cultivateUpperRealm(heir, 'sword')).toBe(heir);
    expect(shatterVoidAndAscend(heir, null, '', '').upperRealm.unlocked).toBe(false);
    expect(deserializeSave(serializeSave(heir)).legacy.ascendedAncestors).toHaveLength(1);
  });

  it('repairs already inherited Upper Realm access without discarding the archived realm', () => {
    const state = ascend(true);
    state.cultivator.qiPath = { tierIndex: 0, subRealm: 2, mastered: false, storedQi: 0 };
    expect(deserializeSave(serializeSave(state))).toMatchObject({
      upperRealm: { unlocked: false }, legacy: { ascendedAncestors: [{ realm: 'True Immortal 1' }] },
    });
  });

  it('uses the action budget for cultivation and mining and reaches Heaven Immortal across seasons', () => {
    let state = ascend();
    state = mineImmortalCrystals(state);
    expect(state.upperRealm).toMatchObject({ immortalQi: 5_000_000, immortalCrystals: 290 });
    state = cultivateUpperRealm(state, 'sword');
    expect(state.upperRealm.immortalCrystals).toBe(290);
    expect(state.calendar.actionsRemaining).toBe(0);
    expect(mineImmortalCrystals(state)).toBe(state);
    expect(cultivateUpperRealm(state, 'sword')).toBe(state);
    const reached = new Set<number>();
    for (let turn = 0; turn < 24 && state.upperRealm.immortalRealm === 8; turn++) {
      if (!state.calendar.actionsRemaining) state = advanceSeason(state, 2000 + turn * 1000);
      state = cultivateUpperRealm(state, 'sword');
      state = attemptUpperBreakthrough(state);
      reached.add(state.upperRealm.trueImmortalStage ?? 0);
    }
    expect([...reached]).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(state.upperRealm.immortalRealm).toBe(9);
    expect(seasonNumber(state)).toBeGreaterThanOrEqual(8);
  });

  it('gives no Canglan income to wanderers and repairs old synthetic holdings', () => {
    const state = ascend();
    const holdings = state.upperRealm.ownedLowerRealms[0];
    expect(holdings).toMatchObject({ ownedByPlayer: false, controlledRegions: 0, vassalCount: 0, faithPerSeason: 0 });
    const faith = state.upperRealm.incenseFaith;
    tickUpperRealmSeason(state, true);
    expect(state.upperRealm.incenseFaith).toBe(faith);
    delete state.upperRealm.canglanOwnershipVerified;
    Object.assign(holdings, { ownedByPlayer: true, controlledRegions: 1, vassalCount: 1, faithPerSeason: 350 });
    expect(deserializeSave(serializeSave(state)).upperRealm.ownedLowerRealms[0]).toMatchObject({
      ownedByPlayer: false, faithPerSeason: 0,
    });
  });

  it('uses exactly one edict to repel a real proxy attack', () => {
    const state = ascend(true);
    expect(issueEmergencyEdict(state, 'canglan')).toBe(state);
    state.upperRealm.ownedLowerRealms[0].underProxyAttackBy = 'king_mo';
    const result = issueEmergencyEdict(state, 'canglan');
    expect(result.upperRealm.emergencyEdictsRemaining).toBe(2);
    expect(result.upperRealm.ownedLowerRealms[0].underProxyAttackBy).toBeNull();
    expect(result.upperRealm.ownedLowerRealms[0].faithPerSeason).toBeGreaterThan(0);
    expect(issueEmergencyEdict(result, 'canglan')).toBe(result);
    expect(result.historyBook[0].summary).toContain('repelled the proxy attack');
  });

  it('requires explicit dilemma resolution and rejects a stale season review', () => {
    let state = interactWithPerson(ascend(), 'liu', 'promise');
    state = advanceSeason(state);
    const reviewed = seasonNumber(state);
    expect(promisesDueThisSeason(state).map(person => person.id)).toEqual(['liu']);
    expect(advanceUpperSeason(state, reviewed)).toBe(state);
    state = resolveDilemma(state, 0);
    expect(state.calendar.dilemmaResolvedChoice).toBe(0);
    expect(advanceUpperSeason(state, reviewed - 1)).toBe(state);
    state = advanceUpperSeason(state, reviewed);
    expect(personRecord(state, 'liu').promise?.status).toBe('broken');
    expect(seasonNumber(state)).toBe(reviewed + 1);
  });
});
