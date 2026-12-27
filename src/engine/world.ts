import { FACTIONS_CONFIG, SEASONS } from './data';
import { calcHallUpgradeCost } from './formulas';
import type {
  AlignmentBand,
  GameState,
  GazetteEntry,
  HallId,
  OrgArchetypeId,
  RegionDef,
  RegionId,
  WorldOrg,
} from './types';

export const MAX_TOTAL_ORGS = 200;
export const MAX_ORGS_PER_REGION = 40;

export const WORLD_REGIONS: RegionDef[] = [
  {
    id: 'central',
    name: 'Central Plains',
    hanzi: '中州平原',
    climate: 'Balanced spirit Qi; hub of Qiyun Mountain City, auctions, and grand tournaments.',
    dominantElements: ['Earth', 'Metal'],
    secretRealms: ['Qinghe Ancient Tomb', 'Misty Sword Valley'],
    left: '50%',
    top: '48%',
  },
  {
    id: 'north',
    name: 'Northern Frost Peaks',
    hanzi: '北境寒峰',
    climate: 'Biting glacier winds tempering Ice and Metal sword-bodies and stoic sects.',
    dominantElements: ['Metal', 'Water'],
    secretRealms: ['Glacier Sword Crypt'],
    left: '50%',
    top: '18%',
  },
  {
    id: 'south',
    name: 'Southern Verdant Marsh',
    hanzi: '南荒翠泽',
    climate: 'Dense medicinal valleys rich in Wood spirits, rare herbs, and venom cauldrons.',
    dominantElements: ['Wood', 'Water'],
    secretRealms: ['Hundred-Herb Grotto'],
    left: '50%',
    top: '80%',
  },
  {
    id: 'east',
    name: 'Eastern Azure Coast',
    hanzi: '东海苍澜',
    climate: 'Tidal archipelagos dominated by Water/Lightning arts and maritime trade gangs.',
    dominantElements: ['Water', 'Wood'],
    secretRealms: ['Thunder-Tide Reef'],
    left: '82%',
    top: '48%',
  },
  {
    id: 'west',
    name: 'Western Scarlet Wastes',
    hanzi: '西漠赤荒',
    climate: 'Scorched obsidian wastes of Fire, Blood altars, and dominant Demonic Cults.',
    dominantElements: ['Fire', 'Earth'],
    secretRealms: ['Crimson Blood Cavern'],
    left: '18%',
    top: '48%',
  },
];

const REGION_ORDER: RegionId[] = ['central', 'north', 'south', 'east', 'west'];

const PREFIX_POOL: Record<RegionId, string[]> = {
  central: ['Qiyun', 'Qinghe', 'Jade', 'Cloud', 'Golden', 'Heaven', 'Taiji', 'Imperial', 'Silver', 'Lantern'],
  north: ['Frost', 'Glacier', 'Iron', 'Snow', 'Winter', 'Northstar', 'Rime', 'Cold-Blade', 'White-Peak', 'Steel'],
  south: ['Verdant', 'Bamboo', 'Viper', 'Moss', 'Lotus', 'Misty', 'Rain', 'Cypress', 'Orchid', 'Venom'],
  east: ['Azure', 'Tide', 'Thunder', 'Coral', 'Pearl', 'Tempest', 'Gull', 'Eastsea', 'Storm', 'Saltwind'],
  west: ['Scarlet', 'Obsidian', 'Ashen', 'Blood', 'Cinder', 'Ember', 'Red-Sand', 'Dusk', 'Searing', 'Shadow'],
};

const NOUN_POOL = ['Peak', 'Pavilion', 'Hall', 'Blade', 'River', 'Crane', 'Dragon', 'Valley', 'Moon', 'Star', 'Bell', 'Gate'];
const ARCH_SUFFIX: Record<OrgArchetypeId, string> = {
  clan: 'Clan',
  sect: 'Sect',
  cult: 'Cult',
  gang: 'Gang',
};

const LEADER_SURNAMES = ['Lin', 'Shen', 'Gu', 'Ye', 'Mo', 'Su', 'Bai', 'Tie', 'Zhao', 'Qian', 'Han', 'Song', 'Tang', 'Lu', 'Wei', 'Jiang'];
const LEADER_GIVEN = ['Qing', 'Feng', 'Yue', 'Chen', 'Xuan', 'Ming', 'Hao', 'Ruo', 'Lan', 'Jian', 'Wei', 'Zhen'];

const ICONIC_REGION_MAP: Record<string, RegionId> = {
  azure_cloud_sect: 'central',
  golden_lotus_temple: 'central',
  lin_merchant_clan: 'central',
  iron_blood_sword_clan: 'north',
  crimson_moon_cult: 'west',
  viper_valley: 'south',
  black_tide_syndicate: 'east',
  shadow_beggar_guild: 'east',
};

const HALL_KEYS: HallId[] = [
  'meditation_pavilion',
  'scripture_library',
  'alchemy_hall',
  'forging_pavilion',
  'mountain_array',
  'treasury_vault',
];

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeLeaderName(rng: () => number): string {
  return `${LEADER_SURNAMES[Math.floor(rng() * LEADER_SURNAMES.length)]} ${LEADER_GIVEN[Math.floor(rng() * LEADER_GIVEN.length)]}`;
}

export function generateInitialWorldOrgs(seed = 20261227): WorldOrg[] {
  const rng = makeSeededRng(seed);
  const orgs: WorldOrg[] = [];
  const usedNames = new Set<string>();
  const perRegionCount: Record<RegionId, number> = { central: 0, north: 0, south: 0, east: 0, west: 0 };

  // Seed the 8 iconic starting organizations first
  for (const r of FACTIONS_CONFIG.rivalOrganizations) {
    const region = ICONIC_REGION_MAP[r.id] ?? 'central';
    usedNames.add(r.name);
    perRegionCount[region] += 1;
    orgs.push({
      id: r.id,
      name: r.name,
      region,
      archetype: r.archetype,
      alignment: r.alignment,
      prestigeTier: Math.min(5, Math.max(2, r.regionTier + 1)) as 1 | 2 | 3 | 4 | 5,
      leaderName: r.leader,
      leaderRealmTier: Math.min(5, r.regionTier + 1),
      leaderAge: 38 + Math.floor(rng() * 35),
      vaultStones: 800 + r.regionTier * 700,
      spiritVeins: r.regionTier + 1,
      disciples: 80 + r.regionTier * 60,
      power: 750 + r.regionTier * 480,
      halls: {
        meditation_pavilion: Math.min(5, r.regionTier),
        scripture_library: Math.min(5, r.regionTier),
        alchemy_hall: Math.min(5, Math.max(1, r.regionTier - 1)),
        forging_pavilion: Math.min(5, Math.max(1, r.regionTier - 1)),
        mountain_array: Math.min(5, r.regionTier),
        treasury_vault: Math.min(5, r.regionTier),
      },
      relations: r.alignment === 'righteous' ? 12 : r.alignment === 'demonic' ? -18 : 0,
      vassalOfId: null,
      tradePartners: [],
      active: true,
    });
  }

  // Procedurally generate remaining up to 40 per region = 200 total
  const archetypes: OrgArchetypeId[] = ['clan', 'sect', 'cult', 'gang'];
  let seq = 1;
  for (const region of REGION_ORDER) {
    const prefixes = PREFIX_POOL[region];
    let guard = 0;
    while (perRegionCount[region] < MAX_ORGS_PER_REGION && guard < 1000) {
      guard++;
      const p = prefixes[Math.floor(rng() * prefixes.length)];
      const n = NOUN_POOL[Math.floor(rng() * NOUN_POOL.length)];
      const arch: OrgArchetypeId =
        region === 'west' && rng() < 0.5
          ? 'cult'
          : region === 'east' && rng() < 0.45
            ? 'gang'
            : archetypes[Math.floor(rng() * archetypes.length)];
      const candidate = `${p} ${n} ${ARCH_SUFFIX[arch]}`;
      if (usedNames.has(candidate)) continue;
      usedNames.add(candidate);
      perRegionCount[region] += 1;

      const alignment: AlignmentBand =
        arch === 'cult'
          ? 'demonic'
          : region === 'west' && rng() < 0.5
            ? 'demonic'
            : rng() < 0.48
              ? 'righteous'
              : rng() < 0.8
                ? 'neutral'
                : 'demonic';
      const prestige = (1 + Math.floor(rng() * 4)) as 1 | 2 | 3 | 4 | 5;
      orgs.push({
        id: `org_${region}_${String(seq++).padStart(3, '0')}`,
        name: candidate,
        region,
        archetype: arch,
        alignment,
        prestigeTier: prestige,
        leaderName: makeLeaderName(rng),
        leaderRealmTier: Math.min(5, prestige),
        leaderAge: 26 + Math.floor(rng() * 45),
        vaultStones: 300 + prestige * 260 + Math.floor(rng() * 300),
        spiritVeins: Math.max(1, prestige - 1 + Math.floor(rng() * 2)),
        disciples: 15 + prestige * 24 + Math.floor(rng() * 40),
        power: 220 + prestige * 260 + Math.floor(rng() * 200),
        halls: {
          meditation_pavilion: Math.max(1, Math.min(3, prestige - 1)),
          scripture_library: 1,
          alchemy_hall: 1,
          forging_pavilion: 1,
          mountain_array: 1,
          treasury_vault: 1,
        },
        relations: alignment === 'righteous' ? 5 : alignment === 'demonic' ? -10 : 0,
        vassalOfId: null,
        tradePartners: [],
        active: true,
      });
    }
  }

  return orgs;
}

export function getRegionalHegemon(orgs: WorldOrg[], region: RegionId): WorldOrg | null {
  let best: WorldOrg | null = null;
  for (const o of orgs) {
    if (!o.active || o.region !== region) continue;
    if (!best || o.power > best.power) best = o;
  }
  return best;
}

function pushGazette(
  state: GameState,
  region: RegionId,
  kind: GazetteEntry['kind'],
  headline: string,
): void {
  const entry: GazetteEntry = {
    id: `gz_${state.calendar.year}_${state.calendar.seasonIndex}_${state.gazette.length}_${Math.random().toString(36).slice(2, 6)}`,
    year: state.calendar.year,
    season: SEASONS[state.calendar.seasonIndex],
    region,
    kind,
    headline,
  };
  state.gazette = [entry, ...state.gazette].slice(0, 120);
}

export function tickWorldOrganizations(state: GameState, rng: () => number = Math.random): void {
  const activeOrgs = state.worldOrgs.filter((o) => o.active);
  const closingWinter = state.calendar.seasonIndex === 3;
  const byId = new Map<string, WorldOrg>(state.worldOrgs.map((o) => [o.id, o]));

  let upgradesLogged = 0;
  let successionsLogged = 0;

  for (const org of activeOrgs) {
    // 1. Earn Vault Stones from Spirit Veins + Disciple taxes
    const gross = 55 + org.spiritVeins * 65 + Math.floor(org.disciples * 1.1);
    const tribute = org.vassalOfId ? Math.round(gross * 0.25) : 0;
    org.vaultStones += gross - tribute;
    if (org.vassalOfId) {
      const overlord = byId.get(org.vassalOfId);
      if (overlord && overlord.active) overlord.vaultStones += tribute;
    }

    // 2. Auto-upgrade any Stronghold Hall (Lv 1-5) when Vault >= 500 * 2.5^(L-1)
    for (const hKey of HALL_KEYS) {
      const lvl = org.halls[hKey];
      if (lvl >= 5) continue;
      const cost = calcHallUpgradeCost(lvl);
      if (org.vaultStones >= cost) {
        org.vaultStones -= cost;
        org.halls[hKey] = lvl + 1;
        org.power += 75;
        if (upgradesLogged < 2 && lvl + 1 >= 4) {
          upgradesLogged++;
          pushGazette(state, org.region, 'upgrade', `${org.name} upgraded its stronghold hall to Lv.${lvl + 1}.`);
        }
        break;
      }
    }

    // 3. Auto-recruit disciples (capped at 1,200) & grow realm/power
    const recruitCap = 120 + org.halls.meditation_pavilion * 200;
    if (org.disciples < recruitCap) {
      org.disciples += 1 + Math.floor(org.prestigeTier * 1.5);
    }
    org.power += 8 + org.halls.forging_pavilion * 6;
    if (closingWinter) {
      org.leaderAge += 1;
      const maxLife = 80 + org.leaderRealmTier * 85;
      if (org.leaderRealmTier < 6 && rng() < 0.04) {
        org.leaderRealmTier += 1;
        org.power += 180;
        org.prestigeTier = Math.min(5, Math.max(org.prestigeTier, org.leaderRealmTier)) as 1 | 2 | 3 | 4 | 5;
      }
      if (org.leaderAge >= maxLife) {
        const oldLeader = org.leaderName;
        org.leaderName = makeLeaderName(rng);
        org.leaderAge = 24 + Math.floor(rng() * 14);
        org.leaderRealmTier = Math.max(1, org.leaderRealmTier - 1);
        if (successionsLogged < 2) {
          successionsLogged++;
          pushGazette(state, org.region, 'succession', `${org.name}: ${org.leaderName} succeeded late leader ${oldLeader}.`);
        }
      }
    }
  }

  // 4. Sample AI-vs-AI diplomacy & Sect Wars (lightweight per-season sampling)
  const region = REGION_ORDER[(state.calendar.year + state.calendar.seasonIndex) % REGION_ORDER.length];
  const regional = activeOrgs.filter((o) => o.region === region);
  if (regional.length >= 2) {
    const a = regional[Math.floor(rng() * regional.length)];
    const b = regional[Math.floor(rng() * regional.length)];
    if (a.id !== b.id && a.active && b.active) {
      if (a.alignment === b.alignment && !a.tradePartners.includes(b.id) && a.tradePartners.length < 4) {
        a.tradePartners.push(b.id);
        b.tradePartners.push(a.id);
        a.vaultStones += 90;
        b.vaultStones += 90;
        pushGazette(state, region, 'diplomacy', `${a.name} and ${b.name} forged a regional trade pact.`);
      } else if (a.alignment !== b.alignment && a.power > b.power * 1.15 && !b.vassalOfId) {
        if (b.power < 400 && rng() < 0.25) {
          b.active = false;
          a.spiritVeins += 1;
          a.power += 110;
          pushGazette(state, region, 'war', `${a.name} destroyed ${b.name} and claimed its spirit vein.`);
        } else {
          b.vassalOfId = a.id;
          a.power += 60;
          pushGazette(state, region, 'war', `${a.name} defeated ${b.name} in battle and forced vassalage.`);
        }
      }
    }
  }

  // 5. Rebel Elder / Prodigy Founding whenever active orgs < 200
  const activeCount = state.worldOrgs.filter((o) => o.active).length;
  if (activeCount < MAX_TOTAL_ORGS) {
    const perReg: Record<RegionId, number> = { central: 0, north: 0, south: 0, east: 0, west: 0 };
    for (const o of state.worldOrgs) {
      if (o.active) perReg[o.region] += 1;
    }
    const openRegion = REGION_ORDER.find((r) => perReg[r] < MAX_ORGS_PER_REGION);
    if (openRegion) {
      const p = PREFIX_POOL[openRegion][Math.floor(rng() * PREFIX_POOL[openRegion].length)];
      const n = NOUN_POOL[Math.floor(rng() * NOUN_POOL.length)];
      const arch: OrgArchetypeId = rng() < 0.5 ? 'sect' : 'clan';
      const newName = `${p} ${n} ${ARCH_SUFFIX[arch]} ${state.calendar.year}`;
      const founder = makeLeaderName(rng);
      state.worldOrgs.push({
        id: `org_rebel_${Date.now().toString(36)}_${Math.floor(rng() * 999)}`,
        name: newName,
        region: openRegion,
        archetype: arch,
        alignment: rng() < 0.5 ? 'neutral' : 'righteous',
        prestigeTier: 1,
        leaderName: founder,
        leaderRealmTier: 2,
        leaderAge: 28,
        vaultStones: 450,
        spiritVeins: 1,
        disciples: 18,
        power: 320,
        halls: {
          meditation_pavilion: 1,
          scripture_library: 1,
          alchemy_hall: 1,
          forging_pavilion: 1,
          mountain_array: 1,
          treasury_vault: 1,
        },
        relations: 0,
        vassalOfId: null,
        tradePartners: [],
        active: true,
      });
      pushGazette(state, openRegion, 'founded', `Rebel elder ${founder} founded ${newName} in the ${openRegion} region.`);
    }
  }
}
