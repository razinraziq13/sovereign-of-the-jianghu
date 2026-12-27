import { describe, expect, it } from 'vitest';
import {
  assignNpcJob,
  decideTrialApplicant,
  resolveDungeonCaptive,
  resolveNpcBadge,
  runInternalPeakTournament,
  voteCouncilMotion,
} from '../roster';
import { createInitialGameState } from '../simulation';
import type { CharacterCreationConfig } from '../types';
import { MAX_ORGS_PER_REGION, MAX_TOTAL_ORGS, WORLD_REGIONS, generateInitialWorldOrgs, getRegionalHegemon, tickWorldOrganizations } from '../world';

const cfg: CharacterCreationConfig = {
  name: 'Lin Yuan',
  gender: 'male',
  hairStyle: 'wild',
  facialMark: 'unmarked',
  robePalette: 'ivory_jade',
  rootTier: 'dual',
  rootElements: ['Metal', 'Water'],
  rootVariant: null,
  fateTraitId: 'golden_abacus',
};

describe('5-Region World Map, 200 Autonomous Organizations & Hybrid Roster', () => {
  it('generates exactly 200 unique organizations (40 per region) across 5 regions with the 8 iconic seeded', () => {
    const orgs = generateInitialWorldOrgs();
    expect(orgs.length).toBe(MAX_TOTAL_ORGS);
    const names = new Set(orgs.map((o) => o.name));
    expect(names.size).toBe(200);
    for (const reg of WORLD_REGIONS) {
      expect(orgs.filter((o) => o.region === reg.id).length).toBe(MAX_ORGS_PER_REGION);
      expect(getRegionalHegemon(orgs, reg.id)).not.toBeNull();
    }
    expect(orgs.some((o) => o.id === 'azure_cloud_sect')).toBe(true);
    expect(orgs.some((o) => o.id === 'crimson_moon_cult')).toBe(true);
  });

  it('runs autonomous AI seasonal ticks: vault earnings, hall auto-upgrades, wars/diplomacy, and rebel founding', () => {
    const state = createInitialGameState(cfg, 1000);
    const azure = state.worldOrgs.find((o) => o.id === 'azure_cloud_sect')!;
    const stonesBefore = azure.vaultStones;
    azure.vaultStones = 3000; // guarantee hall upgrade affordability
    const totalHallBefore = Object.values(azure.halls).reduce((s, v) => s + v, 0);

    // Deactivate one org to verify rebel founding refills when < 200
    state.worldOrgs[state.worldOrgs.length - 1].active = false;
    expect(state.worldOrgs.filter((o) => o.active).length).toBe(199);

    tickWorldOrganizations(state, () => 0.2);

    const totalHallAfter = Object.values(azure.halls).reduce((s, v) => s + v, 0);
    expect(totalHallAfter).toBeGreaterThan(totalHallBefore);
    expect(azure.vaultStones).not.toBe(stonesBefore);
    expect(state.worldOrgs.filter((o) => o.active).length).toBe(200);
    expect(state.gazette.length).toBeGreaterThan(0);
  });

  it('supports Hybrid Roster: 12 jobs, Scholarly Master bonus, NPC badges, Council, Trials, Peak Tournament & Dungeon', () => {
    let state = createInitialGameState(cfg, 1000);
    expect(state.orgRoster.coreNpcs.length).toBe(12);
    expect(state.orgRoster.trialApplicants.length).toBe(5);

    // Assign Scholarly Elder Liu to Alchemy Master -> activates +20% Scholarly bonus
    state = assignNpcJob(state, 'npc_core_1', 'alchemy_master');
    expect(state.stronghold.scholarlyMaster).toBe(true);

    // Resolve live notification badge (pill_request on Elder Qing)
    state.cultivator.spiritStones = 200;
    state = resolveNpcBadge(state, 'npc_core_2', true);
    expect(state.orgRoster.coreNpcs.find((n) => n.id === 'npc_core_2')?.badge).toBeNull();
    expect(state.orgRoster.coreNpcs.find((n) => n.id === 'npc_core_2')?.memories[0]).toContain('pill request');

    // Elder Council voting
    state = voteCouncilMotion(state, 'persuade');
    expect(state.orgRoster.councilMotion.resolved).toBe(true);

    // Entrance Trials: admit first applicant as Core NPC
    const appId = state.orgRoster.trialApplicants[0].id;
    state = decideTrialApplicant(state, appId, 'core');
    expect(state.orgRoster.coreNpcs.length).toBe(13);

    // Internal Peak Tournament
    state = runInternalPeakTournament(state);
    expect(state.orgRoster.lastPeakChampion).not.toBeNull();

    // Stronghold Dungeon: Convert captive into Core NPC
    const capId = state.orgRoster.dungeonCaptives[0].id;
    state = resolveDungeonCaptive(state, capId, 'convert');
    expect(state.orgRoster.coreNpcs.length).toBe(14);
  });
});
