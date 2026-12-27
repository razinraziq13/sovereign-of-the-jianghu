import { describe, expect, it } from 'vitest';
import { calcSeasonalIncome } from '../formulas';
import {
  advanceSeason,
  buyBusiness,
  createInitialGameState,
  declareSectWar,
  foundOrganization,
  performAction,
  resolveWarPhase1,
} from '../simulation';
import {
  claimImperialTitle,
  continueAsHeadDisciple,
  courtTavernProdigy,
  declareImperialOutlaw,
  duelNemesis,
  getMaxDiscipleSlots,
  getRegionTravelActionCost,
  overthrowImperialCourt,
  passDaoToDisciple,
  payImperialTribute,
  recruitDirectDisciple,
  resolveDragonGuardRaid,
  resolveRoadEncounter,
  suppressImperialThreat,
  tickDisciplesSeason,
  tickImperialCourtSeason,
  travelToRegion,
  upgradeTravelGear,
} from '../system9';

function makeBaseState() {
  return createInitialGameState(
    {
      name: 'Xiao Chen',
      gender: 'male',
      hairStyle: 'noble',
      facialMark: 'unmarked',
      robePalette: 'ivory_jade',
      rootTier: 'dual',
      rootElements: ['Metal', 'Water'],
      rootVariant: null,
      fateTraitId: 'wandering_merchant',
    },
    1000,
  );
}

describe('System 9: Personal Direct Disciples', () => {
  it('scales slots by realm, recruits from trials & tavern, grants 15% passive gain, passes Dao, and succeeds via Head Disciple', () => {
    expect(getMaxDiscipleSlots(0)).toBe(0);
    expect(getMaxDiscipleSlots(1)).toBe(1);
    expect(getMaxDiscipleSlots(2)).toBe(2);
    expect(getMaxDiscipleSlots(3)).toBe(3);

    let s = makeBaseState();
    s.cultivator.qiPath.tierIndex = 2; // Golden Core -> 2 slots
    s.cultivator.spiritStones = 2000;
    s.customArts.push({
      id: 'sig_test_1',
      name: 'Nine-Cloud Sovereign Slash',
      slot: 'ultimate',
      rarity: 'Heaven',
      element: 'Metal',
      multiplier: 2.1,
      heartDemonCost: 0,
      parentIds: ['a', 'b'],
      creatorName: 'Xiao Chen',
    });
    s.natalArtifact = { id: 'celestial_mirror', bondTier: 3 };

    const trialId = s.orgRoster.trialApplicants[0].id;
    s = recruitDirectDisciple(s, 'trials', trialId);
    expect(s.disciples).toHaveLength(1);
    expect(s.disciples[0].isHeadDisciple).toBe(true);

    // Court tavern prodigy up to Affinity >= 50 and recruit
    s = courtTavernProdigy(s); // 35 -> 50
    expect(s.travel.tavernProdigy!.affinity).toBe(50);
    s = recruitDirectDisciple(s, 'tavern');
    expect(s.disciples).toHaveLength(2);

    // Passive 15% Qi gain on meditate
    const qiBefore = s.disciples[0].qiProgress;
    s = performAction(s, 'meditate');
    expect(s.disciples[0].qiProgress).toBeGreaterThan(qiBefore);

    // Pass Custom Signature Art and Natal Artifact
    const headId = s.disciples[0].npcId;
    const headName = s.disciples[0].name;
    s = passDaoToDisciple(s, headId, 'art', 'sig_test_1');
    s = passDaoToDisciple(s, headId, 'artifact');
    expect(s.disciples[0].inheritedArts).toContain('Nine-Cloud Sovereign Slash');
    expect(s.disciples[0].inheritedArtifactId).toBe('celestial_mirror');

    // Head Disciple Succession
    const genBefore = s.legacy.generation;
    s.upperRealm.unlocked = true;
    s = continueAsHeadDisciple(s, headId, 2000);
    expect(s.upperRealm.unlocked).toBe(false);
    expect(s.legacy.ascendedAncestors?.[0].name).toBe('Xiao Chen');
    expect(s.cultivator.name).toBe(headName);
    expect(s.legacy.generation).toBe(genBefore + 1);
  });

  it('triggers Betrayed Apprentice Nemesis Arc and applies -15% counter until a new Signature Art is forged', () => {
    let s = makeBaseState();
    s.cultivator.qiPath.tierIndex = 1;
    s.customArts.push({
      id: 'sig_1',
      name: 'Azure Gale',
      slot: 'qi_strike',
      rarity: 'Earth',
      element: 'Wood',
      multiplier: 1.8,
      heartDemonCost: 0,
      parentIds: ['a', 'b'],
      creatorName: 'Xiao Chen',
    });
    s = recruitDirectDisciple(s, 'trials', s.orgRoster.trialApplicants[0].id);
    const id = s.disciples[0].npcId;
    s = passDaoToDisciple(s, id, 'art', 'sig_1');

    // Force betrayal condition: Loyalty < 30 && Ambition >= 70
    s.disciples[0].loyalty = 20;
    s.disciples[0].ambition = 75;
    tickDisciplesSeason(s, false);
    expect(s.disciples[0].isNemesis).toBe(true);
    expect(s.disciples[0].nemesisReturnYear).toBeGreaterThanOrEqual(s.calendar.year + 5);
    expect(s.disciples[0].nemesisReturnYear).toBeLessThanOrEqual(s.calendar.year + 15);
    expect(s.gazette.length).toBeGreaterThan(0);

    // Jump to return year
    s.calendar.year = s.disciples[0].nemesisReturnYear!;
    tickDisciplesSeason(s, false);
    expect(s.disciples[0].nemesisReturned).toBe(true);

    // Make nemesis slightly stronger than 0.85x player but weaker than 1.0x player
    s.disciples[0].combatPower = 900;
    s.cultivator.qiPath.tierIndex = 2; // higher CP
    // Fuse a new signature art so player is no longer countered
    s.customArts.push({
      id: 'sig_2',
      name: 'Heavenly Lotus',
      slot: 'ultimate',
      rarity: 'Heaven',
      element: 'Metal',
      multiplier: 2.3,
      heartDemonCost: 0,
      parentIds: ['x', 'y'],
      creatorName: 'Xiao Chen',
    });
    const afterDuel = duelNemesis(s, id);
    expect(afterDuel.disciples[0].nemesisDefeated).toBe(true);
  });
});

describe('System 9: Imperial Court & Secular Politics', () => {
  it('supports Royal Alchemist tax immunity, Grand Protector subsidy/war aux, Dynastic Advisor outlaw decree, Outlaw raids, and Overthrow', () => {
    let s = makeBaseState();
    s.cultivator.spiritStones = 4000;
    s.cultivator.age = 20;
    s.cultivator.qiPath.tierIndex = 2;
    s = foundOrganization(s, 'Lotus Peak Sect', 'sect');
    s = buyBusiness(s, 'tea_house');

    const baseIncome = calcSeasonalIncome(s);
    s.imperialCourt.standing = 40;
    s = payImperialTribute(s); // +12 standing, quota met
    expect(s.imperialCourt.yearlyQuotaMet).toBe(true);
    s = claimImperialTitle(s, 'royal_alchemist');
    expect(s.imperialCourt.activeTitle).toBe('royal_alchemist');
    expect(calcSeasonalIncome(s)).toBeGreaterThanOrEqual(baseIncome);

    // Grand Protector General
    s.calendar.actionsRemaining = 2;
    s = suppressImperialThreat(s);
    s = suppressImperialThreat(s);
    expect(s.imperialCourt.threatsSuppressed).toBe(2);
    s = claimImperialTitle(s, 'grand_protector');
    expect(s.imperialCourt.activeTitle).toBe('grand_protector');
    const vaultBefore = s.stronghold.vaultStones;
    tickImperialCourtSeason(s, false);
    expect(s.stronghold.vaultStones).toBe(vaultBefore + 3000);

    // Imperial Guard War Auxiliaries (+25%) in Phase 1
    s.calendar.actionsRemaining = 2;
    s = declareSectWar(s, s.rivals[0].orgId, () => 0.1);
    s = resolveWarPhase1(s, 'flying_sword');
    expect(s.activeWar!.summaryLog.some((l) => l.includes('Imperial Guard Auxiliaries'))).toBe(true);

    // Dynastic Advisor outlaw decree
    s.imperialCourt.standing = 90;
    s = claimImperialTitle(s, 'dynastic_advisor');
    const targetOrg = s.worldOrgs.find((o) => o.active)!;
    const powerBefore = targetOrg.power;
    s = declareImperialOutlaw(s, targetOrg.id);
    expect(s.worldOrgs.find((o) => o.id === targetOrg.id)!.power).toBeLessThan(powerBefore);

    // Outlaw Overlord path & Dragon-Guard Raid with bodyguard disciples
    s.imperialCourt.standing = -50;
    s.cultivator.karma = -40;
    s = claimImperialTitle(s, 'outlaw_overlord');
    expect(s.imperialCourt.activeTitle).toBe('outlaw_overlord');
    s.imperialCourt.pendingRaid = { tier: 2, enemyCP: 1000, note: 'Test raid' };
    s = recruitDirectDisciple(s, 'road', 'Su Lin');
    s = resolveDragonGuardRaid(s, 'fight');
    expect(s.imperialCourt.pendingRaid).toBeNull();

    // Endgame Overthrow Imperial Court (R10 + 3+ controlled regions)
    s.rivals[0].vassalized = true;
    s.rivals[1].vassalized = true;
    const vaultBeforeOverthrow = s.stronghold.vaultStones;
    s = overthrowImperialCourt(s);
    expect(s.imperialCourt.courtOverthrown).toBe(true);
    expect(s.stronghold.vaultStones).toBe(vaultBeforeOverthrow + 5000);
  });
});

describe('System 9: 5-Region Road Travel & Encounters', () => {
  it('computes adjacent/cross-continent costs, mount halving, flying sword instant travel, and resolves road encounters', () => {
    let s = makeBaseState();
    s.cultivator.spiritStones = 3500;
    s.cultivator.qiPath.tierIndex = 2;

    expect(getRegionTravelActionCost('central', 'north', s.travel, 2)).toBe(1);
    expect(getRegionTravelActionCost('east', 'west', s.travel, 2)).toBe(2);

    // Travel with deterministic 40% trigger hit (rng = 0.1 -> hidden_cave)
    s = travelToRegion(s, 'north', false, () => 0.1);
    expect(s.travel.currentRegion).toBe('north');
    expect(s.travel.activeEncounter?.kind).toBe('hidden_cave');
    s = resolveRoadEncounter(s, 'primary');
    expect(s.travel.activeEncounter).toBeNull();

    // Mount halves cross-continent cost (2 -> 1)
    s = upgradeTravelGear(s, 'mount');
    expect(s.travel.mountTier).toBe('Mortal');
    expect(getRegionTravelActionCost('east', 'west', s.travel, 2)).toBe(1);

    // Flying Sword enables instant travel (0 Actions)
    s = upgradeTravelGear(s, 'flying_sword');
    expect(s.travel.hasFlyingSword).toBe(true);
    expect(getRegionTravelActionCost('north', 'south', s.travel, 2)).toBe(0);

    // Advancing a season refreshes tavern prodigy and preserves valid System 9 state
    s = advanceSeason(s, 5000);
    expect(s.travel.tavernProdigy).not.toBeNull();
  });
});
