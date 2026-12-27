import { getCatalogEntry } from './catalog';
import {
  BASE_QI_TICK,
  FACTIONS_CONFIG,
  REALMS_CONFIG,
  ROOTS_CONFIG,
  getArtifactDef,
  getBusinessDef,
  getFateTrait,
  getManualDef,
  getRealm,
  getRootTier,
} from './data';
import type {
  AgeStage,
  AlignmentBand,
  CultivatorState,
  ElementId,
  GameState,
  PathProgress,
} from './types';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getAlignmentBand(karma: number): AlignmentBand {
  if (karma >= 35) return 'righteous';
  if (karma <= -35) return 'demonic';
  return 'neutral';
}

export function getAlignmentLabel(karma: number): string {
  const band = getAlignmentBand(karma);
  if (band === 'righteous') return 'Righteous';
  if (band === 'demonic') return 'Demonic';
  return 'Neutral';
}

export function getAgeStage(age: number): AgeStage {
  if (age <= 15) return 'child';
  if (age <= 35) return 'youth';
  return 'grandmaster';
}

export function getLifeMilestoneLabel(age: number): string {
  if (age <= 12) return 'Awakening';
  if (age <= 15) return 'Apprentice';
  return 'Adulthood';
}

export function resolvePortraitPath(cultivator: Pick<CultivatorState, 'gender' | 'age' | 'facialMark'>): string {
  const stage = getAgeStage(cultivator.age);
  if (stage === 'child') {
    return `assets/portraits/${cultivator.gender}_child.jpg`;
  }
  if (stage === 'grandmaster') {
    return `assets/portraits/${cultivator.gender}_grandmaster.jpg`;
  }
  // Dao-mark painted portraits fall back to the unmarked portrait until generated
  const markFile = cultivator.facialMark === 'scar' ? 'scar' : 'unmarked';
  return `assets/portraits/${cultivator.gender}_youth_${markFile}.jpg`;
}

export function calcSubRealmStepCost(tierIndex: number): number {
  return Math.round(getRealm(tierIndex).qiReq / REALMS_CONFIG.subRealmCount);
}

export function calcPathCombatPower(path: PathProgress): number {
  const realm = getRealm(path.tierIndex);
  return realm.baseCP * (1 + REALMS_CONFIG.subRealmCpStep * (path.subRealm - 1));
}

// Higher realms absorb denser spiritual Qi. The early-game calibration is unchanged.
const MORTAL_REALM_QI_FLOW = [1, 1, 2, 5, 12, 32, 80] as const;

export function calcQiPerTick(state: GameState): number {
  const root = getRootTier(state.cultivator.rootTier);
  const trait = getFateTrait(state.cultivator.fateTraitId);
  const chamberLevel = state.stronghold.halls.meditation_pavilion;
  const heartMethod = state.cultivator.equippedHeartMethodId
    ? getManualDef(state.cultivator.equippedHeartMethodId)
    : undefined;
  const veinBonus =
    trait.qiVeinBonus +
    (heartMethod?.qiRateBonus ?? 0) +
    (state.tournamentRenownBonus ?? 0) +
    (getArtifactDef(state.natalArtifact?.id)?.qiRateBonusPerTier ?? 0) * (state.cultivator.qiPath.tierIndex + 1);
  const pillBonus = state.cultivator.pillToxicity >= 80 ? -0.15 : 0;
  const dualCultMult = state.relationships?.marriageType === 'love' && state.relationships.spouseId ? 1.4 : 1.0;
  const realmFlow = MORTAL_REALM_QI_FLOW[state.cultivator.qiPath.tierIndex] ?? 1;
  return Number((BASE_QI_TICK * realmFlow * root.qiMultiplier * (1 + 0.25 * chamberLevel + veinBonus + pillBonus) * dualCultMult).toFixed(2));
}

export function comparePaths(a: PathProgress, b: PathProgress): number {
  if (a.tierIndex !== b.tierIndex) return a.tierIndex - b.tierIndex;
  return a.subRealm - b.subRealm;
}

export interface BreakthroughBreakdown {
  baseOdds: number;
  bodyBonus: number;
  pillBonus: number;
  rootBonus: number;
  heartDemonPenalty: number;
  finalOdds: number;
  isFinalMastery: boolean;
}

export function calcBreakthroughBreakdown(
  state: GameState,
  extraPillBonus = 0,
): BreakthroughBreakdown {
  const { qiPath, bodyPath, rootTier, heartDemons, pendingBreakthroughBonus } = state.cultivator;
  const realm = getRealm(qiPath.tierIndex);

  if (qiPath.tierIndex >= REALMS_CONFIG.realms.length - 1) {
    return {
      baseOdds: 100,
      bodyBonus: 0,
      pillBonus: 0,
      rootBonus: 0,
      heartDemonPenalty: 0,
      finalOdds: 100,
      isFinalMastery: true,
    };
  }

  const cmp = comparePaths(bodyPath, qiPath);
  const bodyBonus = cmp > 0 ? 15 : cmp === 0 ? 8 : 0;
  const pillBonus = pendingBreakthroughBonus + extraPillBonus;

  let rootBonus = 0;
  if (rootTier === 'heavenly') {
    rootBonus = qiPath.tierIndex <= 1 ? 15 : -10;
  }

  const heartDemonPenalty = 0.5 * heartDemons;
  const finalOdds = clamp(
    realm.baseOdds + bodyBonus + pillBonus + rootBonus - heartDemonPenalty,
    5,
    98,
  );

  return {
    baseOdds: realm.baseOdds,
    bodyBonus,
    pillBonus,
    rootBonus,
    heartDemonPenalty,
    finalOdds: Number(finalOdds.toFixed(1)),
    isFinalMastery: false,
  };
}

export function calcElementMultiplier(attacker: ElementId, defender: ElementId): number {
  const entry = ROOTS_CONFIG.counterWheel[attacker];
  if (!entry) return 1.0;
  if (entry.counters === defender) return 1.25;
  if (entry.resistedBy === defender) return 0.85;
  return 1.0;
}

export function calcTechniqueMultiplier(
  cultivator: CultivatorState,
  customArts: Array<{ id: string; multiplier: number }> = [],
): number {
  const slotIds = Object.values(cultivator.equippedSlots).filter((id): id is string => Boolean(id));
  if (slotIds.length === 0) return 1.0;
  const mults = slotIds.map((id) => {
    const std = getManualDef(id)?.multiplier;
    if (std !== undefined) return std;
    return customArts.find((a) => a.id === id)?.multiplier ?? 1.0;
  });
  const avg = mults.reduce((sum, m) => sum + m, 0) / mults.length;
  return Number(avg.toFixed(2));
}

export function calcCombatRating(state: GameState): number {
  const { cultivator, stronghold } = state;
  const trait = getFateTrait(cultivator.fateTraitId);
  const cpQi = calcPathCombatPower(cultivator.qiPath);
  const cpBody = calcPathCombatPower(cultivator.bodyPath);
  const techMult = calcTechniqueMultiplier(cultivator, state.customArts ?? []);
  const elementMult = 1.0;
  const variantBonus = cultivator.rootTier === 'variant' ? 0.15 : 0;
  const forgeBonus = stronghold.halls.forging_pavilion * 0.04;
  const businessForgeBonus = (state.businesses ?? []).some(
    (b) => b.businessId === 'spirit_forge' && (b.hasManager || b.administeredThisSeason),
  )
    ? 0.08
    : 0;
  const artifactBonus =
    (getArtifactDef(state.natalArtifact?.id)?.combatBonusPerTier ?? 0) * (cultivator.qiPath.tierIndex + 1);
  const gearCP = Object.values(cultivator.equippedGear ?? {}).reduce((sum, id) => {
    if (!id) return sum;
    return sum + (getCatalogEntry(id)?.stats.cp ?? 0);
  }, 0);
  const daoBonus = (trait.daoCombatBonus ?? 0) + variantBonus + forgeBonus + businessForgeBonus + artifactBonus;
  return Math.round((cpQi + 0.6 * cpBody) * techMult * elementMult * (1 + daoBonus) + gearCP);
}

export function calcHallUpgradeCost(currentLevel: number): number {
  return Math.round(500 * Math.pow(2.5, currentLevel));
}

export function calcSeasonalIncome(state: GameState): number {
  const trait = getFateTrait(state.cultivator.fateTraitId);
  let income = 25 + (trait.incomeBonus ?? 0);
  if (state.stronghold.orgId) {
    const rankInfo = FACTIONS_CONFIG.rankRequirements.find((r) => r.rank === Math.min(state.stronghold.rank, 10));
    income += rankInfo?.salary ?? 0;
    income += state.stronghold.halls.alchemy_hall * 20;
    income += state.stronghold.halls.treasury_vault * 35;
  }
  const taxImmune =
    state.imperialCourt?.activeTitle === 'royal_alchemist' ||
    state.imperialCourt?.activeTitle === 'outlaw_overlord' ||
    state.imperialCourt?.courtOverthrown === true;
  for (const owned of state.businesses ?? []) {
    const def = getBusinessDef(owned.businessId);
    if (!def) continue;
    const operating = owned.hasManager || owned.administeredThisSeason;
    const costs = (taxImmune ? 0 : def.upkeep) + (owned.hasManager ? def.managerWage : 0);
    income += (operating ? def.baseProfit * owned.level : 0) - costs;
  }
  if (state.imperialCourt?.activeTitle === 'outlaw_overlord') {
    income += 300;
  }
  for (const rv of state.rivals ?? []) {
    if (rv.tradePact) income += 25;
    if (rv.vassalized) income += Math.round((40 + rv.spiritVeins * 25) * 0.25);
  }
  return income;
}

export function formatRealmLabel(path: PathProgress, kind: 'qi' | 'body'): string {
  const realm = getRealm(path.tierIndex);
  const name = kind === 'qi' ? realm.qiName : realm.bodyName;
  return `${name} ${path.subRealm}`;
}

export function formatNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toLocaleString('en-US');
}
