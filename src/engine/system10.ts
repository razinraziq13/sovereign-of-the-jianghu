import { crossingsState, isCrossingPort, NINE_STARS } from './crossings';
import { closePersonalRelationships } from './people';
import { FIRST_DOMAIN, newProvince } from './province';
import { SEASONS } from './data';
import { clamp } from './formulas';
import { calcControlledRegionsCount } from './system9';
import type {
  AscendedElder,
  DaoLawId,
  GameState,
  GazetteEntry,
  HistoryEntry,
  LowerRealmCharter,
  RivalImmortalKing,
  UpperDomainId,
  UpperFactionMode,
  UpperRealmStage,
  UpperRealmState,
} from './types';

export const ASCENSION_ALTAR_COST = 50000;

export const DAO_LAW_LIST: Array<{ id: DaoLawId; label: string; hanzi: string; bonus: string }> = [
  { id: 'sword', label: 'Sword Dao', hanzi: '剑道', bonus: 'Boosts burst duel power.' },
  { id: 'space', label: 'Space Dao', hanzi: '空道', bonus: 'Aids void crossings & ambushes.' },
  { id: 'time', label: 'Time Dao', hanzi: '时道', bonus: 'Accelerates Immortal Qi flow.' },
  { id: 'flame', label: 'Flame Dao', hanzi: '火道', bonus: 'Enhances Immortal Alchemy & forging.' },
  { id: 'karma', label: 'Karma Dao', hanzi: '因果', bonus: 'Amplifies Incense Faith harvests.' },
  { id: 'chaos', label: 'Chaos Dao', hanzi: '混沌', bonus: 'Supreme sovereign combat mastery.' },
];

export const UPPER_DOMAINS: Array<{
  id: UpperDomainId;
  name: string;
  hanzi: string;
  role: string;
  resources: string;
}> = [
  {
    id: 'azure_cloud_lower_heavens',
    name: 'Azure Cloud Lower Heavens',
    hanzi: '青云下仙域',
    role: 'Entry domain for newly ascended Loose Immortals & Ascension Pool reunions.',
    resources: 'Ascension Pool, Starter Immortal Markets, Mortal Overseer Halls',
  },
  {
    id: 'nine_stars_immortal_continent',
    name: 'Nine-Stars Immortal Continent',
    hanzi: '九星仙陆',
    role: 'Core arena of Immortal Clans & Super-Sects.',
    resources: 'Star-Core Mines (+Crystals), Chaos Herb Gardens, Immortal Auctions',
  },
  {
    id: 'chaos_void_demon_abyss',
    name: 'Chaos Void & Demon Abyss',
    hanzi: '混沌魔渊',
    role: 'High-risk frontier for endgame expeditions and Chaos Dao insights.',
    resources: 'Immortal Secret Realms, Chaos Beasts, Void Artifacts (+Dao)',
  },
  {
    id: 'supreme_heavenly_court',
    name: 'Supreme Heavenly Court',
    hanzi: '九重天庭',
    role: 'Apex seat of Immortal Emperors and Lower-Realm ownership charters.',
    resources: 'Realm-Ownership Registry, Heavenly Law Stele, Emperor Throne',
  },
];

export interface UpperRealmTierDef {
  tier: number;
  name: string;
  hanzi: string;
  qiReq: number;
  minLawLevel: number;
  minLawsCount: number;
  baseCP: number;
}

export const UPPER_REALMS: UpperRealmTierDef[] = [
  { tier: 8, name: 'True Immortal', hanzi: '真仙', qiReq: 50_000_000, minLawLevel: 1, minLawsCount: 1, baseCP: 1_500_000 },
  { tier: 9, name: 'Heaven Immortal', hanzi: '天仙', qiReq: 250_000_000, minLawLevel: 3, minLawsCount: 1, baseCP: 6_000_000 },
  { tier: 10, name: 'Golden Immortal', hanzi: '金仙', qiReq: 1_200_000_000, minLawLevel: 5, minLawsCount: 1, baseCP: 25_000_000 },
  { tier: 11, name: 'Immortal King', hanzi: '仙王', qiReq: 6_000_000_000, minLawLevel: 7, minLawsCount: 2, baseCP: 120_000_000 },
  { tier: 12, name: 'Immortal Emperor', hanzi: '仙帝', qiReq: 30_000_000_000, minLawLevel: 10, minLawsCount: 1, baseCP: 600_000_000 },
];

export function getUpperRealmDef(tier: number): UpperRealmTierDef {
  return UPPER_REALMS.find((r) => r.tier === tier) ?? UPPER_REALMS[0];
}

function addHistory(state: GameState, summary: string): void {
  const entry: HistoryEntry = {
    id: `${state.calendar.year}-${state.calendar.seasonIndex}-${Math.random().toString(36).slice(2, 8)}`,
    year: state.calendar.year,
    season: SEASONS[state.calendar.seasonIndex],
    age: state.cultivator.age,
    category: 'upper_realm',
    summary,
    faction: state.upperRealm.unlocked ? state.upperRealm.factionName : state.stronghold.orgName ?? undefined,
  };
  state.historyBook = [entry, ...state.historyBook].slice(0, 200);
}

function addGazette(state: GameState, headline: string): void {
  const entry: GazetteEntry = {
    id: `gz_${state.calendar.year}_${state.calendar.seasonIndex}_${Math.random().toString(36).slice(2, 7)}`,
    year: state.calendar.year,
    season: SEASONS[state.calendar.seasonIndex],
    region: 'central',
    kind: 'upper_realm',
    headline,
  };
  state.gazette = [entry, ...state.gazette].slice(0, 120);
}

export function calcLowerRealmFaith(charter: LowerRealmCharter): number {
  const raw =
    charter.controlledRegions * 120 +
    charter.vassalCount * 80 +
    charter.ancestralPrestige * 15;
  return charter.underProxyAttackBy ? Math.round(raw * 0.5) : raw;
}

export function createInitialUpperRealm(): UpperRealmState {
  const charters: LowerRealmCharter[] = [
    {
      id: 'canglan',
      name: 'Canglan Realm',
      hanzi: '沧澜界',
      ownedByPlayer: false,
      heirName: '',
      controlledRegions: 0,
      vassalCount: 0,
      ancestralPrestige: 0,
      faithPerSeason: 0,
      underProxyAttackBy: null,
      activeDirective: null,
      whisperUsedThisYear: false,
      relicUsedThisSeason: false,
      bloodlineBlessingYears: 0,
      ownerKingId: null,
    },
    {
      id: 'azure_sea',
      name: 'Azure Sea Realm',
      hanzi: '沧海界',
      ownedByPlayer: false,
      heirName: 'Tide Regent',
      controlledRegions: 3,
      vassalCount: 6,
      ancestralPrestige: 8,
      faithPerSeason: 960,
      underProxyAttackBy: null,
      activeDirective: null,
      whisperUsedThisYear: false,
      relicUsedThisSeason: false,
      bloodlineBlessingYears: 0,
      ownerKingId: 'king_azure_tide',
    },
    {
      id: 'iron_blood',
      name: 'Iron-Blood Realm',
      hanzi: '铁血界',
      ownedByPlayer: false,
      heirName: 'Marshal Tie',
      controlledRegions: 4,
      vassalCount: 7,
      ancestralPrestige: 9,
      faithPerSeason: 1175,
      underProxyAttackBy: null,
      activeDirective: null,
      whisperUsedThisYear: false,
      relicUsedThisSeason: false,
      bloodlineBlessingYears: 0,
      ownerKingId: 'king_iron_blood',
    },
    {
      id: 'thousand_venom',
      name: 'Thousand-Venom Realm',
      hanzi: '万毒界',
      ownedByPlayer: false,
      heirName: 'Viper Matriarch',
      controlledRegions: 3,
      vassalCount: 5,
      ancestralPrestige: 7,
      faithPerSeason: 865,
      underProxyAttackBy: null,
      activeDirective: null,
      whisperUsedThisYear: false,
      relicUsedThisSeason: false,
      bloodlineBlessingYears: 0,
      ownerKingId: 'king_mo',
    },
    {
      id: 'void_sword',
      name: 'Void-Sword Realm',
      hanzi: '虚剑界',
      ownedByPlayer: false,
      heirName: 'Sword Envoy',
      controlledRegions: 4,
      vassalCount: 8,
      ancestralPrestige: 12,
      faithPerSeason: 1300,
      underProxyAttackBy: null,
      activeDirective: null,
      whisperUsedThisYear: false,
      relicUsedThisSeason: false,
      bloodlineBlessingYears: 0,
      ownerKingId: 'king_void_sword',
    },
  ];

  const rivalKings: RivalImmortalKing[] = [
    {
      id: 'king_mo',
      name: 'Immortal King Mo',
      title: 'Lord of Thousand-Venom',
      charterId: 'thousand_venom',
      combatPower: 4_800_000,
      defeated: false,
      lastAction: 'Observing Canglan Faith flows.',
    },
    {
      id: 'king_azure_tide',
      name: 'Immortal King Ao',
      title: 'Sovereign of Azure Sea',
      charterId: 'azure_sea',
      combatPower: 9_500_000,
      defeated: false,
      lastAction: 'Fortifying coastal star-arrays.',
    },
    {
      id: 'king_iron_blood',
      name: 'Immortal King Tie',
      title: 'Warlord of Iron-Blood',
      charterId: 'iron_blood',
      combatPower: 28_000_000,
      defeated: false,
      lastAction: 'Drilling Golden Immortal legions.',
    },
    {
      id: 'king_void_sword',
      name: 'Emperor-Designate Xuan',
      title: 'Master of Void-Sword',
      charterId: 'void_sword',
      combatPower: 140_000_000,
      defeated: false,
      lastAction: 'Contesting Supreme Court charters.',
    },
  ];

  return {
    unlocked: false,
    altarBuilt: false,
    ascendedSpouseId: null,
    spiritBeast: 'Azure Qilin Cub',
    emergencyEdictsRemaining: 0,
    domain: 'azure_cloud_lower_heavens',
    immortalRealm: 8,
    immortalStage: 'Early',
    immortalQi: 0,
    immortalCrystals: 0,
    incenseFaith: 0,
    daoLaws: { sword: 1, space: 0, time: 0, flame: 0, karma: 0, chaos: 0 },
    daoBoostSeasons: 0,
    backlashYears: 0,
    avatarCooldownYears: 0,
    factionMode: 'loose',
    factionName: 'Loose Immortal',
    ascendedReunions: [],
    ownedLowerRealms: charters,
    rivalKings,
  };
}

export function handDownAscendedLife(state: GameState, name: string) {
  closePersonalRelationships(state);
  if (!state.upperRealm.unlocked) return;
  const archive = state.legacy.ascendedAncestors ??= [];
  archive.push({
    name, year: state.calendar.year, realm: upperRealmLabel(state.upperRealm), upperRealm: state.upperRealm,
  });
  state.upperRealm = createInitialUpperRealm();
}

function setCanglanHoldings(state: GameState, heirName: string, preserveEstate: boolean) {
  const ur = state.upperRealm;
  const charter = ur.ownedLowerRealms.find(entry => entry.id === 'canglan');
  const regions = calcControlledRegionsCount(state);
  ur.canglanOwnershipVerified = true;
  if (!charter) return;
  const vassals = (state.rivals ?? []).filter(rival => rival.vassalized).length +
    (state.worldOrgs ?? []).filter(org => org.active && org.vassalOfId === 'player').length;
  if (preserveEstate && regions > 0) {
    if (vassals === 0 && charter.controlledRegions === regions && charter.vassalCount === 1) {
      charter.vassalCount = 0;
      charter.faithPerSeason = Math.round(calcLowerRealmFaith(charter) * (1 + ur.daoLaws.karma * 0.08));
    }
    return;
  }
  charter.ownedByPlayer = regions > 0;
  charter.heirName = regions > 0 ? heirName : '';
  charter.controlledRegions = regions;
  charter.vassalCount = vassals;
  charter.ancestralPrestige = regions > 0 ? state.stronghold.rank * 2 + state.legacy.champions.length * 4 : 0;
  if (!charter.ownedByPlayer) charter.underProxyAttackBy = null;
  charter.faithPerSeason = calcLowerRealmFaith(charter);
}

export function repairAscendedSave(state: GameState) {
  if (!state.upperRealm.unlocked) return;
  if (state.cultivator.qiPath.tierIndex < 6) {
    handDownAscendedLife(state, 'Previous ascendant');
  } else if (!state.upperRealm.canglanOwnershipVerified) {
    setCanglanHoldings(state, '', true);
  }
}

export function trueImmortalStage(ur: UpperRealmState): number {
  return ur.trueImmortalStage ?? ({ Early: 1, Mid: 4, Late: 7, Apex: 10 })[ur.immortalStage];
}

export function upperRealmLabel(ur: UpperRealmState): string {
  const name = getUpperRealmDef(ur.immortalRealm).name;
  return ur.immortalRealm === 8 ? `${name} ${trueImmortalStage(ur)}` : `${name} · ${ur.immortalStage}`;
}

export function upperBreakthroughCost(ur: UpperRealmState): number {
  const cost = getUpperRealmDef(ur.immortalRealm).qiReq;
  return ur.immortalRealm === 8 && trueImmortalStage(ur) < 10 ? Math.ceil(cost / 3) : cost;
}

export function calcUpperCombatPower(state: GameState): number {
  const ur = state.upperRealm;
  const def = getUpperRealmDef(ur.immortalRealm);
  const stageMult =
    ur.immortalRealm === 8 ? 1 + (trueImmortalStage(ur) - 1) / 10 :
    ur.immortalStage === 'Early' ? 1.0 : ur.immortalStage === 'Mid' ? 1.25 : ur.immortalStage === 'Late' ? 1.55 : 2.0;
  const totalLawLv = Object.values(ur.daoLaws).reduce((s, v) => s + v, 0);
  const elderCP = ur.ascendedReunions.reduce((s, e) => s + e.combatPower, 0);
  return Math.round(def.baseCP * stageMult * (1 + totalLawLv * 0.08 + ur.daoLaws.sword * 0.05) + elderCP);
}

// ==================== PRE-ASCENSION BRIDGE ====================

export function buildAscensionAltar(input: GameState): GameState {
  const next = structuredClone(input);
  if (next.upperRealm.altarBuilt) return input;
  if (next.cultivator.qiPath.tierIndex < 6) {
    next.lastEventMessage = 'Reach Immortal Ascension (Realm 7) to construct the Ascension Altar.';
    return next;
  }
  if (next.stronghold.vaultStones < ASCENSION_ALTAR_COST) {
    next.lastEventMessage = `Need ${ASCENSION_ALTAR_COST.toLocaleString()} Org Vault Stones to build the Lv.5 Ascension Altar.`;
    return next;
  }
  next.stronghold.vaultStones -= ASCENSION_ALTAR_COST;
  next.upperRealm.altarBuilt = true;
  addHistory(next, 'Constructed the Lv.5 Ascension Altar (飞升祭坛), anchoring the bridge to the Upper Immortal Realm.');
  addGazette(next, `${next.stronghold.orgName ?? next.cultivator.name} completed the Lv.5 Ascension Altar!`);
  next.lastEventMessage = 'Ascension Altar built. Three Emergency Edicts are ready for your departure.';
  return next;
}

export function shatterVoidAndAscend(
  input: GameState,
  spouseId: string | null,
  spiritBeast: string,
  heirName: string,
): GameState {
  const next = structuredClone(input);
  if (next.upperRealm.unlocked) return input;
  if (!next.cultivator.alive || next.cultivator.qiPath.tierIndex !== 6 ||
      next.cultivator.qiPath.subRealm !== 10 || !next.cultivator.qiPath.mastered) {
    next.lastEventMessage = 'The Heavenly Gate requires final mastery at Immortal Ascension 10.';
    return next;
  }

  const ur = next.upperRealm;
  ur.unlocked = true;
  ur.ascendedSpouseId = spouseId;
  ur.spiritBeast = spiritBeast.trim() || 'Azure Qilin Cub';
  ur.emergencyEdictsRemaining = ur.altarBuilt ? 3 : 0;
  ur.domain = FIRST_DOMAIN;
  ur.province = newProvince(next);
  ur.trueImmortalStage = 1;
  ur.immortalRealm = 8;
  ur.immortalStage = 'Early';
  ur.immortalQi = 5_000_000;
  ur.immortalCrystals = 250;
  ur.incenseFaith = 600;
  ur.daoLaws.sword = Math.max(1, ur.daoLaws.sword);

  const canglan = ur.ownedLowerRealms.find((r) => r.id === 'canglan');
  const successor = heirName.trim() || next.relationships.heirs[0]?.name || 'Designated Heir';
  setCanglanHoldings(next, successor, false);
  const departure = canglan?.ownedByPlayer
    ? `leaving ${successor} in charge of their Canglan holdings`
    : 'as an unaffiliated cultivator';

  next.cultivator.isEternal = true;
  addHistory(
    next,
    `Shattered the Void into the Upper Immortal Realm (True Immortal 1) with ${ur.spiritBeast}, ${departure}.`,
  );
  addGazette(next, `${next.cultivator.name} shattered the sky and ascended to the Azure Cloud Lower Heavens!`);
  next.lastEventMessage = 'Ascended to the Upper Immortal Realm! (+250 Immortal Crystals, +600 Faith)';
  return next;
}

// ==================== UPPER REALM PATH & ECONOMY ====================

export function travelUpperDomain(input: GameState, domain: UpperDomainId): GameState {
  const crossings = crossingsState(input);
  const current = input.upperRealm.domain;
  if (!input.upperRealm.unlocked || !input.cultivator.alive || crossings.voyage || current === domain) return input;
  const destination = UPPER_DOMAINS.find((entry) => entry.id === domain);
  if (!destination || (isCrossingPort(domain) && domain !== crossings.port)) return input;
  const next = structuredClone(input);
  next.upperRealm.crossings ??= crossings;
  next.upperRealm.domain = domain;
  const name = destination.name;
  next.lastEventMessage = `Arrived at ${name}.`;
  return next;
}

export function cultivateUpperRealm(input: GameState, lawId: DaoLawId): GameState {
  if (!input.upperRealm.unlocked || !input.cultivator.alive || input.calendar.actionsRemaining <= 0) return input;
  const next = structuredClone(input);
  next.calendar.actionsRemaining -= 1;
  const ur = next.upperRealm;
  const def = getUpperRealmDef(ur.immortalRealm);
  const backlashMult = ur.backlashYears > 0 ? 0.9 : 1.0;
  const timeBonus = 1 + ur.daoLaws.time * 0.12;
  const domainQiMult = ur.crossings?.voyage ? 1 : ur.domain === 'chaos_void_demon_abyss' ? 1.35 : ur.domain === NINE_STARS ? 1.2 : 1.0;
  const sanctuaryBonus = !ur.crossings?.voyage && ur.domain === FIRST_DOMAIN && ur.province?.residence === 'sanctuary' ? 1.2 : 1;
  const qiGain = Math.round(def.qiReq * 0.28 * timeBonus * domainQiMult * backlashMult * sanctuaryBonus);
  ur.immortalQi += qiGain;

  const lawGain = ur.daoBoostSeasons > 0 ? 2 : 1;
  if (ur.daoLaws[lawId] < 10) {
    ur.daoLaws[lawId] = clamp(ur.daoLaws[lawId] + (lawGain > 1 ? 1 : 1), 0, 10);
    if (ur.daoBoostSeasons > 0 && ur.daoLaws[lawId] < 10) {
      ur.daoLaws[lawId] = clamp(ur.daoLaws[lawId] + 1, 0, 10);
    }
  }

  next.lastEventMessage = `Cultivated ${lawId.toUpperCase()} Dao: +${(qiGain / 1_000_000).toFixed(1)}M Qi (Law Lv.${ur.daoLaws[lawId]}).`;
  return next;
}

export function mineImmortalCrystals(input: GameState): GameState {
  if (!input.upperRealm.unlocked || !input.cultivator.alive || input.upperRealm.crossings?.voyage ||
      input.calendar.actionsRemaining <= 0) return input;
  const next = structuredClone(input);
  const ur = next.upperRealm;
  next.calendar.actionsRemaining -= 1;
  let crystals = 40;
  if (ur.domain === 'nine_stars_immortal_continent') crystals = 90 + ur.daoLaws.flame * 12;
  if (ur.domain === 'chaos_void_demon_abyss') crystals = 110 + ur.daoLaws.chaos * 15;
  ur.immortalCrystals += crystals;
  next.lastEventMessage = `Mined ${crystals} Immortal Crystals.`;
  return next;
}

export function issueEmergencyEdict(input: GameState, realmId: string): GameState {
  if (!input.upperRealm.unlocked || !input.cultivator.alive || input.upperRealm.emergencyEdictsRemaining <= 0) return input;
  const target = input.upperRealm.ownedLowerRealms.find(charter => charter.id === realmId);
  if (!target?.ownedByPlayer || !target.underProxyAttackBy) return input;
  const next = structuredClone(input);
  const charter = next.upperRealm.ownedLowerRealms.find(entry => entry.id === realmId)!;
  next.upperRealm.emergencyEdictsRemaining -= 1;
  charter.underProxyAttackBy = null;
  charter.faithPerSeason = Math.round(calcLowerRealmFaith(charter) * (1 + next.upperRealm.daoLaws.karma * 0.08));
  next.lastEventMessage = `An Emergency Edict repelled the proxy attack on ${charter.name} and restored its Faith income.`;
  addHistory(next, next.lastEventMessage);
  addGazette(next, next.lastEventMessage);
  return next;
}

export function attemptUpperBreakthrough(input: GameState): GameState {
  if (!input.upperRealm.unlocked || !input.cultivator.alive) return input;
  const next = structuredClone(input);
  const ur = next.upperRealm;
  const def = getUpperRealmDef(ur.immortalRealm);

  if (ur.immortalRealm === 12 && ur.immortalStage === 'Apex') {
    next.lastEventMessage = 'Already stands at Eternal Immortal Emperor!';
    return next;
  }

  const stageOrder: UpperRealmStage[] = ['Early', 'Mid', 'Late', 'Apex'];
  const cost = upperBreakthroughCost(ur);
  if (ur.immortalQi < cost) {
    next.lastEventMessage = `Need ${(cost / 1_000_000).toFixed(1)}M Immortal Qi (have ${(ur.immortalQi / 1_000_000).toFixed(1)}M).`;
    return next;
  }

  const qualifyingLaws = Object.values(ur.daoLaws).filter((v) => v >= def.minLawLevel).length;
  if (qualifyingLaws < def.minLawsCount) {
    next.lastEventMessage = `Need ${def.minLawsCount} Dao Law(s) at Lv.${def.minLawLevel}+ for ${def.name} breakthrough.`;
    return next;
  }

  ur.immortalQi -= cost;
  if (ur.immortalRealm === 8 && trueImmortalStage(ur) < 10) {
    ur.trueImmortalStage = trueImmortalStage(ur) + 1;
  } else if (ur.immortalRealm === 8) {
    ur.immortalRealm = 9;
    ur.immortalStage = 'Early';
  } else if (ur.immortalRealm < 12) {
    if (ur.immortalStage === 'Early') ur.immortalStage = 'Mid';
    else if (ur.immortalStage === 'Mid') ur.immortalStage = 'Late';
    else {
      ur.immortalRealm += 1;
      ur.immortalStage = 'Early';
    }
  } else {
    const idx = stageOrder.indexOf(ur.immortalStage);
    ur.immortalStage = stageOrder[Math.min(stageOrder.length - 1, idx + 1)];
  }

  addHistory(next, `Reached ${upperRealmLabel(ur)} in the Upper Immortal Realm.`);
  next.lastEventMessage = `Breakthrough! Reached ${upperRealmLabel(ur)}.`;
  return next;
}

export function convertFaithToCrystals(input: GameState, faithAmount = 100): GameState {
  if (!input.upperRealm.unlocked) return input;
  const next = structuredClone(input);
  const spend = Math.max(100, Math.floor(faithAmount / 100) * 100);
  if (next.upperRealm.incenseFaith < spend) {
    next.lastEventMessage = `Need at least ${spend} Incense Faith to convert.`;
    return next;
  }
  const gained = Math.floor(spend / 10);
  next.upperRealm.incenseFaith -= spend;
  next.upperRealm.immortalCrystals += gained;
  next.lastEventMessage = `Refined ${spend} Incense Faith into ${gained} Immortal Crystals.`;
  return next;
}

export function burnFaithForDao(input: GameState): GameState {
  if (!input.upperRealm.unlocked) return input;
  const next = structuredClone(input);
  if (next.upperRealm.incenseFaith < 200) {
    next.lastEventMessage = 'Need 200 Incense Faith to burn for Dao Comprehension.';
    return next;
  }
  next.upperRealm.incenseFaith -= 200;
  next.upperRealm.daoBoostSeasons += 2;
  next.cultivator.heartDemons = clamp(next.cultivator.heartDemons - 15, 0, 100);
  next.lastEventMessage = 'Burned 200 Faith: +25% Dao Comprehension (2 seasons) & -15 Heart Demons.';
  return next;
}

export function setUpperFactionMode(
  input: GameState,
  mode: UpperFactionMode,
  name?: string,
): GameState {
  const next = structuredClone(input);
  if (!next.upperRealm.unlocked) return input;
  if (mode === 'immortal_dynasty' && next.upperRealm.immortalRealm < 10) {
    next.lastEventMessage = 'Founding an Immortal Dynasty requires Golden Immortal (Tier 10+).';
    return next;
  }
  next.upperRealm.factionMode = mode;
  next.upperRealm.factionName =
    name?.trim() ||
    (mode === 'immortal_dynasty'
      ? `${next.cultivator.name} Immortal Dynasty`
      : mode === 'super_sect'
        ? 'Nine-Stars Sword Sect'
        : 'Loose Immortal');
  next.lastEventMessage = `Upper-Realm Status: ${next.upperRealm.factionName}.`;
  return next;
}

// ==================== CROSS-REALM MIRROR ACTIONS ====================

export function sendImmortalWhisper(
  input: GameState,
  realmId: string,
  directive: 'expand' | 'fortify' | 'alliance',
): GameState {
  const next = structuredClone(input);
  const c = next.upperRealm.ownedLowerRealms.find((r) => r.id === realmId && r.ownedByPlayer);
  if (!c) return input;
  if (c.whisperUsedThisYear) {
    next.lastEventMessage = `Already sent an Immortal Whisper to ${c.name} this year.`;
    return next;
  }
  if (next.upperRealm.immortalCrystals < 20) {
    next.lastEventMessage = 'Need 20 Immortal Crystals to send an Immortal Whisper.';
    return next;
  }
  next.upperRealm.immortalCrystals -= 20;
  c.whisperUsedThisYear = true;
  c.activeDirective = directive;
  if (directive === 'expand') c.controlledRegions = Math.min(5, c.controlledRegions + 1);
  else if (directive === 'fortify') c.ancestralPrestige += 2;
  else c.vassalCount += 1;
  c.faithPerSeason = calcLowerRealmFaith(c);
  addHistory(next, `Sent Immortal Whisper to ${c.heirName} in ${c.name}: ${directive.toUpperCase()}.`);
  next.lastEventMessage = `Whisper delivered to ${c.name}: ${directive.toUpperCase()}!`;
  return next;
}

export function bestowLowerRelic(
  input: GameState,
  realmId: string,
  tier: 'heaven' | 'immortal',
): GameState {
  const next = structuredClone(input);
  const c = next.upperRealm.ownedLowerRealms.find((r) => r.id === realmId && r.ownedByPlayer);
  if (!c) return input;
  if (c.relicUsedThisSeason) {
    next.lastEventMessage = `Already bestowed a relic upon ${c.name} this season.`;
    return next;
  }
  const cost = tier === 'immortal' ? 300 : 80;
  if (next.upperRealm.immortalCrystals < cost) {
    next.lastEventMessage = `Need ${cost} Immortal Crystals to bestow a ${tier} relic.`;
    return next;
  }
  next.upperRealm.immortalCrystals -= cost;
  c.relicUsedThisSeason = true;
  c.vassalCount += tier === 'immortal' ? 2 : 1;
  c.ancestralPrestige += tier === 'immortal' ? 4 : 2;
  if (tier === 'immortal' && c.underProxyAttackBy) {
    c.underProxyAttackBy = null;
  }
  c.faithPerSeason = calcLowerRealmFaith(c);
  addHistory(next, `Bestowed a ${tier.toUpperCase()} relic onto ${c.name}'s Ascension Altar.`);
  next.lastEventMessage = `Bestowed ${tier} relic to ${c.name}! Faith/szn: ${c.faithPerSeason}.`;
  return next;
}

export function blessLowerBloodline(input: GameState, realmId: string): GameState {
  const next = structuredClone(input);
  const c = next.upperRealm.ownedLowerRealms.find((r) => r.id === realmId && r.ownedByPlayer);
  if (!c) return input;
  if (next.upperRealm.immortalCrystals < 250) {
    next.lastEventMessage = 'Need 250 Immortal Crystals to Bless Bloodline.';
    return next;
  }
  next.upperRealm.immortalCrystals -= 250;
  c.bloodlineBlessingYears = 5;
  c.ancestralPrestige += 3;
  c.faithPerSeason = calcLowerRealmFaith(c);
  addHistory(next, `Blessed the mortal bloodline in ${c.name} (+30% Spiritual Root mutation odds for 5 years).`);
  next.lastEventMessage = `Bloodline blessed in ${c.name} (+30% mutation odds for 5 years)!`;
  return next;
}

export function descendImmortalAvatar(input: GameState, realmId: string): GameState {
  const next = structuredClone(input);
  const ur = next.upperRealm;
  const c = ur.ownedLowerRealms.find((r) => r.id === realmId && r.ownedByPlayer);
  if (!ur.unlocked || !c) return input;
  if (ur.avatarCooldownYears > 0) {
    next.lastEventMessage = `Immortal Avatar on cooldown (${ur.avatarCooldownYears} yr remaining).`;
    return next;
  }
  if (ur.immortalCrystals < 1000) {
    next.lastEventMessage = 'Need 1,000 Immortal Crystals to descend an Immortal Avatar.';
    return next;
  }

  ur.immortalCrystals -= 1000;
  ur.avatarCooldownYears = 5;
  ur.backlashYears = 2;
  c.underProxyAttackBy = null;
  c.controlledRegions = Math.min(5, c.controlledRegions + 1);
  c.vassalCount += 2;
  c.ancestralPrestige += 6;
  c.faithPerSeason = calcLowerRealmFaith(c);
  addHistory(next, `Descended an Immortal Avatar into ${c.name}, crushing invading armies (Heavenly Law Backlash: -10% Qi for 2 yrs).`);
  addGazette(next, `A golden Immortal Avatar descended above ${c.name}, vaporizing rival proxy legions!`);
  next.lastEventMessage = `Avatar rescued ${c.name}! Backlash: -10% Upper Qi for 2 yrs.`;
  return next;
}

// ==================== ASCENDED REUNIONS & PROXY WARS ====================

export function triggerAscendedReunion(input: GameState): GameState {
  if (!input.upperRealm.unlocked) return input;
  const next = structuredClone(input);
  const ur = next.upperRealm;
  const alreadyIds = new Set(ur.ascendedReunions.map((a) => a.id));

  const disc = next.disciples.find((d) => !d.isNemesis && !alreadyIds.has(d.npcId));
  const heir = next.relationships.heirs.find((h) => !alreadyIds.has(h.id));
  const elder: AscendedElder = disc
    ? {
        id: disc.npcId,
        name: disc.name,
        role: 'Disciple',
        portraitPath: disc.portraitPath,
        combatPower: 1_500_000 + disc.combatPower * 500,
        inheritedArts: [...disc.inheritedArts],
        ascendedYear: next.calendar.year,
      }
    : heir
      ? {
          id: heir.id,
          name: heir.name,
          role: 'Heir',
          portraitPath: 'assets/portraits/male_youth_unmarked.jpg',
          combatPower: 1_600_000 + heir.combatPower * 400,
          inheritedArts: next.legacy.lineageArts.map((a) => a.name).slice(0, 2),
          ascendedYear: next.calendar.year,
        }
      : {
          id: `asc_${next.calendar.year}_${ur.ascendedReunions.length + 1}`,
          name: `Lineage Elder ${ur.ascendedReunions.length + 1}`,
          role: 'Spouse',
          portraitPath: 'assets/portraits/female_youth_unmarked.jpg',
          combatPower: 1_500_000,
          inheritedArts: next.legacy.lineageArts.map((a) => a.name).slice(0, 1),
          ascendedYear: next.calendar.year,
        };

  ur.ascendedReunions.push(elder);
  addHistory(next, `ASCENDED REUNION: ${elder.role} ${elder.name} rose from the Azure Cloud Ascension Pool as a True Immortal Elder!`);
  addGazette(next, `${elder.name} ascended from Canglan and reunited with ${next.cultivator.name}!`);
  next.lastEventMessage = `${elder.name} ascended at the Azure Cloud Pool and rejoined your faction!`;
  return next;
}

export function challengeImmortalKing(input: GameState, kingId: string): GameState {
  if (!input.upperRealm.unlocked) return input;
  const next = structuredClone(input);
  const king = next.upperRealm.rivalKings.find((k) => k.id === kingId && !k.defeated);
  if (!king) return input;

  const myCP = calcUpperCombatPower(next);
  if (myCP >= king.combatPower) {
    king.defeated = true;
    king.lastAction = 'Overthrown; charter seized.';
    next.upperRealm.immortalCrystals += 1200;
    const seizedCharter = next.upperRealm.ownedLowerRealms.find((r) => r.id === king.charterId);
    if (seizedCharter) {
      seizedCharter.ownedByPlayer = true;
      seizedCharter.ownerKingId = null;
      seizedCharter.underProxyAttackBy = null;
      seizedCharter.faithPerSeason = calcLowerRealmFaith(seizedCharter);
    }
    const canglan = next.upperRealm.ownedLowerRealms.find((r) => r.id === 'canglan');
    if (canglan && canglan.underProxyAttackBy === king.id) {
      canglan.underProxyAttackBy = null;
      canglan.faithPerSeason = calcLowerRealmFaith(canglan);
    }
    addHistory(next, `Defeated ${king.name} and seized the charter of ${seizedCharter?.name ?? king.charterId} (+1,200 Crystals)!`);
    addGazette(next, `${next.cultivator.name} conquered ${king.name}'s Lower-Realm charter!`);
    next.lastEventMessage = `Victory over ${king.name}! Seized ${seizedCharter?.name} charter (+1,200 Crystals).`;
  } else {
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons + 5, 0, 100);
    next.lastEventMessage = `Repelled by ${king.name} (Your CP ${(myCP / 1_000_000).toFixed(1)}M vs ${(king.combatPower / 1_000_000).toFixed(1)}M).`;
  }
  return next;
}

export function tickUpperRealmSeason(state: GameState, isWinterClose: boolean): void {
  const ur = state.upperRealm;
  if (!ur.unlocked) return;

  if (ur.daoBoostSeasons > 0) ur.daoBoostSeasons -= 1;

  let seasonalFaith = 0;
  for (const charter of ur.ownedLowerRealms) {
    charter.relicUsedThisSeason = false;
    if (charter.ownedByPlayer) {
      const karmaMult = 1 + ur.daoLaws.karma * 0.08;
      charter.faithPerSeason = Math.round(calcLowerRealmFaith(charter) * karmaMult);
      seasonalFaith += charter.faithPerSeason;
    }
    if (isWinterClose) {
      charter.whisperUsedThisYear = false;
      if (charter.bloodlineBlessingYears > 0) charter.bloodlineBlessingYears -= 1;
    }
  }
  ur.incenseFaith += seasonalFaith;

  if (isWinterClose) {
    if (ur.avatarCooldownYears > 0) ur.avatarCooldownYears -= 1;
    if (ur.backlashYears > 0) ur.backlashYears -= 1;

    // Periodic rival Immortal King proxy attack against Canglan
    const canglan = ur.ownedLowerRealms.find((r) => r.id === 'canglan');
    const activeKing = ur.rivalKings.find((k) => !k.defeated);
    if (canglan?.ownedByPlayer && activeKing && !canglan.underProxyAttackBy && state.calendar.year % 3 === 0) {
      canglan.underProxyAttackBy = activeKing.id;
      activeKing.lastAction = 'Sponsoring proxy war inside Canglan.';
      canglan.faithPerSeason = calcLowerRealmFaith(canglan);
      addGazette(state, `${activeKing.name} dropped relics to rival sects in Canglan, cutting Incense Faith by 50%!`);
    }
  }
}
