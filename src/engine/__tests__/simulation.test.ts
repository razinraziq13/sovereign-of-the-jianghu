import { describe, expect, it } from 'vitest';
import {
  calcBreakthroughBreakdown,
  calcHallUpgradeCost,
  calcQiPerTick,
  calcSubRealmStepCost,
  getAlignmentBand,
  resolvePortraitPath,
} from '../formulas';
import {
  advanceSeason,
  allocateQi,
  attemptMajorBreakthrough,
  createInitialGameState,
  creditPassiveQi,
  foundOrganization,
  joinOrganization,
  performAction,
  runSeclusion,
  upgradeHall,
} from '../simulation';
import { deserializeSave, serializeSave } from '../storage';
import type { CharacterCreationConfig } from '../types';

const baseConfig: CharacterCreationConfig = {
  name: 'Lin Feng',
  gender: 'male',
  hairStyle: 'wild',
  facialMark: 'unmarked',
  robePalette: 'ivory_jade',
  rootTier: 'mixed',
  rootElements: ['Metal', 'Wood', 'Water'],
  rootVariant: null,
  fateTraitId: 'golden_abacus',
};

describe('Sovereign of the Jianghu simulation engine', () => {
  it('computes Qi/tick and hall upgrade exponential costs per GDD', () => {
    const state = createInitialGameState(baseConfig, 1000);
    // Golden Abacus has 0 vein bonus, Mixed root is 1.0x, base tick = 2.0, hall 0
    expect(calcQiPerTick(state)).toBe(2.0);
    expect(calcHallUpgradeCost(0)).toBe(500);
    expect(calcHallUpgradeCost(1)).toBe(1250);
    expect(calcHallUpgradeCost(2)).toBe(3125);
    expect(calcHallUpgradeCost(3)).toBe(7813); // Math.round(500 * 2.5^3) = Math.round(7812.5)
    expect(calcHallUpgradeCost(4)).toBe(19531);
  });

  it('matches the Page 14 Nascent Soul 10 breakthrough example (53% odds, 16,500 retained on failure)', () => {
    const state = createInitialGameState(baseConfig, 1000);
    state.cultivator.qiPath = { tierIndex: 3, subRealm: 10, storedQi: 22000, mastered: false };
    state.cultivator.bodyPath = { tierIndex: 3, subRealm: 10, storedQi: 0, mastered: false };
    state.cultivator.heartDemons = 0;

    expect(calcSubRealmStepCost(3)).toBe(22000);
    const breakdown = calcBreakthroughBreakdown(state);
    expect(breakdown.baseOdds).toBe(45);
    expect(breakdown.bodyBonus).toBe(8);
    expect(breakdown.finalOdds).toBe(53);

    // Force failure (rng returns 0.99 -> roll 99 >= 53)
    const failRes = attemptMajorBreakthrough(state, () => 0.99);
    expect(failRes.succeeded).toBe(false);
    expect(failRes.state.cultivator.qiPath.subRealm).toBe(10);
    expect(failRes.state.cultivator.qiPath.storedQi).toBe(16500);
    expect(failRes.state.cultivator.heartDemons).toBe(10);
    expect(failRes.state.cultivator.lifespan).toBeLessThan(state.cultivator.lifespan);
  });

  it('applies Heavenly Single +15 early bonus and -10 Golden Core+ penalty', () => {
    const state = createInitialGameState({ ...baseConfig, rootTier: 'heavenly', rootElements: ['Fire'] }, 1000);
    state.cultivator.qiPath = { tierIndex: 0, subRealm: 10, storedQi: 100, mastered: false };
    state.cultivator.bodyPath = { tierIndex: 0, subRealm: 1, storedQi: 0, mastered: false };
    state.cultivator.heartDemons = 0;
    expect(calcBreakthroughBreakdown(state).rootBonus).toBe(15);

    state.cultivator.qiPath.tierIndex = 1;
    expect(calcBreakthroughBreakdown(state).rootBonus).toBe(15);

    state.cultivator.qiPath.tierIndex = 2; // Golden Core
    expect(calcBreakthroughBreakdown(state).rootBonus).toBe(-10);
  });

  it('caps passive Qi allowance at 600s across sessions and ignores negative elapsed time', () => {
    const start = 10_000;
    const state = createInitialGameState(baseConfig, start);
    // Negative time ignored
    const neg = creditPassiveQi(state, start - 5000);
    expect(neg.creditedSeconds).toBe(0);
    expect(neg.creditedQi).toBe(0);

    // 400s elapsed -> credits 400s
    const mid = creditPassiveQi(state, start + 400_000);
    expect(mid.creditedSeconds).toBe(400);
    expect(mid.state.calendar.seasonCreditedSeconds).toBe(400);

    // 1000s later -> only remaining 200s credited
    const cap = creditPassiveQi(mid.state, start + 1_400_000);
    expect(cap.creditedSeconds).toBe(200);
    expect(cap.state.calendar.seasonCreditedSeconds).toBe(600);

    // Further waiting credits 0 until season advances
    const over = creditPassiveQi(cap.state, start + 5_000_000);
    expect(over.creditedSeconds).toBe(0);
  });

  it('advances body path safely across tiers and stops qi path at sub-realm 10', () => {
    const state = createInitialGameState(baseConfig, 1000);
    state.cultivator.qiReserve = 1200;
    const afterBody = allocateQi(state, 'body', 1000);
    expect(afterBody.cultivator.bodyPath.tierIndex).toBe(1);
    expect(afterBody.cultivator.bodyPath.subRealm).toBe(1);

    const stateQi = createInitialGameState(baseConfig, 1000);
    stateQi.cultivator.qiReserve = 1500;
    const afterQi = allocateQi(stateQi, 'qi', 1500);
    expect(afterQi.cultivator.qiPath.tierIndex).toBe(0);
    expect(afterQi.cultivator.qiPath.subRealm).toBe(10);
    expect(afterQi.cultivator.qiPath.storedQi).toBe(100);
    expect(afterQi.cultivator.qiReserve).toBe(500); // excess kept
  });

  it('ages cultivator on winter close and runs multi-season seclusion properly', () => {
    const state = createInitialGameState(baseConfig, 1000);
    const after4 = runSeclusion(state, 4, 'Elder Mo', 2000);
    expect(after4.seasonsCompleted).toBe(4);
    expect(after4.state.calendar.year).toBe(2);
    expect(after4.state.calendar.seasonIndex).toBe(0);
    expect(after4.state.cultivator.age).toBe(11);
    expect(after4.state.calendar.actionsRemaining).toBe(2);
    // 4 seasons * (600 passive + 600 actions) * 2.0 Qi/s = 9600 Qi
    expect(after4.totalQiGained).toBe(9600);
  });

  it('supports joining/founding organizations, hall upgrades, alignment themes, and portrait aging', () => {
    let state = createInitialGameState(baseConfig, 1000);
    expect(resolvePortraitPath(state.cultivator)).toBe('assets/portraits/male_child.jpg');
    expect(getAlignmentBand(50)).toBe('righteous');
    expect(getAlignmentBand(0)).toBe('neutral');
    expect(getAlignmentBand(-50)).toBe('demonic');

    // Too young at Age 10 to join
    expect(joinOrganization(state, 'azure_cloud_sect').stronghold.orgId).toBeNull();

    // Advance to Age 16 and Foundation Est.
    state.cultivator.age = 16;
    state.cultivator.facialMark = 'scar';
    expect(resolvePortraitPath(state.cultivator)).toBe('assets/portraits/male_youth_scar.jpg');
    state.cultivator.qiPath.tierIndex = 1;
    state.cultivator.spiritStones = 2000;
    state = foundOrganization(state, 'Jade Ink Hall', 'sect');
    expect(state.stronghold.rank).toBe(10);
    // Meditation Pavilion starts at L1; upgrade L1->L2 costs 1250
    state = upgradeHall(state, 'meditation_pavilion');
    expect(state.stronghold.halls.meditation_pavilion).toBe(2);
    expect(state.cultivator.spiritStones).toBe(2000 - 500 - 1250);

    // Grandmaster portrait at 36+
    state.cultivator.age = 40;
    expect(resolvePortraitPath(state.cultivator)).toBe('assets/portraits/male_grandmaster.jpg');

    // Next season updates Qi rate to reflect Meditation Pavilion L2
    state = advanceSeason(state, 5000);
    expect(state.calendar.seasonQiRate).toBe(3.0);

    // Actions decrease count
    state = performAction(state, 'meditate');
    expect(state.calendar.actionsRemaining).toBe(1);
  });

  it('round-trips JSON save export/import faithfully', () => {
    const state = createInitialGameState(baseConfig, 123456);
    const json = serializeSave(state, 123456);
    const restored = deserializeSave(json);
    expect(restored.cultivator.name).toBe('Lin Feng');
    expect(restored.calendar.lastCreditedAt).toBe(123456);
    expect(restored.version).toBe(1);
  });
});
