import {
  ACTION_TRAINING_SECONDS,
  DILEMMAS,
  FACTIONS_CONFIG,
  MAX_SEASON_PASSIVE_SECONDS,
  REALMS_CONFIG,
  SEASONS,
  getDilemmaDef,
  getFateTrait,
  getItemDef,
  getManualDef,
  getRankTitle,
  getRealm,
  getRootTier,
} from './data';
import {
  calcBreakthroughBreakdown,
  calcHallUpgradeCost,
  calcQiPerTick,
  calcSeasonalIncome,
  calcSubRealmStepCost,
  clamp,
  formatRealmLabel,
} from './formulas';
import type {
  CharacterCreationConfig,
  GameState,
  HallId,
  HistoryEntry,
  OrgArchetypeId,
  PathProgress,
  ShopId,
  TechniqueSlot,
} from './types';
import { MANUALS_CONFIG } from './data';

function makeHistoryEntry(
  state: Pick<GameState, 'calendar' | 'cultivator' | 'stronghold'>,
  category: HistoryEntry['category'],
  summary: string,
): HistoryEntry {
  return {
    id: `${state.calendar.year}-${state.calendar.seasonIndex}-${Math.random().toString(36).slice(2, 8)}`,
    year: state.calendar.year,
    season: SEASONS[state.calendar.seasonIndex],
    age: state.cultivator.age,
    category,
    summary,
    faction: state.stronghold.orgName ?? undefined,
  };
}

function appendHistory(state: GameState, category: HistoryEntry['category'], summary: string): void {
  state.historyBook = [makeHistoryEntry(state, category, summary), ...state.historyBook].slice(0, 200);
}

function pickNextDilemma(state: GameState): string {
  const stage =
    state.cultivator.age <= 12 ? 'child' : state.cultivator.age <= 15 ? 'apprentice' : 'adult';
  const stagePool = DILEMMAS.filter((d) => d.stage === stage);
  const pool = stagePool.length > 0 ? stagePool : DILEMMAS;
  const unseen = pool.filter((d) => !state.calendar.seenDilemmaIds.includes(d.id));
  const candidatePool = unseen.length > 0 ? unseen : pool;
  const chosen = candidatePool[(state.calendar.year * 3 + state.calendar.seasonIndex) % candidatePool.length];
  if (!state.calendar.seenDilemmaIds.includes(chosen.id)) {
    state.calendar.seenDilemmaIds.push(chosen.id);
  }
  return chosen.id;
}

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

function createEmptyHalls(): Record<HallId, number> {
  return {
    meditation_pavilion: 0,
    scripture_library: 0,
    alchemy_hall: 0,
    forging_pavilion: 0,
    mountain_array: 0,
    treasury_vault: 0,
  };
}

export function createInitialGameState(
  config: CharacterCreationConfig,
  nowMs = Date.now(),
): GameState {
  const trait = getFateTrait(config.fateTraitId);
  const startManual = getManualDef(trait.manualId);
  const ownedManuals = startManual
    ? [{ id: startManual.id, mastery: 'Beginner' as const, progress: 0 }]
    : [];
  const equippedSlots: Record<TechniqueSlot, string | null> = {
    qi_strike: null,
    footwork: null,
    body_art: null,
    ultimate: null,
  };
  let equippedHeartMethodId: string | null = null;
  if (startManual) {
    if (startManual.category === 'heart_method') {
      equippedHeartMethodId = startManual.id;
    } else if (startManual.slot) {
      equippedSlots[startManual.slot] = startManual.id;
    }
  }

  const inventory: Record<string, number> = {
    spirit_herb_10yr: 2,
  };
  if (trait.startingItemId) {
    inventory[trait.startingItemId] = (inventory[trait.startingItemId] ?? 0) + 1;
  }

  const state: GameState = {
    version: 1,
    cultivator: {
      id: `cult_${nowMs.toString(36)}`,
      name: config.name.trim() || 'Xiao Chen',
      gender: config.gender,
      hairStyle: config.hairStyle,
      facialMark: config.facialMark,
      robePalette: config.robePalette,
      age: 10,
      lifespan: REALMS_CONFIG.baseLifespan,
      isEternal: false,
      rootTier: config.rootTier,
      rootElements: config.rootElements,
      rootVariant: config.rootVariant,
      fateTraitId: trait.id,
      karma: clamp(trait.startingKarma, -100, 100),
      heartDemons: clamp(trait.startingHeartDemons, 0, 100),
      pillToxicity: 0,
      spiritStones: trait.startingSpiritStones,
      contribution: 0,
      qiPath: { tierIndex: 0, subRealm: 1, storedQi: 0, mastered: false },
      bodyPath: { tierIndex: 0, subRealm: 1, storedQi: 0, mastered: false },
      qiReserve: 120,
      pendingBreakthroughBonus: 0,
      ownedManuals,
      equippedHeartMethodId,
      equippedSlots,
      inventory,
      alive: true,
      deathCause: null,
    },
    stronghold: {
      orgId: null,
      orgName: null,
      archetype: null,
      isFounder: false,
      rank: 0,
      halls: createEmptyHalls(),
      stewardName: 'Elder Lin',
      seclusionSpendingLimit: 200,
    },
    calendar: {
      year: 1,
      seasonIndex: 0,
      actionsRemaining: 2,
      maxActions: 2,
      seasonQiRate: 2.0,
      seasonCreditedSeconds: 0,
      lastCreditedAt: nowMs,
      activeDilemmaId: DILEMMAS[0].id,
      dilemmaResolvedChoice: null,
      seenDilemmaIds: [DILEMMAS[0].id],
    },
    historyBook: [],
    lastEventMessage: null,
  };

  state.calendar.seasonQiRate = calcQiPerTick(state);
  const root = getRootTier(state.cultivator.rootTier);
  appendHistory(
    state,
    'life',
    `${state.cultivator.name} awakened a ${root.name} under the omen of ${trait.name} in Qinghe Prefecture.`,
  );
  return state;
}

export interface CreditPassiveResult {
  state: GameState;
  creditedSeconds: number;
  creditedQi: number;
}

export function creditPassiveQi(input: GameState, nowMs = Date.now()): CreditPassiveResult {
  if (!input.cultivator.alive) {
    return { state: input, creditedSeconds: 0, creditedQi: 0 };
  }

  const rawElapsedSec = (nowMs - input.calendar.lastCreditedAt) / 1000;
  if (rawElapsedSec <= 0) {
    return { state: input, creditedSeconds: 0, creditedQi: 0 };
  }

  const remainingAllowance = Math.max(0, MAX_SEASON_PASSIVE_SECONDS - input.calendar.seasonCreditedSeconds);
  const creditedSeconds = Math.min(rawElapsedSec, remainingAllowance);
  if (creditedSeconds <= 0) {
    const next = cloneState(input);
    next.calendar.lastCreditedAt = Math.max(next.calendar.lastCreditedAt, nowMs);
    return { state: next, creditedSeconds: 0, creditedQi: 0 };
  }

  const next = cloneState(input);
  const creditedQi = creditedSeconds * next.calendar.seasonQiRate;
  next.cultivator.qiReserve += creditedQi;
  next.calendar.seasonCreditedSeconds += creditedSeconds;
  next.calendar.lastCreditedAt = nowMs;
  return { state: next, creditedSeconds, creditedQi };
}

function advancePathWithQi(path: PathProgress, amount: number, kind: 'qi' | 'body'): {
  spent: number;
  crossedBodyTier: boolean;
  reachedMastery: boolean;
  subRealmsGained: number;
} {
  let remaining = Math.max(0, amount);
  let spent = 0;
  let crossedBodyTier = false;
  let reachedMastery = false;
  let subRealmsGained = 0;

  while (remaining > 0 && !path.mastered) {
    const stepCost = calcSubRealmStepCost(path.tierIndex);
    const needed = Math.max(0, stepCost - path.storedQi);
    if (needed <= 0) {
      if (path.subRealm < 10) {
        path.subRealm += 1;
        path.storedQi = 0;
        subRealmsGained += 1;
        continue;
      }
      if (path.tierIndex >= REALMS_CONFIG.realms.length - 1) {
        path.mastered = true;
        reachedMastery = true;
        break;
      }
      if (kind === 'body') {
        path.tierIndex += 1;
        path.subRealm = 1;
        path.storedQi = 0;
        crossedBodyTier = true;
        continue;
      }
      // Qi path waits at sub-realm 10 with filled 10th share for a major crossing roll
      break;
    }

    const use = Math.min(remaining, needed);
    path.storedQi += use;
    remaining -= use;
    spent += use;

    if (path.storedQi + 1e-6 >= stepCost) {
      path.storedQi = stepCost;
      if (path.subRealm < 10) {
        path.subRealm += 1;
        path.storedQi = 0;
        subRealmsGained += 1;
      } else if (path.tierIndex >= REALMS_CONFIG.realms.length - 1) {
        path.mastered = true;
        reachedMastery = true;
        break;
      } else if (kind === 'body') {
        path.tierIndex += 1;
        path.subRealm = 1;
        path.storedQi = 0;
        crossedBodyTier = true;
      } else {
        break;
      }
    }
  }

  return { spent, crossedBodyTier, reachedMastery, subRealmsGained };
}

export function allocateQi(input: GameState, kind: 'qi' | 'body', requestedAmount?: number): GameState {
  if (!input.cultivator.alive) return input;
  const next = cloneState(input);
  const path = kind === 'qi' ? next.cultivator.qiPath : next.cultivator.bodyPath;
  const amount =
    requestedAmount === undefined ? next.cultivator.qiReserve : Math.min(requestedAmount, next.cultivator.qiReserve);
  if (amount <= 0) return input;

  const result = advancePathWithQi(path, amount, kind);
  if (result.spent <= 0) {
    next.lastEventMessage =
      kind === 'qi' && path.subRealm === 10 && !path.mastered
        ? 'The tenth share is full. Attempt the major breakthrough when ready.'
        : 'This path has reached final mastery.';
    return next;
  }

  next.cultivator.qiReserve = Math.max(0, next.cultivator.qiReserve - result.spent);
  if (result.reachedMastery) {
    if (kind === 'qi') next.cultivator.isEternal = true;
    appendHistory(next, 'breakthrough', `Reached final mastery: ${formatRealmLabel(path, kind)}.`);
    next.lastEventMessage = `Mastery achieved: ${formatRealmLabel(path, kind)}!`;
  } else if (result.crossedBodyTier) {
    appendHistory(next, 'breakthrough', `Tempered physique safely into ${formatRealmLabel(path, 'body')}.`);
    next.lastEventMessage = `Body tempered into ${formatRealmLabel(path, 'body')}!`;
  } else if (result.subRealmsGained > 0) {
    next.lastEventMessage = `Advanced ${result.subRealmsGained} step(s) to ${formatRealmLabel(path, kind)}.`;
  } else {
    next.lastEventMessage = `Channeled ${Math.round(result.spent)} Qi into ${kind === 'qi' ? 'Qi Cultivation' : 'Body Tempering'}.`;
  }
  return next;
}

export function attemptMajorBreakthrough(
  input: GameState,
  rng: () => number = Math.random,
): { state: GameState; succeeded: boolean; odds: number; roll: number } {
  const stepCost = calcSubRealmStepCost(input.cultivator.qiPath.tierIndex);
  if (
    !input.cultivator.alive ||
    input.calendar.actionsRemaining <= 0 ||
    input.cultivator.qiPath.mastered ||
    input.cultivator.qiPath.subRealm < 10 ||
    input.cultivator.qiPath.storedQi + 1e-6 < stepCost
  ) {
    return { state: input, succeeded: false, odds: 0, roll: 100 };
  }

  const next = cloneState(input);
  const breakdown = calcBreakthroughBreakdown(next);
  next.calendar.actionsRemaining -= 1;
  next.cultivator.pendingBreakthroughBonus = 0;

  if (breakdown.isFinalMastery) {
    next.cultivator.qiPath.mastered = true;
    next.cultivator.isEternal = true;
    appendHistory(next, 'breakthrough', `Ascended to eternal mastery in ${formatRealmLabel(next.cultivator.qiPath, 'qi')}.`);
    next.lastEventMessage = 'Eternal mastery attained!';
    return { state: next, succeeded: true, odds: 100, roll: 0 };
  }

  const roll = rng() * 100;
  if (roll < breakdown.finalOdds) {
    const nextTier = next.cultivator.qiPath.tierIndex + 1;
    const realmDef = getRealm(nextTier);
    next.cultivator.qiPath.tierIndex = nextTier;
    next.cultivator.qiPath.subRealm = 1;
    next.cultivator.qiPath.storedQi = 0;
    if (realmDef.isEternal) {
      next.cultivator.isEternal = true;
    } else {
      next.cultivator.lifespan += realmDef.lifespanBonus;
    }
    const bonusText = realmDef.isEternal ? 'Eternal lifespan unlocked.' : `+${realmDef.lifespanBonus} years lifespan.`;
    appendHistory(
      next,
      'breakthrough',
      `Pierced the tribulation and entered ${formatRealmLabel(next.cultivator.qiPath, 'qi')}. ${bonusText}`,
    );
    next.lastEventMessage = `Breakthrough succeeded! Entered ${formatRealmLabel(next.cultivator.qiPath, 'qi')} (${bonusText})`;
    return { state: next, succeeded: true, odds: breakdown.finalOdds, roll };
  }

  // Failure: lose 25% of filled tenth share, 5-15 years lifespan, +10 Heart Demons, keep sub-realm 10
  const qiLoss = stepCost * 0.25;
  next.cultivator.qiPath.storedQi = Math.max(0, stepCost - qiLoss);
  const lifespanLoss = 5 + Math.floor(rng() * 11);
  if (!next.cultivator.isEternal) {
    next.cultivator.lifespan = Math.max(next.cultivator.age, next.cultivator.lifespan - lifespanLoss);
  }
  next.cultivator.heartDemons = clamp(next.cultivator.heartDemons + 10, 0, 100);
  appendHistory(
    next,
    'breakthrough',
    `Failed the crossing from ${formatRealmLabel(next.cultivator.qiPath, 'qi')} (${breakdown.finalOdds}% odds). Lost ${Math.round(qiLoss)} stored Qi, ${lifespanLoss} years, and gained +10 Heart Demons.`,
  );
  next.lastEventMessage = `Breakthrough failed (${breakdown.finalOdds}% odds). Kept level 10 with ${Math.round(next.cultivator.qiPath.storedQi)} stored Qi, -${lifespanLoss} yrs lifespan, +10 Heart Demons.`;
  return { state: next, succeeded: false, odds: breakdown.finalOdds, roll };
}

export type SeasonalActionKind = 'meditate' | 'body_drill' | 'calm_mind' | 'study_manual' | 'sect_duty';

export function performAction(input: GameState, action: SeasonalActionKind): GameState {
  if (!input.cultivator.alive || input.calendar.actionsRemaining <= 0) return input;
  const next = cloneState(input);
  next.calendar.actionsRemaining -= 1;

  if (action === 'meditate') {
    const gain = next.calendar.seasonQiRate * ACTION_TRAINING_SECONDS;
    next.cultivator.qiReserve += gain;
    next.lastEventMessage = `Meditated deeply for +${Math.round(gain)} Qi reserve.`;
  } else if (action === 'body_drill') {
    const gain = next.calendar.seasonQiRate * ACTION_TRAINING_SECONDS;
    const res = advancePathWithQi(next.cultivator.bodyPath, gain, 'body');
    if (res.crossedBodyTier) {
      appendHistory(next, 'breakthrough', `Body drills broke through into ${formatRealmLabel(next.cultivator.bodyPath, 'body')}.`);
      next.lastEventMessage = `Body drills forged ${formatRealmLabel(next.cultivator.bodyPath, 'body')}!`;
    } else {
      next.lastEventMessage = `Drilled flesh and bone for ${Math.round(gain)} Body Qi.`;
    }
  } else if (action === 'calm_mind') {
    const arrayBonus = next.stronghold.halls.mountain_array >= 2 ? 4 : 0;
    const relief = 12 + arrayBonus;
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons - relief, 0, 100);
    next.cultivator.pillToxicity = clamp(next.cultivator.pillToxicity - 8, 0, 100);
    next.lastEventMessage = `Calmed inner turmoil: -${relief} Heart Demons, -8 Pill Toxicity.`;
  } else if (action === 'study_manual') {
    const rootBonus = next.cultivator.rootTier === 'mortal' ? 1.2 : 1.0;
    const libBonus = 1 + next.stronghold.halls.scripture_library * 0.1;
    const traitBonus = 1 + (getFateTrait(next.cultivator.fateTraitId).comprehensionBonus ?? 0);
    const target = next.cultivator.ownedManuals.find((m) => m.mastery !== 'Perfected');
    if (!target) {
      next.cultivator.qiReserve += next.calendar.seasonQiRate * 180;
      next.lastEventMessage = 'All owned scriptures are perfected. Converted study into Qi insight.';
      return next;
    }
    const delta = Math.round(35 * rootBonus * libBonus * traitBonus);
    target.progress += delta;
    const def = getManualDef(target.id);
    if (target.progress >= 100) {
      target.progress = 0;
      target.mastery = target.mastery === 'Beginner' ? 'Proficient' : 'Perfected';
      appendHistory(next, 'life', `Advanced ${def?.name ?? target.id} to ${target.mastery}.`);
      next.lastEventMessage = `${def?.name ?? 'Manual'} reached ${target.mastery}!`;
    } else {
      next.lastEventMessage = `Studied ${def?.name ?? 'manual'} (+${delta}% mastery progress).`;
    }
  } else if (action === 'sect_duty') {
    if (next.stronghold.orgId) {
      const contrib = 30 + next.stronghold.rank * 8;
      const stones = 40 + next.stronghold.rank * 12;
      next.cultivator.contribution += contrib;
      next.cultivator.spiritStones += stones;
      next.lastEventMessage = `Completed faction duties: +${contrib} Contribution, +${stones} Spirit Stones.`;
    } else {
      const stones = 65;
      next.cultivator.spiritStones += stones;
      next.lastEventMessage = `Took odd martial errands in Qinghe: +${stones} Spirit Stones.`;
    }
  }

  return next;
}

export function resolveDilemma(input: GameState, choiceIndex: number): GameState {
  if (!input.cultivator.alive || input.calendar.dilemmaResolvedChoice !== null) return input;
  const dilemma = getDilemmaDef(input.calendar.activeDilemmaId);
  const choice = dilemma.choices[choiceIndex];
  if (!choice) return input;
  if (
    choice.requiresMinSpiritStones &&
    input.cultivator.spiritStones < choice.requiresMinSpiritStones
  ) {
    return input;
  }

  const next = cloneState(input);
  const eff = choice.effects;
  if (eff.spiritStones) {
    next.cultivator.spiritStones = Math.max(0, next.cultivator.spiritStones + eff.spiritStones);
  }
  if (eff.karma) {
    next.cultivator.karma = clamp(next.cultivator.karma + eff.karma, -100, 100);
  }
  if (eff.qiReserve) {
    next.cultivator.qiReserve += eff.qiReserve;
  }
  if (eff.heartDemons) {
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons + eff.heartDemons, 0, 100);
  }
  if (eff.contribution) {
    next.cultivator.contribution = Math.max(0, next.cultivator.contribution + eff.contribution);
  }
  if (eff.itemId) {
    next.cultivator.inventory[eff.itemId] = (next.cultivator.inventory[eff.itemId] ?? 0) + 1;
  }
  if (eff.manualId && !next.cultivator.ownedManuals.some((m) => m.id === eff.manualId)) {
    next.cultivator.ownedManuals.push({ id: eff.manualId, mastery: 'Beginner', progress: 0 });
  }

  next.calendar.dilemmaResolvedChoice = choiceIndex;
  appendHistory(next, 'dilemma', `[${dilemma.title}] ${choice.historyNote}`);
  next.lastEventMessage = `${dilemma.title}: ${choice.label}`;
  return next;
}

export function advanceSeason(input: GameState, nowMs = Date.now()): GameState {
  if (!input.cultivator.alive) return input;
  let next = cloneState(input);

  // Settle unresolved dilemma using stated default
  if (next.calendar.dilemmaResolvedChoice === null) {
    const dilemma = getDilemmaDef(next.calendar.activeDilemmaId);
    next = resolveDilemma(next, dilemma.defaultChoiceIndex);
  }

  // Seasonal settlement: income, natural decay, toxicity ease
  const income = calcSeasonalIncome(next);
  next.cultivator.spiritStones += income;

  const trait = getFateTrait(next.cultivator.fateTraitId);
  const arrayDecay = Math.floor(next.stronghold.halls.mountain_array / 2);
  const hdDecay = (trait.heartDemonDecay ?? 0) + arrayDecay;
  if (hdDecay > 0) {
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons - hdDecay, 0, 100);
  }
  if (next.cultivator.pillToxicity > 0) {
    next.cultivator.pillToxicity = clamp(next.cultivator.pillToxicity - 3, 0, 100);
  }

  // Advance calendar
  const closingWinter = next.calendar.seasonIndex === 3;
  if (closingWinter) {
    next.calendar.seasonIndex = 0;
    next.calendar.year += 1;
    next.cultivator.age += 1;

    if (!next.cultivator.isEternal && next.cultivator.age >= next.cultivator.lifespan) {
      next.cultivator.alive = false;
      next.cultivator.deathCause = 'Exhausted natural lifespan in the Realm of Canglan.';
      appendHistory(
        next,
        'life',
        `${next.cultivator.name} passed away peacefully at Age ${next.cultivator.age} (${formatRealmLabel(next.cultivator.qiPath, 'qi')}).`,
      );
      next.lastEventMessage = `Life concluded at Age ${next.cultivator.age}.`;
      return next;
    }

    if (next.cultivator.age === 13) {
      appendHistory(next, 'life', 'Entered the Apprentice years (Age 13). Organization ranks are now open.');
    } else if (next.cultivator.age === 16) {
      appendHistory(next, 'life', 'Reached Adulthood (Age 16). Founding an independent stronghold is open at Foundation Establishment.');
    } else if (next.cultivator.age === 36) {
      appendHistory(next, 'life', 'Stepped into the Grandmaster years (Age 36), visage seasoned by decades of Dao.');
    }
  } else {
    next.calendar.seasonIndex += 1;
  }

  // Reset seasonal allowances and lock new Qi rate
  next.calendar.actionsRemaining = next.calendar.maxActions;
  next.calendar.seasonCreditedSeconds = 0;
  next.calendar.lastCreditedAt = nowMs;
  next.calendar.seasonQiRate = calcQiPerTick(next);
  next.calendar.activeDilemmaId = pickNextDilemma(next);
  next.calendar.dilemmaResolvedChoice = null;
  next.lastEventMessage = `Entered Year ${next.calendar.year}, ${SEASONS[next.calendar.seasonIndex]}. Settled +${income} Spirit Stones.`;
  return next;
}

export function runSeclusion(
  input: GameState,
  seasons: number,
  stewardName: string,
  nowMs = Date.now(),
): { state: GameState; seasonsCompleted: number; totalQiGained: number } {
  if (!input.cultivator.alive || seasons <= 0) {
    return { state: input, seasonsCompleted: 0, totalQiGained: 0 };
  }

  let next = cloneState(input);
  next.stronghold.stewardName = stewardName.trim() || next.stronghold.stewardName;
  let seasonsCompleted = 0;
  let totalQiGained = 0;

  for (let i = 0; i < seasons; i++) {
    if (!next.cultivator.alive) break;
    // Pay remaining passive allowance once
    const remainingSec = Math.max(0, MAX_SEASON_PASSIVE_SECONDS - next.calendar.seasonCreditedSeconds);
    const passiveGain = remainingSec * next.calendar.seasonQiRate;
    next.cultivator.qiReserve += passiveGain;
    next.calendar.seasonCreditedSeconds = MAX_SEASON_PASSIVE_SECONDS;
    totalQiGained += passiveGain;

    // Convert both actions to meditation training
    while (next.calendar.actionsRemaining > 0) {
      const before = next.cultivator.qiReserve;
      next = performAction(next, 'meditate');
      totalQiGained += next.cultivator.qiReserve - before;
    }

    next = advanceSeason(next, nowMs);
    seasonsCompleted += 1;
  }

  appendHistory(
    next,
    'seclusion',
    `Emerged from ${seasonsCompleted} season(s) of closed-door seclusion under Steward ${next.stronghold.stewardName} (+${Math.round(totalQiGained)} Qi).`,
  );
  next.lastEventMessage = `Seclusion ended after ${seasonsCompleted} season(s). Gained +${Math.round(totalQiGained)} Qi.`;
  return { state: next, seasonsCompleted, totalQiGained };
}

export function joinOrganization(input: GameState, rivalOrgId: string): GameState {
  if (!input.cultivator.alive || input.cultivator.age < 13) return input;
  const org = FACTIONS_CONFIG.rivalOrganizations.find((o) => o.id === rivalOrgId);
  if (!org) return input;
  if (input.cultivator.karma < org.joinMinKarma || input.cultivator.karma > org.joinMaxKarma) {
    return input;
  }
  const next = cloneState(input);
  next.stronghold.orgId = org.id;
  next.stronghold.orgName = org.name;
  next.stronghold.archetype = org.archetype;
  next.stronghold.isFounder = false;
  next.stronghold.rank = 1;
  next.stronghold.halls = createEmptyHalls();
  appendHistory(next, 'organization', `Joined ${org.name} as ${getRankTitle(org.archetype, 1)}.`);
  next.lastEventMessage = `Joined ${org.name} as ${getRankTitle(org.archetype, 1)}.`;
  return next;
}

export function foundOrganization(
  input: GameState,
  orgName: string,
  archetype: OrgArchetypeId,
): GameState {
  if (
    !input.cultivator.alive ||
    input.cultivator.age < 16 ||
    input.cultivator.qiPath.tierIndex < 1 ||
    input.cultivator.spiritStones < 500
  ) {
    return input;
  }
  const cleanName = orgName.trim();
  if (!cleanName) return input;
  const next = cloneState(input);
  next.cultivator.spiritStones -= 500;
  next.stronghold.orgId = `founded_${Date.now().toString(36)}`;
  next.stronghold.orgName = cleanName;
  next.stronghold.archetype = archetype;
  next.stronghold.isFounder = true;
  next.stronghold.rank = 10;
  next.stronghold.halls = {
    ...createEmptyHalls(),
    meditation_pavilion: 1,
  };
  appendHistory(
    next,
    'organization',
    `Founded ${cleanName} (${archetype.toUpperCase()}) and claimed the seat of ${getRankTitle(archetype, 10)}.`,
  );
  next.lastEventMessage = `Founded ${cleanName}! You now rule as ${getRankTitle(archetype, 10)}.`;
  return next;
}

export function promoteRank(input: GameState): GameState {
  if (!input.stronghold.orgId || input.stronghold.rank >= 11) return input;
  const nextRank = input.stronghold.rank + 1;
  if (nextRank === 11) {
    if (input.stronghold.rank !== 10 || input.cultivator.qiPath.tierIndex < 5) return input;
    const next = cloneState(input);
    next.stronghold.rank = 11;
    appendHistory(next, 'organization', `Ascended to ${getRankTitle(next.stronghold.archetype, 11)} of ${next.stronghold.orgName}.`);
    next.lastEventMessage = `Ascended to ${getRankTitle(next.stronghold.archetype, 11)}!`;
    return next;
  }

  const req = FACTIONS_CONFIG.rankRequirements.find((r) => r.rank === nextRank);
  if (!req) return input;
  const meetsRealm =
    input.cultivator.qiPath.tierIndex > req.minTier ||
    (input.cultivator.qiPath.tierIndex === req.minTier && input.cultivator.qiPath.subRealm >= req.minSub);
  if (!meetsRealm || input.cultivator.contribution < req.contributionReq) return input;

  const next = cloneState(input);
  next.stronghold.rank = nextRank;
  const title = getRankTitle(next.stronghold.archetype, nextRank);
  appendHistory(next, 'organization', `Promoted to Rank ${nextRank} (${title}) in ${next.stronghold.orgName}.`);
  next.lastEventMessage = `Promoted to ${title} (Rank ${nextRank})!`;
  return next;
}

export function upgradeHall(input: GameState, hallId: HallId): GameState {
  if (!input.stronghold.orgId) return input;
  const current = input.stronghold.halls[hallId];
  if (current >= 5) return input;
  const cost = calcHallUpgradeCost(current);
  if (input.cultivator.spiritStones < cost) return input;

  const next = cloneState(input);
  next.cultivator.spiritStones -= cost;
  next.stronghold.halls[hallId] = current + 1;
  const hallDef = FACTIONS_CONFIG.halls.find((h) => h.id === hallId);
  appendHistory(
    next,
    'organization',
    `Upgraded ${hallDef?.name ?? hallId} to Level ${current + 1} for ${cost} Spirit Stones.`,
  );
  next.lastEventMessage = `${hallDef?.name ?? hallId} upgraded to Level ${current + 1}. (Qi rate updates next season.)`;
  return next;
}

export function buyShopItem(input: GameState, shopId: ShopId, refId: string): GameState {
  const shop = MANUALS_CONFIG.shops.find((s) => s.id === shopId);
  if (!shop) return input;
  if (shop.requiresOrg && !input.stronghold.orgId) return input;
  if (shop.requiresDarkKarma && input.cultivator.karma > 15) return input;
  const listing = shop.listings.find((l) => l.refId === refId);
  if (!listing) return input;
  if (input.cultivator.spiritStones < listing.price) return input;
  if (listing.contributionCost && input.cultivator.contribution < listing.contributionCost) return input;
  if (listing.kind === 'manual' && input.cultivator.ownedManuals.some((m) => m.id === listing.refId)) {
    return input;
  }

  const next = cloneState(input);
  next.cultivator.spiritStones -= listing.price;
  if (listing.contributionCost) {
    next.cultivator.contribution -= listing.contributionCost;
  }

  if (listing.kind === 'item') {
    next.cultivator.inventory[listing.refId] = (next.cultivator.inventory[listing.refId] ?? 0) + 1;
    const item = getItemDef(listing.refId);
    next.lastEventMessage = `Purchased ${item?.name ?? listing.refId} from ${shop.name}.`;
  } else {
    next.cultivator.ownedManuals.push({ id: listing.refId, mastery: 'Beginner', progress: 0 });
    const manual = getManualDef(listing.refId);
    appendHistory(next, 'economy', `Acquired manual "${manual?.name ?? listing.refId}" at ${shop.name}.`);
    next.lastEventMessage = `Acquired ${manual?.name ?? listing.refId}.`;
  }
  return next;
}

export function useConsumable(input: GameState, itemId: string): GameState {
  const count = input.cultivator.inventory[itemId] ?? 0;
  if (!input.cultivator.alive || count <= 0) return input;
  const item = getItemDef(itemId);
  if (!item) return input;
  if (item.toxicity > 0 && input.cultivator.pillToxicity + item.toxicity > 100) {
    const next = cloneState(input);
    next.lastEventMessage = 'Pill Toxicity too high! Purge toxicity with herbal tea before ingesting more pills.';
    return next;
  }

  const next = cloneState(input);
  next.cultivator.inventory[itemId] = count - 1;
  if (next.cultivator.inventory[itemId] <= 0) delete next.cultivator.inventory[itemId];
  next.cultivator.pillToxicity = clamp(next.cultivator.pillToxicity + item.toxicity, 0, 100);

  if (item.effect.type === 'qi_reserve') {
    next.cultivator.qiReserve += item.effect.amount;
    next.lastEventMessage = `Used ${item.name}: +${item.effect.amount} Qi reserve.`;
  } else if (item.effect.type === 'breakthrough_bonus') {
    next.cultivator.pendingBreakthroughBonus += item.effect.amount;
    next.lastEventMessage = `Prepared ${item.name}: +${item.effect.amount}% on your next major breakthrough.`;
  } else if (item.effect.type === 'heart_demon') {
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons + item.effect.amount, 0, 100);
    next.lastEventMessage = `Consumed ${item.name}: Heart Demons shifted by ${item.effect.amount}.`;
  } else if (item.effect.type === 'purge_toxicity') {
    next.cultivator.pillToxicity = clamp(next.cultivator.pillToxicity - item.effect.amount, 0, 100);
    next.lastEventMessage = `Drank ${item.name}: -${item.effect.amount} Pill Toxicity.`;
  } else if (item.effect.type === 'lifespan') {
    if (!next.cultivator.isEternal) {
      next.cultivator.lifespan += item.effect.amount;
    }
    appendHistory(next, 'economy', `Consumed ${item.name}, extending lifespan by ${item.effect.amount} years.`);
    next.lastEventMessage = `Consumed ${item.name}: +${item.effect.amount} years lifespan.`;
  }
  return next;
}

export function equipManual(input: GameState, manualId: string): GameState {
  if (!input.cultivator.ownedManuals.some((m) => m.id === manualId)) return input;
  const def = getManualDef(manualId);
  if (!def) return input;
  const next = cloneState(input);
  if (def.category === 'heart_method') {
    next.cultivator.equippedHeartMethodId = def.id;
    next.lastEventMessage = `Switched Heart Method to ${def.name}. (Qi rate updates next season.)`;
  } else if (def.slot) {
    next.cultivator.equippedSlots[def.slot] = def.id;
    next.lastEventMessage = `Equipped ${def.name} in ${def.slot.replace('_', ' ')} slot.`;
  }
  return next;
}
