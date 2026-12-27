import { describe, expect, it } from 'vitest';
import { getDilemmaDef } from '../data';
import { calcSubRealmStepCost } from '../formulas';
import { prependHistory } from '../history';
import { interactWithPerson, personRecord, seasonNumber } from '../people';
import {
  advanceReviewedSeason, advanceSeason, allocateQi, attemptMajorBreakthrough, continueAsHeir,
  createInitialGameState, creditPassiveQi, foundOrganization, joinOrganization, performAction,
  resolveDilemma, runSeclusion,
} from '../simulation';
import { deserializeSave, serializeSave } from '../storage';
import { shatterVoidAndAscend } from '../system10';
import type { HistoryEntry } from '../types';

function create() {
  return createInitialGameState({
    name: 'Lan', gender: 'female', hairStyle: 'wild', facialMark: 'unmarked', robePalette: 'ivory_jade',
    rootTier: 'dual', rootElements: ['Metal', 'Water'], rootVariant: null, fateTraitId: 'old_master_ring',
  }, 1000);
}

describe('Full-campaign playtest regressions', () => {
  it('reaches the Heavenly Gate within a playable number of seasons using ordinary training', () => {
    let state = create();
    let clock = 1000;
    let turns = 0;
    let random = 2027;
    const rng = () => {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      return random / 4294967296;
    };
    const openingRate = state.calendar.seasonQiRate;
    while (state.cultivator.alive && !state.cultivator.qiPath.mastered && turns < 220) {
      clock += 600_000;
      state = creditPassiveQi(state, clock).state;
      const tier = state.cultivator.qiPath.tierIndex;
      const cost = calcSubRealmStepCost(tier);
      const body = state.cultivator.bodyPath;
      if (tier < 6 && (body.tierIndex < tier || (body.tierIndex === tier && body.subRealm < 10))) {
        state = allocateQi(state, 'body', Math.min(state.cultivator.qiReserve, calcSubRealmStepCost(body.tierIndex) * 3));
      }
      state = allocateQi(state, 'qi');
      while (state.calendar.actionsRemaining && state.cultivator.qiPath.tierIndex === tier && !state.cultivator.qiPath.mastered) {
        if (state.cultivator.heartDemons >= 12) state = performAction(state, 'calm_mind');
        else if (state.cultivator.qiPath.storedQi >= cost - 1e-5) state = attemptMajorBreakthrough(state, rng).state;
        else state = performAction(state, 'meditate');
        state = allocateQi(state, 'qi');
      }
      if (!state.cultivator.qiPath.mastered) {
        state = advanceSeason(state, clock);
        turns++;
      }
    }
    expect(openingRate).toBe(3.64);
    expect(state.cultivator.qiPath.mastered).toBe(true);
    expect(state.cultivator.age).toBeLessThan(65);
    expect(shatterVoidAndAscend(state, null, '', '').upperRealm.unlocked).toBe(true);
    expect(state.historyBook.some(entry => entry.milestone && entry.summary.includes('awakened'))).toBe(true);
  });

  it('pauses seclusion before a deadline and requires the shared season review', () => {
    let state = interactWithPerson(create(), 'liu', 'promise');
    const retreat = runSeclusion(state, 4, 'Elder Lin', 2000);
    expect(retreat.seasonsCompleted).toBe(1);
    state = retreat.state;
    expect(personRecord(state, 'liu').promise?.status).toBe('open');
    expect(runSeclusion(state, 4, 'Elder Lin').seasonsCompleted).toBe(0);
    const turn = seasonNumber(state);
    expect(advanceReviewedSeason(state, turn)).toBe(state);
    state = resolveDilemma(state, getDilemmaDef(state.calendar.activeDilemmaId).defaultChoiceIndex);
    expect(advanceReviewedSeason(state, turn - 1)).toBe(state);
    state = advanceReviewedSeason(state, turn, 3000);
    expect(personRecord(state, 'liu').promise?.status).toBe('broken');
  });

  it('does not allow seclusion to skip an ascended review', () => {
    const state = create();
    state.upperRealm.unlocked = true;
    const outcome = runSeclusion(state, 10, 'Elder Lin', 2000);
    expect(outcome.seasonsCompleted).toBe(0);
    expect(outcome.state.calendar).toEqual(state.calendar);
  });

  it('preserves halls and rank when rejoining the same organization or founding it again', () => {
    let state = create();
    state.cultivator.age = 16;
    state.cultivator.qiPath.tierIndex = 1;
    state.cultivator.spiritStones = 2500;
    state = joinOrganization(state, state.rivals[0].orgId);
    const id = state.stronghold.orgId;
    expect(id).toBeTruthy();
    expect(joinOrganization(state, id!)).toBe(state);
    state = foundOrganization(state, 'Rainbell Hall', 'sect');
    expect(state.stronghold.rank).toBe(10);
    expect(foundOrganization(state, 'rainbell hall', 'sect')).toBe(state);
  });

  it('keeps inherited manuals while clearing a predecessor’s personal traits and spouse', () => {
    const state = create();
    state.cultivator.rootTier = 'variant';
    state.cultivator.rootVariant = 'blood';
    state.cultivator.bodyPath = { tierIndex: 6, subRealm: 10, storedQi: 2_000_000, mastered: true };
    state.cultivator.pendingBreakthroughBonus = 18;
    state.relationships.companions[0].married = true;
    state.relationships.spouseId = state.relationships.companions[0].id;
    state.relationships.marriageType = 'love';
    state.relationships.heirs.push({
      id: 'child', name: 'Lan Chen', age: 16, rootTier: 'mixed', elements: ['Water'],
      cultivationLevel: 2, aptitude: 10, combatPower: 100, equippedArmorId: null, equippedWeaponId: null,
    });
    const heir = continueAsHeir(state, 'child');
    expect(heir.cultivator.rootVariant).toBeNull();
    expect(heir.cultivator.rootElements).toHaveLength(3);
    expect(heir.cultivator.bodyPath).toMatchObject({ tierIndex: 0, subRealm: 1, mastered: false });
    expect(heir.cultivator.pendingBreakthroughBonus).toBe(0);
    expect(heir.cultivator.ownedManuals).toEqual(state.cultivator.ownedManuals);
    expect(heir.relationships.spouseId).toBeNull();
    expect(heir.relationships.companions[0].married).toBe(false);
  });

  it('does not charge an action for training a mastered body or purging a clean mind', () => {
    const state = create();
    state.cultivator.bodyPath.mastered = true;
    expect(performAction(state, 'body_drill')).toBe(state);
    expect(performAction(state, 'calm_mind')).toBe(state);
  });

  it('retains milestones through routine history and save reloads', () => {
    const state = create();
    const first = state.historyBook[0];
    for (let index = 0; index < 275; index++) {
      const activity: HistoryEntry = { id: `routine-${index}`, year: index, season: 'Summer',
        age: index + 10, category: 'economy', summary: 'Traded goods' };
      prependHistory(state, activity);
    }
    expect(state.historyBook).toHaveLength(201);
    expect(first.milestone).toBe(true);
    expect(deserializeSave(serializeSave(state)).historyBook.map(entry => entry.id)).toContain(first.id);
  });
});
