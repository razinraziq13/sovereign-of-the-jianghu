import { REALMS_CONFIG, SEASONS } from './data';
import { calcCombatRating, calcQiPerTick, clamp } from './formulas';
import { prependHistory } from './history';
import { awakenSuccessor } from './succession';
import { handDownAscendedLife } from './system10';
import { WORLD_REGIONS } from './world';
import type {
  GameState,
  GazetteEntry,
  HistoryEntry,
  ImperialCourtState,
  ImperialTitleId,
  MountTier,
  NpcPersonality,
  PersonalDisciple,
  RegionId,
  RoadEncounterKind,
  RoadEncounterState,
  RootTierId,
  TavernProdigy,
  TravelState,
} from './types';

const PORTRAITS_M = [
  'assets/portraits/male_youth_unmarked.jpg',
  'assets/portraits/male_youth_scar.jpg',
];
const PORTRAITS_F = [
  'assets/portraits/female_youth_unmarked.jpg',
  'assets/portraits/female_youth_scar.jpg',
];
const PRODIGY_NAMES = [
  'Lin Yu',
  'Shen Qing',
  'Gu Chen',
  'Bai Ling',
  'Mo Han',
  'Su Wan',
  'Ye Feng',
  'Tang Yue',
];
const PERSONALITIES: NpcPersonality[] = [
  'Honorable',
  'Ambitious',
  'Devoted',
  'Scholarly',
  'Ruthless',
  'Greedy',
];
const ROOTS: RootTierId[] = ['dual', 'heavenly', 'variant', 'mixed'];

const MOUNT_ORDER: MountTier[] = ['None', 'Mortal', 'Earth', 'Heaven'];
export const MOUNT_COSTS: Record<Exclude<MountTier, 'None'>, number> = {
  Mortal: 250,
  Earth: 600,
  Heaven: 1200,
};
export const FLYING_SWORD_COST = 900;

function addHistory(
  state: GameState,
  category: HistoryEntry['category'],
  summary: string,
): void {
  const entry: HistoryEntry = {
    id: `${state.calendar.year}-${state.calendar.seasonIndex}-${Math.random().toString(36).slice(2, 8)}`,
    year: state.calendar.year,
    season: SEASONS[state.calendar.seasonIndex],
    age: state.cultivator.age,
    category,
    summary,
    faction: state.stronghold.orgName ?? undefined,
  };
  prependHistory(state, { ...entry, milestone: category === 'legacy' });
}

function addGazette(
  state: GameState,
  region: RegionId,
  kind: GazetteEntry['kind'],
  headline: string,
): void {
  const entry: GazetteEntry = {
    id: `gz_${state.calendar.year}_${state.calendar.seasonIndex}_${Math.random().toString(36).slice(2, 7)}`,
    year: state.calendar.year,
    season: SEASONS[state.calendar.seasonIndex],
    region,
    kind,
    headline,
  };
  state.gazette = [entry, ...state.gazette].slice(0, 120);
}

export function createInitialImperialCourt(): ImperialCourtState {
  return {
    standing: 0,
    activeTitle: 'none',
    bountyStones: 0,
    yearlyQuotaMet: false,
    threatsSuppressed: 0,
    courtOverthrown: false,
    outlawedOrgIds: [],
    pendingRaid: null,
  };
}

export function createTavernProdigy(seed = 1): TavernProdigy {
  const gender = seed % 2 === 0 ? 'female' : 'male';
  return {
    id: `tav_${seed}`,
    name: PRODIGY_NAMES[seed % PRODIGY_NAMES.length],
    gender,
    portraitPath: gender === 'male' ? PORTRAITS_M[seed % 2] : PORTRAITS_F[seed % 2],
    age: 12 + (seed % 7),
    rootTier: ROOTS[seed % ROOTS.length],
    personality: PERSONALITIES[seed % PERSONALITIES.length],
    affinity: 35,
    talentScore: 62 + ((seed * 11) % 34),
  };
}

export function createInitialTravelState(seed = 1): TravelState {
  return {
    currentRegion: 'central',
    mountTier: 'None',
    hasFlyingSword: false,
    activeEncounter: null,
    tavernProdigy: createTavernProdigy(seed),
  };
}

// ==================== PERSONAL DIRECT DISCIPLES ====================

export function getMaxDiscipleSlots(qiTierIndex: number): number {
  if (qiTierIndex >= 3) return 3;
  if (qiTierIndex === 2) return 2;
  if (qiTierIndex === 1) return 1;
  return 0;
}

export function courtTavernProdigy(input: GameState): GameState {
  if (!input.cultivator.alive || !input.travel.tavernProdigy) return input;
  if (input.cultivator.spiritStones < 40) {
    const fail = structuredClone(input);
    fail.lastEventMessage = 'Need 40 Spirit Stones to share spirits at Qiyun Tavern.';
    return fail;
  }
  const next = structuredClone(input);
  next.cultivator.spiritStones -= 40;
  const p = next.travel.tavernProdigy!;
  p.affinity = clamp(p.affinity + 15, 0, 100);
  next.lastEventMessage = `Shared tea with ${p.name} at Qiyun Tavern (Affinity: ${p.affinity}).`;
  return next;
}

export function recruitDirectDisciple(
  input: GameState,
  source: 'trials' | 'tavern' | 'road',
  candidateId?: string,
): GameState {
  const next = structuredClone(input);
  const maxSlots = getMaxDiscipleSlots(next.cultivator.qiPath.tierIndex);
  const activeCount = next.disciples.filter((d) => !d.isNemesis).length;

  if (maxSlots <= 0) {
    next.lastEventMessage = 'Reach Foundation Establishment to unlock your first Personal Disciple slot.';
    return next;
  }
  if (activeCount >= maxSlots) {
    next.lastEventMessage = `All ${maxSlots} Personal Disciple slot(s) are filled.`;
    return next;
  }

  let newDisciple: PersonalDisciple | null = null;
  const hasHead = next.disciples.some((d) => !d.isNemesis && d.isHeadDisciple);

  if (source === 'trials') {
    const idx = next.orgRoster.trialApplicants.findIndex((a) => a.id === candidateId);
    if (idx === -1) return input;
    const [app] = next.orgRoster.trialApplicants.splice(idx, 1);
    newDisciple = {
      npcId: `disc_${Date.now().toString(36)}_${idx}`,
      name: app.name,
      gender: app.gender,
      portraitPath: app.portraitPath,
      age: 13 + (app.talentScore % 6),
      rootTier: app.rootTier,
      personality: app.personality,
      affinity: 60,
      loyalty: 80,
      ambition: app.personality === 'Ambitious' ? 68 : 42,
      combatPower: 260 + app.talentScore * 5,
      qiProgress: 0,
      comprehension: 0,
      isHeadDisciple: !hasHead,
      inheritedArts: [],
      inheritedArtifactId: null,
      source: 'trials',
      isNemesis: false,
      defectedYear: null,
      nemesisReturnYear: null,
      nemesisReturned: false,
      nemesisDefeated: false,
      artCountAtDefection: 0,
      nemesisOrgName: null,
    };
  } else if (source === 'tavern') {
    const p = next.travel.tavernProdigy;
    if (!p) return input;
    if (p.affinity < 50) {
      next.lastEventMessage = `Need Affinity >= 50 to recruit ${p.name} (currently ${p.affinity}).`;
      return next;
    }
    newDisciple = {
      npcId: `disc_${p.id}_${Date.now().toString(36)}`,
      name: p.name,
      gender: p.gender,
      portraitPath: p.portraitPath,
      age: clamp(p.age, 10, 20),
      rootTier: p.rootTier,
      personality: p.personality,
      affinity: p.affinity,
      loyalty: 78,
      ambition: p.personality === 'Ambitious' ? 65 : 38,
      combatPower: 280 + p.talentScore * 5,
      qiProgress: 0,
      comprehension: 0,
      isHeadDisciple: !hasHead,
      inheritedArts: [],
      inheritedArtifactId: null,
      source: 'tavern',
      isNemesis: false,
      defectedYear: null,
      nemesisReturnYear: null,
      nemesisReturned: false,
      nemesisDefeated: false,
      artCountAtDefection: 0,
      nemesisOrgName: null,
    };
    next.travel.tavernProdigy = null;
  } else {
    const name = candidateId || PRODIGY_NAMES[(next.calendar.year + activeCount) % PRODIGY_NAMES.length];
    newDisciple = {
      npcId: `disc_road_${Date.now().toString(36)}`,
      name,
      gender: activeCount % 2 === 0 ? 'female' : 'male',
      portraitPath: activeCount % 2 === 0 ? PORTRAITS_F[0] : PORTRAITS_M[0],
      age: 14 + (activeCount % 5),
      rootTier: 'heavenly',
      personality: 'Devoted',
      affinity: 65,
      loyalty: 84,
      ambition: 36,
      combatPower: 420,
      qiProgress: 0,
      comprehension: 0,
      isHeadDisciple: !hasHead,
      inheritedArts: [],
      inheritedArtifactId: null,
      source: 'road',
      isNemesis: false,
      defectedYear: null,
      nemesisReturnYear: null,
      nemesisReturned: false,
      nemesisDefeated: false,
      artCountAtDefection: 0,
      nemesisOrgName: null,
    };
  }

  next.disciples.push(newDisciple);
  addHistory(
    next,
    'family',
    `Accepted ${newDisciple.name} (Age ${newDisciple.age}, ${newDisciple.rootTier}) as a Personal Direct Disciple${newDisciple.isHeadDisciple ? ' and Head Disciple' : ''}.`,
  );
  next.lastEventMessage = `Accepted ${newDisciple.name} as your Personal Disciple!`;
  return next;
}

export function designateHeadDisciple(input: GameState, npcId: string): GameState {
  const target = input.disciples.find((d) => d.npcId === npcId && !d.isNemesis);
  if (!target) return input;
  const next = structuredClone(input);
  for (const d of next.disciples) {
    if (!d.isNemesis) d.isHeadDisciple = d.npcId === npcId;
  }
  next.lastEventMessage = `Designated ${target.name} as Head Disciple (首座大弟子).`;
  return next;
}

export function passDaoToDisciple(
  input: GameState,
  npcId: string,
  kind: 'art' | 'artifact',
  refId?: string,
): GameState {
  const next = structuredClone(input);
  const disc = next.disciples.find((d) => d.npcId === npcId && !d.isNemesis);
  if (!disc) return input;

  if (kind === 'art') {
    const art = refId
      ? next.customArts.find((a) => a.id === refId || a.name === refId)
      : next.customArts[0];
    if (!art) {
      next.lastEventMessage = 'Forge a Custom Signature Art first to pass it down.';
      return next;
    }
    if (disc.inheritedArts.includes(art.name)) {
      next.lastEventMessage = `${disc.name} has already learned ${art.name}.`;
      return next;
    }
    disc.inheritedArts.push(art.name);
    disc.combatPower += 120;
    disc.loyalty = clamp(disc.loyalty + 10, 0, 100);
    addHistory(next, 'legacy', `Passed Custom Signature Art "${art.name}" to disciple ${disc.name}.`);
    next.lastEventMessage = `Taught "${art.name}" to ${disc.name} (+120 CP, +10 Loyalty)!`;
    return next;
  }

  if (!next.natalArtifact) {
    next.lastEventMessage = 'Soul-bind a Sentient Natal Artifact before bequeathing it.';
    return next;
  }
  disc.inheritedArtifactId = next.natalArtifact.id;
  disc.combatPower += 180;
  disc.loyalty = clamp(disc.loyalty + 15, 0, 100);
  addHistory(next, 'legacy', `Bequeathed Sentient Natal Artifact to disciple ${disc.name}.`);
  next.lastEventMessage = `Bestowed Sentient Natal Artifact upon ${disc.name} (+180 CP, +15 Loyalty)!`;
  return next;
}

export function giftDisciplePill(input: GameState, npcId: string): GameState {
  const next = structuredClone(input);
  const disc = next.disciples.find((d) => d.npcId === npcId && !d.isNemesis);
  if (!disc) return input;
  if (next.cultivator.spiritStones < 80) {
    next.lastEventMessage = 'Need 80 Spirit Stones to bestow a Breakthrough Pill.';
    return next;
  }
  next.cultivator.spiritStones -= 80;
  disc.loyalty = clamp(disc.loyalty + 18, 0, 100);
  disc.affinity = clamp(disc.affinity + 10, 0, 100);
  disc.combatPower += 140;
  next.lastEventMessage = `Bestowed a pill on ${disc.name} (+18 Loyalty, +10 Affinity, +140 CP).`;
  return next;
}

export function grantDisciplePassiveGain(
  state: GameState,
  qiGain: number,
  compGain: number,
): void {
  const qiShare = Math.round(qiGain * 0.15);
  const compShare = Math.round(compGain * 0.15);
  if (qiShare <= 0 && compShare <= 0) return;
  for (const d of state.disciples) {
    if (d.isNemesis) continue;
    d.qiProgress += qiShare;
    d.comprehension += compShare;
    d.combatPower += Math.max(0, Math.round(qiShare * 0.05) + compShare);
  }
}

export function tickDisciplesSeason(state: GameState, isWinterClose: boolean): void {
  for (const d of state.disciples) {
    if (!d.isNemesis) {
      if (isWinterClose) d.age += 1;
      if (d.loyalty < 30 && d.ambition >= 70) {
        d.isNemesis = true;
        d.isHeadDisciple = false;
        d.defectedYear = state.calendar.year;
        const waitYears = 5 + ((state.calendar.year * 7 + d.age) % 11); // 5..15 years
        d.nemesisReturnYear = state.calendar.year + waitYears;
        d.nemesisReturned = false;
        d.artCountAtDefection = state.customArts.length;
        d.nemesisOrgName = `${d.name}'s Crimson Sect`;
        const artsText = d.inheritedArts.length > 0 ? ` taking [${d.inheritedArts.join(', ')}]` : '';
        addHistory(
          state,
          'legacy',
          `BETRAYAL: Disciple ${d.name} defected in the night${artsText}! Expected return around Year ${d.nemesisReturnYear}.`,
        );
        addGazette(
          state,
          state.travel.currentRegion,
          'succession',
          `Betrayed apprentice ${d.name} fled ${state.stronghold.orgName ?? state.cultivator.name}'s gate with secret arts!`,
        );
      }
    } else if (!d.nemesisReturned && !d.nemesisDefeated && d.nemesisReturnYear !== null && state.calendar.year >= d.nemesisReturnYear) {
      d.nemesisReturned = true;
      d.combatPower = Math.max(d.combatPower + 800, Math.round(calcCombatRating(state) * 0.95));
      addHistory(
        state,
        'war',
        `NEMESIS RETURNS: ${d.name} now leads ${d.nemesisOrgName ?? 'a rival sect'} and counters your fighting style (-15% duel odds until a new Signature Art is forged).`,
      );
      addGazette(
        state,
        state.travel.currentRegion,
        'war',
        `Returned Nemesis ${d.name} challenges former master ${state.cultivator.name}!`,
      );
    }
  }
}

export function duelNemesis(input: GameState, npcId: string): GameState {
  const next = structuredClone(input);
  const nem = next.disciples.find(
    (d) => d.npcId === npcId && d.isNemesis && d.nemesisReturned && !d.nemesisDefeated,
  );
  if (!nem) return input;
  const countered = next.customArts.length <= nem.artCountAtDefection;
  const oddsMult = countered ? 0.85 : 1.0;
  const playerScore = calcCombatRating(next) * oddsMult;

  if (playerScore >= nem.combatPower) {
    nem.nemesisDefeated = true;
    next.cultivator.spiritStones += 500;
    next.cultivator.contribution += 200;
    addHistory(
      next,
      'war',
      `Slayed returned Nemesis ${nem.name} (+500 Stones, +200 Contrib)${countered ? ' despite fighting-style counter' : ' with a newly forged Signature Art'}.`,
    );
    next.lastEventMessage = `Defeated Nemesis ${nem.name}! (+500 Stones, +200 Contribution)`;
  } else {
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons + 6, 0, 100);
    next.lastEventMessage = `Forced back by Nemesis ${nem.name}${countered ? ' (-15% counter penalty; fuse a new Signature Art!)' : ''}.`;
  }
  return next;
}

export function continueAsHeadDisciple(
  input: GameState,
  npcId: string,
  nowMs = Date.now(),
): GameState {
  const disc = input.disciples.find((d) => d.npcId === npcId && !d.isNemesis && d.isHeadDisciple);
  if (!disc) return input;

  const next = structuredClone(input);
  const oldName = next.cultivator.name;
  handDownAscendedLife(next, oldName);
  next.cultivator.name = disc.name;
  next.cultivator.gender = disc.gender;
  next.cultivator.age = Math.max(10, disc.age);
  next.cultivator.lifespan = REALMS_CONFIG.baseLifespan;
  next.cultivator.isEternal = false;
  next.cultivator.alive = true;
  next.cultivator.deathCause = null;
  awakenSuccessor(next, disc.rootTier, []);
  next.cultivator.qiPath = { tierIndex: Math.min(2, next.cultivator.qiPath.tierIndex), subRealm: 1, storedQi: 0, mastered: false };
  next.cultivator.qiReserve = 240;
  next.cultivator.heartDemons = 0;
  next.cultivator.pillToxicity = 0;
  next.disciples = next.disciples.filter((d) => d.npcId !== npcId);
  next.legacy.generation += 1;
  next.calendar.actionsRemaining = next.calendar.maxActions;
  next.calendar.seasonCreditedSeconds = 0;
  next.calendar.lastCreditedAt = nowMs;
  next.calendar.seasonQiRate = calcQiPerTick(next);
  addHistory(
    next,
    'legacy',
    `Generation ${next.legacy.generation}: Head Disciple ${disc.name} succeeded ${oldName} as legitimate Martial Sect heir with zero Elder Council resistance.`,
  );
  next.lastEventMessage = `Head Disciple Succession complete! Now playing as ${disc.name} (Gen ${next.legacy.generation}).`;
  return next;
}

// ==================== IMPERIAL COURT & SECULAR POLITICS ====================

export function calcControlledRegionsCount(state: GameState): number {
  const home = state.stronghold.rank >= 10 ? 1 : 0;
  const rivalVassals = (state.rivals ?? []).filter((r) => r.vassalized).length;
  const worldVassals = (state.worldOrgs ?? []).filter((o) => o.active && o.vassalOfId === 'player').length;
  return home + rivalVassals + worldVassals;
}

export function payImperialTribute(input: GameState): GameState {
  if (!input.cultivator.alive) return input;
  const next = structuredClone(input);

  // Try 10 Pure/Perfect satchel pills first, else 350 Stones
  let remaining = 10;
  const eligible = next.cultivator.satchel.filter((s) => s.quality === 'pure' || s.quality === 'perfect');
  const totalPills = eligible.reduce((sum, s) => sum + s.qty, 0);

  if (totalPills >= 10) {
    for (const stack of next.cultivator.satchel) {
      if (remaining <= 0) break;
      if (stack.quality !== 'pure' && stack.quality !== 'perfect') continue;
      const take = Math.min(remaining, stack.qty);
      stack.qty -= take;
      remaining -= take;
    }
    next.cultivator.satchel = next.cultivator.satchel.filter((s) => s.qty > 0);
    next.lastEventMessage = 'Delivered 10 Pure/Perfect pills as Imperial Tribute (+12 Standing, Quota Met).';
  } else if (next.cultivator.spiritStones >= 350) {
    next.cultivator.spiritStones -= 350;
    next.lastEventMessage = 'Paid 350 Spirit Stones as Imperial Tribute (+12 Standing, Quota Met).';
  } else {
    next.lastEventMessage = 'Need 10 Pure/Perfect pills or 350 Spirit Stones for Imperial Tribute.';
    return next;
  }

  next.imperialCourt.yearlyQuotaMet = true;
  next.imperialCourt.standing = clamp(next.imperialCourt.standing + 12, -100, 100);
  addHistory(next, 'imperial', 'Rendered yearly tribute to the Great Canglan Imperial Court (+12 Standing).');
  return next;
}

export function suppressImperialThreat(input: GameState): GameState {
  if (!input.cultivator.alive || input.calendar.actionsRemaining <= 0) return input;
  const next = structuredClone(input);
  next.calendar.actionsRemaining -= 1;
  next.imperialCourt.threatsSuppressed += 1;
  next.imperialCourt.standing = clamp(next.imperialCourt.standing + 15, -100, 100);
  next.cultivator.spiritStones += 120;
  next.cultivator.karma = clamp(next.cultivator.karma + 5, -100, 100);
  addHistory(next, 'imperial', `Suppressed a Demonic/Bandit threat for the Imperial Court (+15 Standing, +120 Stones).`);
  next.lastEventMessage = `Suppressed Imperial threat (${next.imperialCourt.threatsSuppressed} total)! +15 Standing, +120 Stones.`;
  return next;
}

export function claimImperialTitle(input: GameState, title: ImperialTitleId): GameState {
  const next = structuredClone(input);
  const ic = next.imperialCourt;
  if (title === 'royal_alchemist') {
    if (ic.standing < 40 || !ic.yearlyQuotaMet) {
      next.lastEventMessage = 'Royal Alchemist requires Standing >= +40 and yearly tribute quota met.';
      return next;
    }
    ic.activeTitle = 'royal_alchemist';
    ic.bountyStones = 0;
    addHistory(next, 'imperial', 'Appointed Royal Alchemist / Imperial Smith (100% Business Tax Immunity).');
    next.lastEventMessage = 'Claimed Royal Alchemist! 100% Business Tax Immunity & Imperial Auctions unlocked.';
  } else if (title === 'grand_protector') {
    if (ic.standing < 65 || ic.threatsSuppressed < 2) {
      next.lastEventMessage = 'Grand Protector General requires Standing >= +65 and 2 threats suppressed.';
      return next;
    }
    ic.activeTitle = 'grand_protector';
    ic.bountyStones = 0;
    addHistory(next, 'imperial', 'Appointed Grand Protector General (+3,000 Vault Stones/season + War Auxiliaries).');
    next.lastEventMessage = 'Claimed Grand Protector General! +3,000 Vault Stones/season & War Auxiliaries.';
  } else if (title === 'dynastic_advisor') {
    if (next.stronghold.rank < 10 || ic.standing < 85) {
      next.lastEventMessage = 'Dynastic Advisor requires Rank 10 Hegemon and Standing >= +85.';
      return next;
    }
    ic.activeTitle = 'dynastic_advisor';
    ic.bountyStones = 0;
    addHistory(next, 'imperial', 'Elevated to Dynastic Advisor with veto power over sect charters.');
    next.lastEventMessage = 'Claimed Dynastic Advisor! You may now declare rival factions Imperial Outlaws.';
  } else if (title === 'outlaw_overlord') {
    if (ic.standing > -40 && next.cultivator.karma > -30) {
      next.lastEventMessage = 'Outlaw Overlord requires Standing <= -40 or Demonic Karma <= -30.';
      return next;
    }
    ic.activeTitle = 'outlaw_overlord';
    ic.standing = Math.min(ic.standing, -40);
    ic.bountyStones = Math.max(ic.bountyStones, 1000);
    addHistory(next, 'imperial', 'Proclaimed Outlaw Jianghu Overlord! Tax-free monopolies vs Dragon-Guard raids.');
    next.lastEventMessage = 'Embraced Outlaw Overlord path! Beware Imperial Dragon-Guard raids.';
  }
  return next;
}

export function declareImperialOutlaw(input: GameState, orgId: string): GameState {
  const next = structuredClone(input);
  if (next.imperialCourt.activeTitle !== 'dynastic_advisor') {
    next.lastEventMessage = 'Only the Dynastic Advisor can declare Imperial Outlaws.';
    return next;
  }
  const org = next.worldOrgs.find((o) => o.id === orgId && o.active);
  if (!org) return input;
  if (!next.imperialCourt.outlawedOrgIds.includes(orgId)) {
    next.imperialCourt.outlawedOrgIds.push(orgId);
  }
  org.power = Math.max(150, Math.round(org.power * 0.75));
  org.relations = clamp(org.relations - 40, -100, 100);
  addGazette(next, org.region, 'imperial', `Imperial Decree declared ${org.name} an Outlaw Sect (-25% power)!`);
  addHistory(next, 'imperial', `Used Dynastic Advisor authority to outlaw ${org.name}.`);
  next.lastEventMessage = `Declared ${org.name} an Imperial Outlaw (-25% power)!`;
  return next;
}

export function resolveDragonGuardRaid(input: GameState, mode: 'fight' | 'bribe'): GameState {
  const raid = input.imperialCourt.pendingRaid;
  if (!raid) return input;
  const next = structuredClone(input);

  if (mode === 'bribe') {
    if (next.cultivator.spiritStones < 300) {
      next.lastEventMessage = 'Need 300 Spirit Stones to bribe the Dragon-Guard captain.';
      return next;
    }
    next.cultivator.spiritStones -= 300;
    next.imperialCourt.pendingRaid = null;
    next.lastEventMessage = 'Paid 300 Spirit Stones to disperse the Dragon-Guard raid.';
    return next;
  }

  const activeDisciples = next.disciples.filter((d) => !d.isNemesis);
  const discipleCP = activeDisciples.reduce((sum, d) => sum + d.combatPower, 0);
  const bodyguardMult = activeDisciples.length > 0 ? 1.35 : 1.0;
  const defenseScore = (calcCombatRating(next) + discipleCP) * bodyguardMult;

  next.imperialCourt.pendingRaid = null;
  if (defenseScore >= raid.enemyCP) {
    next.cultivator.spiritStones += 280;
    next.lastEventMessage = `Repelled Dragon-Guard assassins${activeDisciples.length > 0 ? ' with Sworn Bodyguard Disciples (+35%)' : ''}! (+280 Stones)`;
  } else {
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons + 8, 0, 100);
    next.cultivator.spiritStones = Math.max(0, next.cultivator.spiritStones - 180);
    next.lastEventMessage = 'Dragon-Guard raiders broke through! (-180 Stones, +8 Heart Demons).';
  }
  return next;
}

export function overthrowImperialCourt(input: GameState): GameState {
  const next = structuredClone(input);
  const controlled = calcControlledRegionsCount(next);
  if (next.imperialCourt.courtOverthrown) return input;
  if (next.stronghold.rank < 10 || controlled < 3) {
    next.lastEventMessage = `Requires Rank 10 Hegemon and 3+ controlled regions (currently ${controlled}).`;
    return next;
  }
  next.imperialCourt.courtOverthrown = true;
  next.imperialCourt.bountyStones = 0;
  next.imperialCourt.pendingRaid = null;
  next.imperialCourt.standing = 100;
  next.stronghold.vaultStones += 5000;
  addHistory(next, 'imperial', 'Overthrew the Great Canglan Imperial Court and crowned the Immortal Sovereign Empire!');
  addGazette(next, 'central', 'imperial', `${next.cultivator.name} toppled the Imperial Citadel and founded the Immortal Sovereign Empire!`);
  next.lastEventMessage = 'Immortal Sovereign Empire crowned! (+5,000 Vault Stones, permanent tax immunity)';
  return next;
}

export function tickImperialCourtSeason(state: GameState, isWinterClose: boolean): void {
  const ic = state.imperialCourt;
  if (ic.activeTitle === 'grand_protector' && !ic.courtOverthrown) {
    state.stronghold.vaultStones += 3000;
  }
  if (!ic.courtOverthrown && (ic.activeTitle === 'outlaw_overlord' || ic.standing <= -40)) {
    ic.bountyStones = clamp(ic.bountyStones + 250, 0, 50000);
    if (!ic.pendingRaid && (state.calendar.year + state.calendar.seasonIndex) % 2 === 0) {
      const tier = Math.max(2, Math.min(3, state.cultivator.qiPath.tierIndex + 1));
      ic.pendingRaid = {
        tier,
        enemyCP: Math.round(900 + tier * 650),
        note: `Tier ${tier} Imperial Dragon-Guard squad dispatched for your ${ic.bountyStones} Stone bounty.`,
      };
    }
  }
  if (isWinterClose) {
    ic.yearlyQuotaMet = false;
  }
}

// ==================== 5-REGION TRAVEL & ROAD ENCOUNTERS ====================

export function getRegionTravelActionCost(
  from: RegionId,
  to: RegionId,
  travel: TravelState,
  qiTierIndex: number,
  hasVoidTalisman = false,
): number {
  if (from === to) return 0;
  if (hasVoidTalisman) return 0;
  if (travel.hasFlyingSword && qiTierIndex >= 2) return 0;
  const adjacent = from === 'central' || to === 'central';
  const base = adjacent ? 1 : 2;
  if (travel.mountTier !== 'None') {
    return Math.max(0, Math.floor(base / 2));
  }
  return base;
}

export function upgradeTravelGear(
  input: GameState,
  kind: 'mount' | 'flying_sword',
): GameState {
  const next = structuredClone(input);
  if (kind === 'flying_sword') {
    if (next.travel.hasFlyingSword) return input;
    if (next.cultivator.qiPath.tierIndex < 2) {
      next.lastEventMessage = 'Flying Sword requires Golden Core realm (Tier 2+).';
      return next;
    }
    if (next.cultivator.spiritStones < FLYING_SWORD_COST) {
      next.lastEventMessage = `Need ${FLYING_SWORD_COST} Spirit Stones to forge a Flying Sword.`;
      return next;
    }
    next.cultivator.spiritStones -= FLYING_SWORD_COST;
    next.travel.hasFlyingSword = true;
    next.lastEventMessage = 'Forged a Flying Sword! Cross-region travel is now instant (0 Actions).';
    return next;
  }

  const curIdx = MOUNT_ORDER.indexOf(next.travel.mountTier);
  if (curIdx >= MOUNT_ORDER.length - 1) return input;
  const targetTier = MOUNT_ORDER[curIdx + 1] as Exclude<MountTier, 'None'>;
  const cost = MOUNT_COSTS[targetTier];
  if (next.cultivator.spiritStones < cost) {
    next.lastEventMessage = `Need ${cost} Spirit Stones for a ${targetTier} Spirit Mount.`;
    return next;
  }
  next.cultivator.spiritStones -= cost;
  next.travel.mountTier = targetTier;
  next.lastEventMessage = `Acquired a ${targetTier} Spirit Mount! Travel costs halved.`;
  return next;
}

function buildRoadEncounter(region: RegionId, kind: RoadEncounterKind, year: number): RoadEncounterState {
  const regName = WORLD_REGIONS.find((r) => r.id === region)?.name ?? region;
  if (kind === 'hidden_cave') {
    return {
      id: `enc_${year}_${kind}`,
      kind,
      region,
      title: 'Cliffside Hidden Cave',
      description: `Mist parts along a crag in ${regName}, revealing ancient seals guarding a forgotten herb vault and storage ring.`,
      enemyCP: 0,
      relicPrice: 0,
      prodigyName: '',
    };
  }
  if (kind === 'wounded_elder') {
    return {
      id: `enc_${year}_${kind}`,
      kind,
      region,
      title: 'Wounded Mysterious Elder',
      description: `A bloodied elder collapses beneath a pine in ${regName}. Heal with a pill for a hidden favor, or finish off and loot.`,
      enemyCP: 0,
      relicPrice: 0,
      prodigyName: '',
    };
  }
  if (kind === 'bandit_ambush') {
    return {
      id: `enc_${year}_${kind}`,
      kind,
      region,
      title: 'Bandit Toll & Rival Ambush',
      description: `Underworld raiders block the pass in ${regName}, demanding Spirit Stones. Fight with your Disciples, pay toll, or intimidate.`,
      enemyCP: 650 + year * 45,
      relicPrice: 0,
      prodigyName: '',
    };
  }
  return {
    id: `enc_${year}_${kind}`,
    kind,
    region,
    title: 'Wandering Sword Saint & Peddler',
    description: `A roaming grandmaster and hooded peddler cross paths with you in ${regName}. Spar, buy a discounted relic, or take in a young road prodigy.`,
    enemyCP: 0,
    relicPrice: 120,
    prodigyName: PRODIGY_NAMES[year % PRODIGY_NAMES.length],
  };
}

export function travelToRegion(
  input: GameState,
  targetRegion: RegionId,
  useVoidTalisman = false,
  rng: () => number = Math.random,
): GameState {
  if (!input.cultivator.alive || input.travel.currentRegion === targetRegion) return input;
  const cost = getRegionTravelActionCost(
    input.travel.currentRegion,
    targetRegion,
    input.travel,
    input.cultivator.qiPath.tierIndex,
    useVoidTalisman,
  );
  if (cost > input.calendar.actionsRemaining) {
    const fail = structuredClone(input);
    fail.lastEventMessage = `Need ${cost} Action(s) to travel to ${targetRegion}.`;
    return fail;
  }

  const next = structuredClone(input);
  next.calendar.actionsRemaining -= cost;
  next.travel.currentRegion = targetRegion;
  const regName = WORLD_REGIONS.find((r) => r.id === targetRegion)?.name ?? targetRegion;

  if (rng() < 0.4) {
    const kinds: RoadEncounterKind[] = ['hidden_cave', 'wounded_elder', 'bandit_ambush', 'wandering_master'];
    const kind = kinds[Math.floor(rng() * kinds.length) % kinds.length];
    next.travel.activeEncounter = buildRoadEncounter(targetRegion, kind, next.calendar.year);
    next.lastEventMessage = `Arrived in ${regName} — Road Encounter: ${next.travel.activeEncounter.title}!`;
  } else {
    next.travel.activeEncounter = null;
    next.lastEventMessage = `Traveled to ${regName}${cost === 0 ? ' (Instant)' : ` (-${cost} Action)`}.`;
  }
  addHistory(next, 'travel', `Traveled to ${regName}${useVoidTalisman ? ' via Void-Step Talisman' : ''}.`);
  return next;
}

export function resolveRoadEncounter(
  input: GameState,
  choice: 'primary' | 'secondary' | 'tertiary',
): GameState {
  const enc = input.travel.activeEncounter;
  if (!enc) return input;
  const next = structuredClone(input);
  next.travel.activeEncounter = null;

  if (enc.kind === 'hidden_cave') {
    next.cultivator.spiritStones += 260;
    next.cultivator.qiReserve += 280;
    next.cultivator.inventory.herb_qi_1000yr = (next.cultivator.inventory.herb_qi_1000yr ?? 0) + 1;
    next.lastEventMessage = 'Explored Cliffside Hidden Cave (+260 Stones, +280 Qi, +1x 1,000-Yr Herb)!';
  } else if (enc.kind === 'wounded_elder') {
    if (choice === 'primary') {
      next.cultivator.karma = clamp(next.cultivator.karma + 10, -100, 100);
      next.cultivator.qiReserve += 350;
      next.cultivator.contribution += 80;
      next.lastEventMessage = 'Healed the Mysterious Elder (+10 Karma, +350 Qi, +80 Contrib, hidden favor earned).';
    } else {
      next.cultivator.karma = clamp(next.cultivator.karma - 10, -100, 100);
      next.cultivator.spiritStones += 420;
      next.cultivator.heartDemons = clamp(next.cultivator.heartDemons + 4, 0, 100);
      next.lastEventMessage = 'Looted the Elder (+420 Stones, -10 Karma, Blood Feud seeded).';
    }
  } else if (enc.kind === 'bandit_ambush') {
    if (choice === 'primary') {
      const discipleCP = next.disciples.filter((d) => !d.isNemesis).reduce((s, d) => s + d.combatPower, 0);
      const mountBonus = next.travel.mountTier === 'Heaven' ? 350 : next.travel.mountTier === 'Earth' ? 200 : next.travel.mountTier === 'Mortal' ? 100 : 0;
      if (calcCombatRating(next) + discipleCP + mountBonus >= enc.enemyCP) {
        next.cultivator.spiritStones += 220;
        next.lastEventMessage = 'Crushed the bandit ambush (+220 Stones)!';
      } else {
        next.cultivator.spiritStones = Math.max(0, next.cultivator.spiritStones - 90);
        next.lastEventMessage = 'Ambush overwhelmed you (-90 Stones lost).';
      }
    } else if (choice === 'secondary') {
      const toll = Math.min(80, next.cultivator.spiritStones);
      next.cultivator.spiritStones -= toll;
      next.lastEventMessage = `Paid bandit toll (${toll} Stones) and passed safely.`;
    } else {
      if (next.legacy.champions.length > 0 || calcCombatRating(next) >= 2500) {
        next.lastEventMessage = 'Your Heavenly renown terrified the raiders into fleeing!';
      } else {
        const toll = Math.min(100, next.cultivator.spiritStones);
        next.cultivator.spiritStones -= toll;
        next.lastEventMessage = `Intimidation failed! Lost ${toll} Stones fleeing the raiders.`;
      }
    }
  } else if (enc.kind === 'wandering_master') {
    if (choice === 'primary') {
      next.cultivator.masterSkill = clamp(next.cultivator.masterSkill + 8, 0, 100);
      next.cultivator.qiReserve += 240;
      next.lastEventMessage = 'Sparred with the Wandering Sword Saint (+8 Master Skill, +240 Qi)!';
    } else if (choice === 'secondary') {
      if (next.cultivator.spiritStones >= enc.relicPrice) {
        next.cultivator.spiritStones -= enc.relicPrice;
        next.cultivator.spiritStones += 240;
        next.lastEventMessage = 'Bought the discounted relic and appraised it for +120 net Spirit Stones!';
      } else {
        next.lastEventMessage = 'Could not afford the Mystery Peddler relic.';
      }
    } else {
      return recruitDirectDisciple(next, 'road', enc.prodigyName);
    }
  }

  return next;
}
