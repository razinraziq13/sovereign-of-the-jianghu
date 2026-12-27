import { crossingsState } from './crossings';
import { newProvince } from './province';
import { COMPANIONS, FACTIONS_CONFIG } from './data';
import { getStarterSatchel } from './catalog';
import { createInitialOrgRoster } from './roster';
import { createInitialImperialCourt, createInitialTravelState } from './system9';
import { createInitialUpperRealm, repairAscendedSave } from './system10';
import { generateInitialWorldOrgs } from './world';
import type { GameState, RivalOrgState, SaveEnvelope } from './types';

export const SAVE_STORAGE_KEY = 'sotj_save_v1';

export function buildDefaultRivals(): RivalOrgState[] {
  return FACTIONS_CONFIG.rivalOrganizations.map((org) => ({
    orgId: org.id,
    power: 400 + org.regionTier * 350,
    treasury: 600 + org.regionTier * 400,
    spiritVeins: org.regionTier,
    attitude: org.alignment === 'righteous' ? 10 : org.alignment === 'demonic' ? -15 : 0,
    nonAggressionSeasons: 0,
    arrayDisabled: false,
    discordSeasons: 0,
    vassalized: false,
    tradePact: false,
    lastAction: 'Consolidating territory.',
  }));
}

export function hydrateV3State(raw: Record<string, unknown>): GameState {
  const s = raw as unknown as GameState;
  s.version = 3;
  if (s.cultivator.rootTier !== 'variant') s.cultivator.rootVariant = null;
  if (typeof s.cultivator.rumors !== 'number') {
    s.cultivator.rumors = 0;
  }
  if (typeof s.cultivator.governance !== 'number') {
    s.cultivator.governance = 15;
  }
  if (typeof s.cultivator.masterSkill !== 'number') {
    s.cultivator.masterSkill = 10;
  }
  if (!s.cultivator.equippedGear) {
    s.cultivator.equippedGear = { weapon: null, armor: null, accessory: null };
  }
  if (!Array.isArray(s.cultivator.satchel)) {
    s.cultivator.satchel = getStarterSatchel();
  }
  if (typeof s.stronghold.vaultStones !== 'number') {
    s.stronghold.vaultStones = s.stronghold.orgId ? 1500 : 0;
  }
  if (typeof s.stronghold.scholarlyMaster !== 'boolean') {
    s.stronghold.scholarlyMaster = false;
  }
  if (!Array.isArray(s.businesses)) {
    s.businesses = [];
  }
  if (!s.relationships) {
    s.relationships = {
      companions: COMPANIONS.map((c, idx) => ({
        id: c.id,
        affinity: 10,
        married: false,
        realmTier: 1,
        combatPower: 450 + idx * 120,
        bottlenecked: idx === 0 || idx === 3,
        pendingBreakthrough: false,
        equippedWeaponId: null,
        equippedArmorId: null,
        equippedManualIds: [],
      })),
      spouseId: null,
      marriageType: null,
      heirs: [],
    };
  } else {
    for (let i = 0; i < s.relationships.companions.length; i++) {
      const c = s.relationships.companions[i];
      if (typeof c.realmTier !== 'number') c.realmTier = 1;
      if (typeof c.combatPower !== 'number') c.combatPower = 450 + i * 120;
      if (typeof c.bottlenecked !== 'boolean') c.bottlenecked = i === 0 || i === 3;
      if (typeof c.pendingBreakthrough !== 'boolean') c.pendingBreakthrough = false;
      if (c.equippedWeaponId === undefined) c.equippedWeaponId = null;
      if (c.equippedArmorId === undefined) c.equippedArmorId = null;
      if (!Array.isArray(c.equippedManualIds)) c.equippedManualIds = [];
    }
    for (const h of s.relationships.heirs) {
      if (typeof h.combatPower !== 'number') h.combatPower = 120 + h.cultivationLevel * 60;
      if (h.equippedWeaponId === undefined) h.equippedWeaponId = null;
      if (h.equippedArmorId === undefined) h.equippedArmorId = null;
    }
  }
  if (!Array.isArray(s.rivals) || s.rivals.length === 0) {
    s.rivals = buildDefaultRivals();
  } else {
    for (const rv of s.rivals) {
      if (typeof rv.arrayDisabled !== 'boolean') rv.arrayDisabled = false;
      if (typeof rv.discordSeasons !== 'number') rv.discordSeasons = 0;
      if (typeof rv.vassalized !== 'boolean') rv.vassalized = false;
      if (typeof rv.tradePact !== 'boolean') rv.tradePact = false;
    }
  }
  if (!Array.isArray(s.worldOrgs) || s.worldOrgs.length === 0) {
    s.worldOrgs = generateInitialWorldOrgs();
  }
  if (!Array.isArray(s.gazette)) {
    s.gazette = [];
  }
  if (!s.orgRoster || !Array.isArray(s.orgRoster.coreNpcs)) {
    s.orgRoster = createInitialOrgRoster();
  }
  if (!Array.isArray(s.disciples)) {
    s.disciples = [];
  }
  if (!s.imperialCourt || typeof s.imperialCourt.standing !== 'number') {
    s.imperialCourt = createInitialImperialCourt();
  }
  if (!s.travel || !s.travel.currentRegion) {
    s.travel = createInitialTravelState(s.calendar.year + s.calendar.seasonIndex);
  }
  if (!s.upperRealm || !Array.isArray(s.upperRealm.ownedLowerRealms)) {
    s.upperRealm = createInitialUpperRealm();
  }
  if (!Array.isArray(s.spies)) s.spies = [];
  if (s.activeWar === undefined) s.activeWar = null;
  if (s.tournament === undefined) s.tournament = null;
  if (!Array.isArray(s.customArts)) s.customArts = [];
  if (s.natalArtifact === undefined) s.natalArtifact = null;
  if (typeof s.tournamentRenownBonus !== 'number') s.tournamentRenownBonus = 0;
  if (!s.legacy) {
    s.legacy = {
      generation: 1,
      lineageArts: [],
      champions: [],
      carriedMemory: null,
    };
  }
  if (!s.auction) {
    s.auction = {
      year: s.calendar.year,
      seasonIndex: s.calendar.seasonIndex,
      lots: [
        {
          id: `lot_${s.calendar.year}_${s.calendar.seasonIndex}_0`,
          kind: 'item',
          refId: 'golden_bell_talisman',
          currentBid: 520,
          leadingBidder: 'Lin Merchant Clan',
          rivalMaxBid: 760,
          closed: false,
          wonByPlayer: false,
        },
        {
          id: `lot_${s.calendar.year}_${s.calendar.seasonIndex}_1`,
          kind: 'item',
          refId: 'herb_qi_1000yr',
          currentBid: 420,
          leadingBidder: 'Azure Cloud Sect',
          rivalMaxBid: 640,
          closed: false,
          wonByPlayer: false,
        },
        {
          id: `lot_${s.calendar.year}_${s.calendar.seasonIndex}_2`,
          kind: 'manual',
          refId: 'nine_heavens_thunder',
          currentBid: 1150,
          leadingBidder: 'Iron-Blood Sword Clan',
          rivalMaxBid: 1650,
          closed: false,
          wonByPlayer: false,
        },
      ],
    };
  }
  if (s.activeExpedition === undefined) {
    s.activeExpedition = null;
  }
  repairAscendedSave(s);
  if (s.upperRealm.unlocked && !s.upperRealm.crossings?.voyage) {
    const crossing = s.upperRealm.crossings ??= crossingsState(s);
    crossing.port = s.upperRealm.domain;
  }
  if (s.upperRealm.unlocked && !s.upperRealm.province) s.upperRealm.province = newProvince(s);
  return s;
}

export function serializeSave(state: GameState, nowMs = Date.now()): string {
  const envelope: SaveEnvelope = {
    schema: 'sovereign-of-the-jianghu',
    version: 3,
    savedAt: nowMs,
    state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function deserializeSave(raw: string): GameState {
  const parsed = JSON.parse(raw) as Partial<SaveEnvelope>;
  if (
    !parsed ||
    parsed.schema !== 'sovereign-of-the-jianghu' ||
    (parsed.version !== 1 && parsed.version !== 2 && parsed.version !== 3) ||
    !parsed.state ||
    !parsed.state.cultivator ||
    !parsed.state.stronghold ||
    !parsed.state.calendar
  ) {
    throw new Error('Invalid save file format or unsupported schema version.');
  }
  return hydrateV3State(structuredClone(parsed.state) as unknown as Record<string, unknown>);
}

export function saveToLocalStorage(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, serializeSave(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadFromLocalStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return deserializeSave(raw);
  } catch {
    return null;
  }
}

export function clearLocalStorage(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
