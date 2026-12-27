import { describe, expect, it } from 'vitest';
import { applyCheat } from '../cheats';
import { createInitialGameState } from '../simulation';

function makeState() {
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

describe('Cheat Mode', () => {
  it('adds money, vault stones, Qi, contribution, rumors, and refills actions', () => {
    let s = makeState();
    const stones0 = s.cultivator.spiritStones;
    const qi0 = s.cultivator.qiReserve;

    s = applyCheat(s, { type: 'add_stones', amount: 10000 });
    s = applyCheat(s, { type: 'add_vault', amount: 50000 });
    s = applyCheat(s, { type: 'add_qi', amount: 25000 });
    s = applyCheat(s, { type: 'add_contrib_rumors' });
    s = applyCheat(s, { type: 'refill_actions' });

    expect(s.cultivator.spiritStones).toBe(stones0 + 10000);
    expect(s.stronghold.vaultStones).toBe(50000);
    expect(s.cultivator.qiReserve).toBe(qi0 + 25000);
    expect(s.cultivator.contribution).toBe(1000);
    expect(s.cultivator.rumors).toBe(20);
    expect(s.calendar.actionsRemaining).toBe(10);
  });

  it('advances realms, purges afflictions, maxes skills, and unlocks Upper Immortal Realm', () => {
    let s = makeState();
    s.cultivator.heartDemons = 45;
    s.cultivator.pillToxicity = 60;

    s = applyCheat(s, { type: 'advance_qi_realm' });
    s = applyCheat(s, { type: 'advance_body_realm' });
    s = applyCheat(s, { type: 'purge_afflictions' });
    s = applyCheat(s, { type: 'max_skills' });
    s = applyCheat(s, { type: 'unlock_upper_realm' });
    s = applyCheat(s, { type: 'add_upper_resources' });

    expect(s.cultivator.qiPath.tierIndex).toBe(6);
    expect(s.cultivator.bodyPath.tierIndex).toBe(1);
    expect(s.cultivator.heartDemons).toBe(0);
    expect(s.cultivator.pillToxicity).toBe(0);
    expect(s.cultivator.governance).toBe(100);
    expect(s.cultivator.masterSkill).toBe(100);
    expect(s.cultivator.ownedManuals.every((m) => m.mastery === 'Perfected')).toBe(true);
    expect(s.upperRealm.unlocked).toBe(true);
    expect(s.upperRealm.immortalCrystals).toBeGreaterThanOrEqual(10000);
    expect(s.upperRealm.incenseFaith).toBeGreaterThanOrEqual(10000);
    expect(s.upperRealm.daoLaws.chaos).toBe(1);
  });
});
