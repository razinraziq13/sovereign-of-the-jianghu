import { clamp } from './formulas';
import type {
  CoreNpc,
  CouncilMotion,
  DungeonCaptive,
  GameState,
  NpcBadgeType,
  NpcPersonality,
  OrgJobId,
  OrgRosterState,
  RootTierId,
  TrialApplicant,
} from './types';

export interface OrgJobDef {
  id: OrgJobId;
  label: string;
  group: 'Hall Master' | 'Field & Branch';
  bonus: string;
}

export const ORG_JOBS: OrgJobDef[] = [
  { id: 'meditation_master', label: 'Meditation Hall Master', group: 'Hall Master', bonus: 'Boosts seclusion & disciples.' },
  { id: 'library_master', label: 'Scripture Library Master', group: 'Hall Master', bonus: '+10% manual study speed.' },
  { id: 'alchemy_master', label: 'Alchemy Hall Master', group: 'Hall Master', bonus: 'Scholarly adds +20% Perfect pills.' },
  { id: 'forging_master', label: 'Forging Pavilion Master', group: 'Hall Master', bonus: 'Scholarly adds +20% Perfect gear.' },
  { id: 'array_master', label: 'Mountain Array Master', group: 'Hall Master', bonus: 'Fortifies array vs spies & wars.' },
  { id: 'treasury_master', label: 'Treasury Vault Master', group: 'Hall Master', bonus: 'Reduces hall upkeep & boosts tax.' },
  { id: 'caravan_guard', label: 'Caravan Guard Captain', group: 'Field & Branch', bonus: 'Protects merchant trade routes.' },
  { id: 'herb_gatherer', label: 'Herb Valley Gatherer', group: 'Field & Branch', bonus: 'Harvests seasonal herbs.' },
  { id: 'spy_handler', label: 'Shadow Spy Handler', group: 'Field & Branch', bonus: 'Boosts spy Cover recovery.' },
  { id: 'border_patrol', label: 'Border Patrol Captain', group: 'Field & Branch', bonus: 'Deters bandit raids.' },
  { id: 'branch_envoy', label: 'Branch Hall Envoy', group: 'Field & Branch', bonus: 'Improves regional relations.' },
  { id: 'dungeon_warden', label: 'Dungeon Warden', group: 'Field & Branch', bonus: 'Secures captives & interrogations.' },
];

const PERSONALITIES: NpcPersonality[] = ['Honorable', 'Ambitious', 'Greedy', 'Devoted', 'Ruthless', 'Scholarly'];
const PORTRAITS_M = ['assets/portraits/male_youth_unmarked.jpg', 'assets/portraits/male_youth_scar.jpg', 'assets/portraits/male_grandmaster.jpg'];
const PORTRAITS_F = ['assets/portraits/female_youth_unmarked.jpg', 'assets/portraits/female_youth_scar.jpg', 'assets/portraits/female_grandmaster.jpg'];
const APPLICANT_NAMES = ['Chen Mo', 'Lin Yue', 'Su Han', 'Bai Xue', 'Tie Shan', 'Zhao Qing', 'Gu Ming', 'Ye Ling', 'Han Wei', 'Song Ran'];
const ROOTS: RootTierId[] = ['mortal', 'mixed', 'dual', 'heavenly', 'variant'];

const MOTIONS = [
  { title: 'Raise Outer Disciple Stipends', summary: 'Costs 120 Vault Stones/season; raises Loyalty +8.' },
  { title: 'Open Scripture Library Tier 2', summary: 'Accelerates sect martial power (+15% CP growth).' },
  { title: 'Launch Border Herb Expedition', summary: 'Brings back aged herbs & +80 Vault Stones.' },
  { title: 'Strengthen Night Patrols', summary: 'Lowers Coup Risk and improves counter-espionage.' },
];

export function generateTrialApplicants(seed = 1): TrialApplicant[] {
  return [0, 1, 2, 3, 4].map((i) => {
    const gender = i % 2 === 0 ? 'male' : 'female';
    const rootTier = ROOTS[(seed + i * 2) % ROOTS.length];
    const personality = PERSONALITIES[(seed + i) % PERSONALITIES.length];
    return {
      id: `app_${seed}_${i}`,
      name: APPLICANT_NAMES[(seed + i) % APPLICANT_NAMES.length],
      gender,
      portraitPath: gender === 'male' ? PORTRAITS_M[i % 2] : PORTRAITS_F[i % 2],
      rootTier,
      personality,
      talentScore: 45 + ((seed * 13 + i * 17) % 52),
      note: `Resonated with a ${rootTier} root at the Spirit Testing Stone.`,
    };
  });
}

function makeCouncilMotion(seed = 1): CouncilMotion {
  const pick = MOTIONS[seed % MOTIONS.length];
  return {
    id: `motion_${seed}`,
    title: pick.title,
    summary: pick.summary,
    votesFor: 2,
    votesAgainst: 3,
    resolved: false,
    outcome: null,
  };
}

export function createInitialOrgRoster(): OrgRosterState {
  const seeds: Array<{
    name: string;
    gender: 'male' | 'female';
    personality: NpcPersonality;
    job: OrgJobId | null;
    badge: NpcBadgeType | null;
    rank: number;
    loyalty: number;
    ambition: number;
    mem: string;
  }> = [
    { name: 'Elder Liu', gender: 'male', personality: 'Scholarly', job: 'alchemy_master', badge: null, rank: 8, loyalty: 78, ambition: 30, mem: 'Oversaw your awakening.' },
    { name: 'Elder Qing', gender: 'female', personality: 'Honorable', job: 'library_master', badge: 'pill_request', rank: 8, loyalty: 84, ambition: 25, mem: 'Endorsed you at council.' },
    { name: 'Master Tie', gender: 'male', personality: 'Ruthless', job: 'forging_master', badge: 'seat_duel', rank: 7, loyalty: 62, ambition: 72, mem: 'Respects sharp blades.' },
    { name: 'Deacon Bai', gender: 'female', personality: 'Greedy', job: 'treasury_master', badge: 'spy_lead', rank: 6, loyalty: 58, ambition: 64, mem: 'Haggled caravan tariffs.' },
    { name: 'Captain Chen', gender: 'male', personality: 'Devoted', job: 'border_patrol', badge: null, rank: 5, loyalty: 90, ambition: 22, mem: 'Swore oath of loyalty.' },
    { name: 'Sister Shen', gender: 'female', personality: 'Honorable', job: 'meditation_master', badge: null, rank: 6, loyalty: 80, ambition: 35, mem: 'Shared morning tea.' },
    { name: 'Zhao Feng', gender: 'male', personality: 'Ambitious', job: 'array_master', badge: 'coup_warning', rank: 7, loyalty: 38, ambition: 86, mem: 'Disputed your decree.' },
    { name: 'Su Ran', gender: 'female', personality: 'Devoted', job: 'herb_gatherer', badge: null, rank: 4, loyalty: 82, ambition: 20, mem: 'Guided herb valleys.' },
    { name: 'Mo Yin', gender: 'male', personality: 'Ruthless', job: 'spy_handler', badge: null, rank: 5, loyalty: 66, ambition: 54, mem: 'Delivered dock rumors.' },
    { name: 'Han Yue', gender: 'female', personality: 'Scholarly', job: 'branch_envoy', badge: null, rank: 5, loyalty: 74, ambition: 40, mem: 'Negotiated trade truce.' },
    { name: 'Wei Hu', gender: 'male', personality: 'Greedy', job: 'caravan_guard', badge: null, rank: 4, loyalty: 60, ambition: 48, mem: 'Escorted salt shipment.' },
    { name: 'Tang Shi', gender: 'female', personality: 'Ruthless', job: 'dungeon_warden', badge: null, rank: 6, loyalty: 72, ambition: 44, mem: 'Guards lower cells.' },
  ];

  const coreNpcs: CoreNpc[] = seeds.map((s, idx) => ({
    id: `npc_core_${idx + 1}`,
    name: s.name,
    gender: s.gender,
    portraitPath: s.gender === 'male' ? PORTRAITS_M[idx % PORTRAITS_M.length] : PORTRAITS_F[idx % PORTRAITS_F.length],
    personality: s.personality,
    affinity: 50 + (idx % 5) * 6,
    loyalty: s.loyalty,
    ambition: s.ambition,
    realmTier: s.rank >= 7 ? 3 : s.rank >= 5 ? 2 : 1,
    combatPower: 300 + s.rank * 160,
    rank: s.rank,
    job: s.job,
    equippedGear: null,
    memories: [s.mem],
    badge: s.badge,
  }));

  const dungeonCaptives: DungeonCaptive[] = [
    { id: 'cap_1', name: 'Crimson Scout Du', originOrg: 'Crimson Moon Cult', realmTier: 2, ransomValue: 260, intelHint: '+3 Rumors on Western Wastes.' },
    { id: 'cap_2', name: 'Viper Alchemist Xu', originOrg: 'Viper Valley', realmTier: 2, ransomValue: 320, intelHint: 'Knows cauldron sabotage secrets.' },
  ];

  return {
    coreNpcs,
    disciplePool: 24,
    trialApplicants: generateTrialApplicants(1),
    councilMotion: makeCouncilMotion(0),
    dungeonCaptives,
    lastPeakChampion: null,
  };
}

function addMemory(npc: CoreNpc, text: string): void {
  npc.memories = [text, ...npc.memories].slice(0, 5);
}

export function assignNpcJob(input: GameState, npcId: string, job: OrgJobId | null): GameState {
  const next = structuredClone(input);
  const npc = next.orgRoster.coreNpcs.find((n) => n.id === npcId);
  if (!npc) return input;
  if (job) {
    for (const other of next.orgRoster.coreNpcs) {
      if (other.job === job) other.job = null;
    }
  }
  npc.job = job;
  const hasScholarlyMaster = next.orgRoster.coreNpcs.some(
    (n) =>
      n.personality === 'Scholarly' &&
      (n.job === 'alchemy_master' || n.job === 'forging_master' || n.job === 'library_master'),
  );
  next.stronghold.scholarlyMaster = hasScholarlyMaster;
  addMemory(npc, job ? `Appointed ${job.replace('_', ' ')}.` : 'Relieved from office.');
  next.lastEventMessage = job
    ? `Assigned ${npc.name} as ${ORG_JOBS.find((j) => j.id === job)?.label ?? job}.`
    : `Removed ${npc.name} from current post.`;
  return next;
}

export function resolveNpcBadge(input: GameState, npcId: string, accept: boolean): GameState {
  const next = structuredClone(input);
  const npc = next.orgRoster.coreNpcs.find((n) => n.id === npcId);
  if (!npc || !npc.badge) return input;
  const badge = npc.badge;
  npc.badge = null;

  if (badge === 'pill_request') {
    if (accept && next.cultivator.spiritStones >= 60) {
      next.cultivator.spiritStones -= 60;
      npc.loyalty = clamp(npc.loyalty + 14, 0, 100);
      npc.affinity = clamp(npc.affinity + 12, 0, 100);
      npc.combatPower += 120;
      addMemory(npc, 'Granted pill request.');
      next.lastEventMessage = `Funded ${npc.name}'s pill request (+14 Loyalty, +120 CP).`;
    } else {
      npc.loyalty = clamp(npc.loyalty - 8, 0, 100);
      addMemory(npc, 'Pill request denied.');
      next.lastEventMessage = `Declined ${npc.name}'s pill request (-8 Loyalty).`;
    }
  } else if (badge === 'spy_lead') {
    if (accept) {
      next.cultivator.rumors += 3;
      addMemory(npc, 'Shared covert lead.');
      next.lastEventMessage = `${npc.name} delivered spy intelligence (+3 Rumors).`;
    } else {
      next.lastEventMessage = `Shelved ${npc.name}'s spy lead.`;
    }
  } else if (badge === 'seat_duel') {
    if (accept) {
      npc.combatPower += 90;
      npc.ambition = clamp(npc.ambition - 10, 0, 100);
      addMemory(npc, 'Settled seat duel fairly.');
      next.lastEventMessage = `Authorized ${npc.name}'s seat duel (+90 CP, -10 Ambition).`;
    } else {
      npc.ambition = clamp(npc.ambition + 6, 0, 100);
      next.lastEventMessage = `Deferred ${npc.name}'s seat duel.`;
    }
  } else if (badge === 'coup_warning') {
    if (accept) {
      npc.loyalty = clamp(npc.loyalty + 20, 0, 100);
      npc.ambition = clamp(npc.ambition - 25, 0, 100);
      addMemory(npc, 'Defused coup plot.');
      next.lastEventMessage = `Confronted and pacified ${npc.name} (+20 Loyalty, -25 Ambition).`;
    } else {
      npc.loyalty = clamp(npc.loyalty - 15, 0, 100);
      next.lastEventMessage = `Ignored coup warning from ${npc.name}!`;
    }
  }
  return next;
}

export function voteCouncilMotion(
  input: GameState,
  approach: 'persuade' | 'bribe' | 'intimidate' | 'veto',
): GameState {
  if (input.orgRoster.councilMotion.resolved) return input;
  const next = structuredClone(input);
  const m = next.orgRoster.councilMotion;

  if (approach === 'bribe' && next.cultivator.spiritStones >= 100) {
    next.cultivator.spiritStones -= 100;
    m.votesFor += 2;
    m.outcome = 'Passed via discreet gifts (+2 Votes).';
    m.resolved = true;
  } else if (approach === 'persuade') {
    m.votesFor += next.cultivator.karma >= 0 ? 2 : 1;
    m.resolved = true;
    m.outcome = m.votesFor > m.votesAgainst ? 'Passed by Council persuasion!' : 'Narrowly defeated in Council.';
  } else if (approach === 'intimidate') {
    m.votesFor += 2;
    m.resolved = true;
    m.outcome = 'Forced through by imposing presence (-5 Loyalty).';
    for (const n of next.orgRoster.coreNpcs) n.loyalty = clamp(n.loyalty - 5, 0, 100);
  } else if (approach === 'veto') {
    m.resolved = true;
    m.outcome = 'Overruled by Sovereign / Supreme Ancestor Veto.';
  } else {
    next.lastEventMessage = 'Insufficient Spirit Stones to bribe Council elders (100 required).';
    return next;
  }

  if (m.outcome?.startsWith('Passed') || m.outcome?.startsWith('Forced')) {
    next.cultivator.contribution += 40;
    next.orgRoster.disciplePool += 4;
  }
  next.lastEventMessage = `Elder Council: ${m.outcome}`;
  return next;
}

export function decideTrialApplicant(
  input: GameState,
  applicantId: string,
  decision: 'core' | 'pool' | 'reject',
): GameState {
  const next = structuredClone(input);
  const idx = next.orgRoster.trialApplicants.findIndex((a) => a.id === applicantId);
  if (idx === -1) return input;
  const [app] = next.orgRoster.trialApplicants.splice(idx, 1);

  if (decision === 'core' && next.orgRoster.coreNpcs.length < 30) {
    next.orgRoster.coreNpcs.push({
      id: `npc_trial_${Date.now().toString(36)}_${idx}`,
      name: app.name,
      gender: app.gender,
      portraitPath: app.portraitPath,
      personality: app.personality,
      affinity: 55,
      loyalty: 75,
      ambition: 35,
      realmTier: 1,
      combatPower: 220 + app.talentScore * 5,
      rank: 2,
      job: null,
      equippedGear: null,
      memories: [`Admitted via Spirit Testing Stone (${app.rootTier}).`],
      badge: null,
    });
    next.lastEventMessage = `Admitted ${app.name} as a Named Core NPC!`;
  } else if (decision === 'pool') {
    next.orgRoster.disciplePool += 1;
    next.lastEventMessage = `Enrolled ${app.name} into the outer disciple pool (+1).`;
  } else {
    next.lastEventMessage = `Turned away ${app.name} at the Spirit Testing Stone.`;
  }
  return next;
}

export function runInternalPeakTournament(input: GameState): GameState {
  if (input.orgRoster.coreNpcs.length < 2) return input;
  const next = structuredClone(input);
  const sorted = [...next.orgRoster.coreNpcs].sort((a, b) => b.combatPower - a.combatPower);
  const champ = sorted[0];
  champ.combatPower += 150;
  champ.loyalty = clamp(champ.loyalty + 10, 0, 100);
  addMemory(champ, 'Won Internal Peak Tournament.');
  next.orgRoster.lastPeakChampion = champ.name;
  next.cultivator.contribution += 50;
  next.lastEventMessage = `Peak Tournament Champion: ${champ.name} (+150 CP, +10 Loyalty)!`;
  return next;
}

export function resolveDungeonCaptive(
  input: GameState,
  captiveId: string,
  action: 'interrogate' | 'ransom' | 'convert' | 'execute',
): GameState {
  const next = structuredClone(input);
  const idx = next.orgRoster.dungeonCaptives.findIndex((c) => c.id === captiveId);
  if (idx === -1) return input;
  const cap = next.orgRoster.dungeonCaptives[idx];

  if (action === 'interrogate') {
    next.cultivator.rumors += 3;
    next.lastEventMessage = `Interrogated ${cap.name} (+3 Rumors).`;
    return next;
  }

  next.orgRoster.dungeonCaptives.splice(idx, 1);
  if (action === 'ransom') {
    next.cultivator.spiritStones += cap.ransomValue;
    next.lastEventMessage = `Ransomed ${cap.name} back to ${cap.originOrg} (+${cap.ransomValue} Stones).`;
  } else if (action === 'convert' && next.orgRoster.coreNpcs.length < 30) {
    next.orgRoster.coreNpcs.push({
      id: `npc_conv_${Date.now().toString(36)}`,
      name: cap.name,
      gender: 'male',
      portraitPath: PORTRAITS_M[1],
      personality: 'Ruthless',
      affinity: 40,
      loyalty: 55,
      ambition: 60,
      realmTier: cap.realmTier,
      combatPower: 480 + cap.realmTier * 150,
      rank: 3,
      job: null,
      equippedGear: null,
      memories: [`Converted from Stronghold Dungeon (${cap.originOrg}).`],
      badge: null,
    });
    next.lastEventMessage = `Converted ${cap.name} to your faction as a Core NPC!`;
  } else {
    next.cultivator.qiReserve += 280;
    next.cultivator.karma = clamp(next.cultivator.karma - 12, -100, 100);
    next.lastEventMessage = `Executed ${cap.name} (+280 Qi reserve, -12 Karma).`;
  }
  return next;
}

export function refreshSeasonalRoster(state: GameState): void {
  const seed = state.calendar.year * 10 + state.calendar.seasonIndex;
  state.orgRoster.trialApplicants = generateTrialApplicants(seed);
  if (state.orgRoster.councilMotion.resolved) {
    state.orgRoster.councilMotion = makeCouncilMotion(seed);
  }
  // Occasionally refresh a disciple badge
  const npcs = state.orgRoster.coreNpcs;
  if (npcs.length > 0 && !npcs.some((n) => n.badge)) {
    const badges: NpcBadgeType[] = ['pill_request', 'spy_lead', 'seat_duel', 'coup_warning'];
    npcs[seed % npcs.length].badge = badges[seed % badges.length];
  }
}
