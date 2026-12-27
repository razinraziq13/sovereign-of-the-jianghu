import { describe, expect, it } from 'vitest';
import { advanceSeason, createInitialGameState } from '../simulation';
import {
  ASCENSION_ALTAR_COST,
  attemptUpperBreakthrough,
  bestowLowerRelic,
  blessLowerBloodline,
  buildAscensionAltar,
  burnFaithForDao,
  calcLowerRealmFaith,
  calcUpperCombatPower,
  challengeImmortalKing,
  convertFaithToCrystals,
  cultivateUpperRealm,
  descendImmortalAvatar,
  sendImmortalWhisper,
  setUpperFactionMode,
  shatterVoidAndAscend,
  tickUpperRealmSeason,
  travelUpperDomain,
  triggerAscendedReunion,
} from '../system10';

function makeAscendedState() {
  let s = createInitialGameState(
    {
      name: 'Xiao Chen',
      gender: 'male',
      hairStyle: 'noble',
      facialMark: 'dao',
      robePalette: 'ivory_jade',
      rootTier: 'heavenly',
      rootElements: ['Metal'],
      rootVariant: null,
      fateTraitId: 'celestial_orphan',
    },
    1000,
  );
  s.cultivator.qiPath = { tierIndex: 6, subRealm: 10, storedQi: 2_000_000, mastered: true };
  s.stronghold.vaultStones = ASCENSION_ALTAR_COST + 5000;
  s = buildAscensionAltar(s);
  s = shatterVoidAndAscend(s, null, 'Azure Qilin Cub', 'Lin Feng');
  return s;
}

describe('System 10: Upper Immortal Realm & Cross-Realm Dynasty', () => {
  it('completes Pre-Ascension Prep (Lv.5 Altar, 3 Edicts) and Shatters the Void', () => {
    const s = makeAscendedState();
    expect(s.upperRealm.altarBuilt).toBe(true);
    expect(s.upperRealm.unlocked).toBe(true);
    expect(s.upperRealm.emergencyEdictsRemaining).toBe(3);
    expect(s.upperRealm.immortalRealm).toBe(8);
    expect(s.upperRealm.immortalCrystals).toBe(250);
    expect(s.upperRealm.incenseFaith).toBe(600);
    expect(s.stronghold.vaultStones).toBe(5000);
  });

  it('supports Upper Realm cultivation, 4 Heavenly Domains, Dao Laws, breakthroughs, and dual economy', () => {
    let s = makeAscendedState();
    s = travelUpperDomain(s, 'nine_stars_immortal_continent');
    expect(s.upperRealm.domain).toBe('nine_stars_immortal_continent');

    s = convertFaithToCrystals(s, 100);
    expect(s.upperRealm.incenseFaith).toBe(500);
    expect(s.upperRealm.immortalCrystals).toBe(260);

    s = burnFaithForDao(s);
    expect(s.upperRealm.daoBoostSeasons).toBe(2);

    // Cultivate until Earth Immortal Qi req (50M) met
    for (let i = 0; i < 4; i++) {
      s = cultivateUpperRealm(s, 'sword');
    }
    expect(s.upperRealm.immortalQi).toBeGreaterThanOrEqual(50_000_000);
    s = attemptUpperBreakthrough(s);
    expect(s.upperRealm.trueImmortalStage).toBe(2);

    // Immortal Dynasty requires Tier 10+ (Golden Immortal)
    s = setUpperFactionMode(s, 'immortal_dynasty', 'Cloud Emperor Dynasty');
    expect(s.upperRealm.factionMode).toBe('loose');
    s.upperRealm.immortalRealm = 10;
    s = setUpperFactionMode(s, 'immortal_dynasty', 'Cloud Emperor Dynasty');
    expect(s.upperRealm.factionMode).toBe('immortal_dynasty');
  });

  it('executes all 4 Cross-Realm Mirror actions, seasonal Faith, Ascended Reunions, and Rival Immortal King charter wars', () => {
    let s = makeAscendedState();
    s.upperRealm.immortalCrystals = 3000;
    const canglan = s.upperRealm.ownedLowerRealms.find((r) => r.id === 'canglan')!;
    expect(calcLowerRealmFaith(canglan)).toBe(
      canglan.controlledRegions * 120 + canglan.vassalCount * 80 + canglan.ancestralPrestige * 15,
    );

    s = sendImmortalWhisper(s, 'canglan', 'expand');
    expect(s.upperRealm.ownedLowerRealms[0].whisperUsedThisYear).toBe(true);

    s = bestowLowerRelic(s, 'canglan', 'heaven');
    expect(s.upperRealm.ownedLowerRealms[0].relicUsedThisSeason).toBe(true);

    s = blessLowerBloodline(s, 'canglan');
    expect(s.upperRealm.ownedLowerRealms[0].bloodlineBlessingYears).toBe(5);

    // Simulate proxy war cutting Faith by 50%, then Descend Avatar
    s.upperRealm.ownedLowerRealms[0].underProxyAttackBy = 'king_mo';
    const halved = calcLowerRealmFaith(s.upperRealm.ownedLowerRealms[0]);
    s.upperRealm.ownedLowerRealms[0].underProxyAttackBy = null;
    expect(halved).toBe(Math.round(calcLowerRealmFaith(s.upperRealm.ownedLowerRealms[0]) * 0.5));
    s.upperRealm.ownedLowerRealms[0].underProxyAttackBy = 'king_mo';

    s = descendImmortalAvatar(s, 'canglan');
    expect(s.upperRealm.ownedLowerRealms[0].underProxyAttackBy).toBeNull();
    expect(s.upperRealm.avatarCooldownYears).toBe(5);
    expect(s.upperRealm.backlashYears).toBe(2);

    // Ascended Reunion
    s = triggerAscendedReunion(s);
    expect(s.upperRealm.ascendedReunions).toHaveLength(1);

    // Challenge Rival Immortal King Mo and seize Thousand-Venom Charter
    s.upperRealm.immortalRealm = 10;
    expect(calcUpperCombatPower(s)).toBeGreaterThan(4_800_000);
    s = challengeImmortalKing(s, 'king_mo');
    expect(s.upperRealm.rivalKings.find((k) => k.id === 'king_mo')!.defeated).toBe(true);
    expect(s.upperRealm.ownedLowerRealms.find((r) => r.id === 'thousand_venom')!.ownedByPlayer).toBe(true);

    // Seasonal Faith harvest & advanceSeason compatibility
    const faithBefore = s.upperRealm.incenseFaith;
    tickUpperRealmSeason(s, true);
    expect(s.upperRealm.incenseFaith).toBeGreaterThan(faithBefore);
    expect(s.upperRealm.avatarCooldownYears).toBe(4);
    expect(s.upperRealm.backlashYears).toBe(1);

    s = advanceSeason(s, 5000);
    expect(s.upperRealm.unlocked).toBe(true);
  });
});
