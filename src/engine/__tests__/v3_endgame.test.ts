import { describe, expect, it } from 'vitest';
import { calcCombatRating, calcElementMultiplier, calcSeasonalIncome } from '../formulas';
import {
  advanceSeason,
  bondNatalArtifact,
  claimWarSpoils,
  conceiveOrAdoptHeir,
  continueAsHeir,
  createInitialGameState,
  createSignatureArt,
  declareSectWar,
  fightTournamentRound,
  formTradePact,
  foundOrganization,
  marryCompanion,
  plantSpy,
  reincarnateSameWorld,
  resolveWarPhase1,
  resolveWarPhase2,
  runEspionageMission,
  startTournament,
} from '../simulation';
import { deserializeSave } from '../storage';
import type { CharacterCreationConfig } from '../types';

const baseConfig: CharacterCreationConfig = {
  name: 'Gu Yan',
  gender: 'male',
  hairStyle: 'wild',
  facialMark: 'unmarked',
  robePalette: 'ivory_jade',
  rootTier: 'mortal',
  rootElements: ['Metal', 'Wood', 'Earth', 'Water', 'Fire'],
  rootVariant: null,
  fateTraitId: 'golden_abacus',
};

describe('Phase 3 (V3 Endgame & Launch)', () => {
  it('computes Five-Element Counter Wheel multipliers cleanly', () => {
    expect(calcElementMultiplier('Metal', 'Wood')).toBe(1.25);
    expect(calcElementMultiplier('Wood', 'Metal')).toBe(0.85);
    expect(calcElementMultiplier('Fire', 'Water')).toBe(0.85);
    expect(calcElementMultiplier('Water', 'Fire')).toBe(1.25);
    expect(calcElementMultiplier('Metal', 'Water')).toBe(1.0);
  });

  it('supports planting spies, Cover >= 80 array disabling, sabotage, and cover recovery', () => {
    let state = createInitialGameState(baseConfig, 1000);
    state.cultivator.spiritStones = 1000;
    state = plantSpy(state, 'crimson_moon_cult', 'disciple');
    expect(state.spies[0].cover).toBe(90);

    // Disable Mountain Array requires Cover >= 80
    state = runEspionageMission(state, 'crimson_moon_cult', 'disable_array', () => 0.99);
    const cult = state.rivals.find((r) => r.orgId === 'crimson_moon_cult')!;
    expect(cult.arrayDisabled).toBe(true);
    expect(state.spies[0].cover).toBe(55);

    // Advance season recovers +5 cover
    state = advanceSeason(state, 5000);
    expect(state.spies[0].cover).toBe(60);

    // Insider starts at Cover 65 -> cannot disable array immediately
    state.calendar.actionsRemaining = 2;
    state = plantSpy(state, 'viper_valley', 'insider');
    const before = state;
    state = runEspionageMission(state, 'viper_valley', 'disable_array');
    expect(state.rivals.find((r) => r.orgId === 'viper_valley')?.arrayDisabled).toBe(false);
    expect(state.calendar.actionsRemaining).toBe(before.calendar.actionsRemaining);
  });

  it('resolves Trade Pacts and 3-Phase Sect Wars with Righteous Vassalization tribute', () => {
    let state = createInitialGameState(baseConfig, 1000);
    state.cultivator.age = 18;
    state.cultivator.qiPath.tierIndex = 3; // Nascent Soul -> strong CP
    state.cultivator.bodyPath.tierIndex = 3;
    state.cultivator.spiritStones = 2000;
    state = foundOrganization(state, 'Cloud Peak', 'sect');

    const incBefore = calcSeasonalIncome(state);
    state.rivals.find((r) => r.orgId === 'azure_cloud_sect')!.attitude = 10;
    state = formTradePact(state, 'azure_cloud_sect');
    expect(calcSeasonalIncome(state)).toBe(incBefore + 25);

    // War vs Black Tide Syndicate
    state = declareSectWar(state, 'black_tide_syndicate', () => 0.4); // enemy iron_wall
    state = resolveWarPhase1(state, 'flying_sword'); // counters iron_wall
    expect(state.activeWar?.phase).toBe(2);
    state = resolveWarPhase2(state, false, 'Wood');
    expect(state.activeWar?.phase).toBe(3);
    expect(state.activeWar?.won).toBe(true);

    const incPreVassal = calcSeasonalIncome(state);
    state = claimWarSpoils(state, 'righteous');
    expect(state.rivals.find((r) => r.orgId === 'black_tide_syndicate')?.vassalized).toBe(true);
    expect(calcSeasonalIncome(state)).toBeGreaterThan(incPreVassal);
  });

  it('runs the 3-round Grand Martial Tournament and logs champion in Heavenly Rankings', () => {
    let state = createInitialGameState(baseConfig, 1000);
    state.cultivator.qiPath.tierIndex = 2; // Golden Core beats youth bracket easily
    state.cultivator.bodyPath.tierIndex = 2;
    state = startTournament(state);
    state = fightTournamentRound(state, 'Metal');
    state = fightTournamentRound(state, 'Metal');
    state = fightTournamentRound(state, 'Metal');
    expect(state.tournament?.status).toBe('won');
    expect(state.legacy.champions.length).toBe(1);
    expect(state.tournamentRenownBonus).toBeCloseTo(0.15, 2);
  });

  it('lets Mortal Root fuse a Signature Art one realm earlier (Foundation Est.) and bond Natal Artifacts', () => {
    let state = createInitialGameState(baseConfig, 1000);
    state.cultivator.qiPath.tierIndex = 1; // Foundation Establishment
    state.cultivator.spiritStones = 600;
    state.cultivator.ownedManuals = [
      { id: 'iron_palm_basic', mastery: 'Perfected', progress: 0 },
      { id: 'cloud_swallow_step', mastery: 'Perfected', progress: 0 },
    ];
    const cpBefore = calcCombatRating(state);
    state = bondNatalArtifact(state, 'qingyun_sword');
    expect(state.natalArtifact?.id).toBe('qingyun_sword');
    expect(calcCombatRating(state)).toBeGreaterThan(cpBefore);

    state = createSignatureArt(state, 'Qinghe Cloud Palm', 'iron_palm_basic', 'cloud_swallow_step');
    expect(state.customArts.length).toBe(1);
    expect(state.legacy.lineageArts.length).toBe(1);
    expect(state.customArts[0].name).toBe('Qinghe Cloud Palm');

    // Non-mortal cannot fuse at Foundation Est.
    let dualState = createInitialGameState({ ...baseConfig, rootTier: 'dual', rootElements: ['Metal', 'Water'] }, 1000);
    dualState.cultivator.qiPath.tierIndex = 1;
    dualState.cultivator.ownedManuals = [
      { id: 'iron_palm_basic', mastery: 'Perfected', progress: 0 },
      { id: 'cloud_swallow_step', mastery: 'Perfected', progress: 0 },
    ];
    dualState = createSignatureArt(dualState, 'Early Fail', 'iron_palm_basic', 'cloud_swallow_step');
    expect(dualState.customArts.length).toBe(0);
  });

  it('supports Heir Succession and Same-World Reincarnation keeping history & year intact', () => {
    let state = createInitialGameState(baseConfig, 1000);
    state.cultivator.age = 20;
    state.calendar.year = 12;
    state = marryCompanion(state, 'lin_qingqiu', 'political');
    state = conceiveOrAdoptHeir(state, 'Gu Ming');
    const heirId = state.relationships.heirs[0].id;
    state.relationships.heirs[0].age = 16;
    state.relationships.heirs[0].rootTier = 'dual';

    state = continueAsHeir(state, heirId, 5000);
    expect(state.cultivator.name).toBe('Gu Ming');
    expect(state.legacy.generation).toBe(2);
    expect(state.calendar.year).toBe(12);

    const historyCount = state.historyBook.length;
    const reinc = reincarnateSameWorld(state, { ...baseConfig, name: 'Lan Yi' }, 'Lotus carved door', 9000);
    expect(reinc.cultivator.name).toBe('Lan Yi');
    expect(reinc.cultivator.age).toBe(10);
    expect(reinc.calendar.year).toBe(12);
    expect(reinc.legacy.generation).toBe(3);
    expect(reinc.historyBook.length).toBeGreaterThan(historyCount);
  });

  it('migrates legacy v2 saves cleanly to v3', () => {
    const v3 = createInitialGameState(baseConfig, 1234);
    const legacy = { ...(v3 as unknown as Record<string, unknown>) };
    legacy.version = 2;
    delete legacy.spies;
    delete legacy.activeWar;
    delete legacy.tournament;
    delete legacy.customArts;
    delete legacy.natalArtifact;
    delete legacy.tournamentRenownBonus;
    delete legacy.legacy;

    const raw = JSON.stringify({
      schema: 'sovereign-of-the-jianghu',
      version: 2,
      savedAt: 1234,
      state: legacy,
    });
    const migrated = deserializeSave(raw);
    expect(migrated.version).toBe(3);
    expect(Array.isArray(migrated.spies)).toBe(true);
    expect(migrated.legacy.generation).toBe(1);
    expect(migrated.rivals[0].arrayDisabled).toBe(false);
  });
});
