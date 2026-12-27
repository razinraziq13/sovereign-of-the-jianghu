import { describe, expect, it } from 'vitest';
import { CATALOG_1850, getCatalogEntry } from '../catalog';
import {
  addToSatchel,
  batchCraftCatalogItem,
  batchGiftSatchelItem,
  batchSellSatchelItem,
  batchUseSatchelItem,
  calcPerfectCraftChance,
  calcSellPayout,
  getMaxCraftableQty,
} from '../crafting';
import { calcCombatRating } from '../formulas';
import { advanceSeason, buyBusiness, createInitialGameState } from '../simulation';
import type { CharacterCreationConfig } from '../types';

const cfg: CharacterCreationConfig = {
  name: 'Xiao Yan',
  gender: 'male',
  hairStyle: 'wild',
  facialMark: 'unmarked',
  robePalette: 'ivory_jade',
  rootTier: 'dual',
  rootElements: ['Fire', 'Wood'],
  rootVariant: null,
  fateTraitId: 'golden_abacus',
};

describe('1,850-Entry Catalog & Crafting/Selling/Gifting Engine', () => {
  it('contains exactly 1,850 unique entries (200 Pills, 1,500 Items, 150 Talismans) with zero duplicates', () => {
    expect(CATALOG_1850.length).toBe(1850);
    expect(CATALOG_1850.filter((e) => e.catalog === 'Pill').length).toBe(200);
    expect(CATALOG_1850.filter((e) => e.catalog === 'Item').length).toBe(1500);
    expect(CATALOG_1850.filter((e) => e.catalog === 'Talisman').length).toBe(150);

    const ids = new Set(CATALOG_1850.map((e) => e.id));
    const names = new Set(CATALOG_1850.map((e) => e.name));
    expect(ids.size).toBe(1850);
    expect(names.size).toBe(1850);
    expect(CATALOG_1850.every((e) => !/^Item\s+\d+$/i.test(e.name))).toBe(true);
    expect(getCatalogEntry('PIL-001')?.name).toBe('Morning Dew Qi-Gathering Pill');
    expect(getCatalogEntry('TAL-150')?.tier).toBe('Divine');
  });

  it('computes Perfect craft chance formula and rolls quality batches accurately', () => {
    let state = createInitialGameState(cfg, 1000);
    state.stronghold.halls.alchemy_hall = 3;
    state.cultivator.masterSkill = 20;
    state.stronghold.scholarlyMaster = true;
    // 5 + 4*3 + 0.4*20 + 0 + 20 = 45
    expect(calcPerfectCraftChance(state, 'alchemy_hall', 0)).toBe(45);

    const maxCraft = getMaxCraftableQty(state, 'PIL-001');
    expect(maxCraft).toBeGreaterThanOrEqual(3);

    const res = batchCraftCatalogItem(state, 'PIL-001', 5, () => 0.01); // force Perfect (crafts up to max available)
    expect(res.crafted).toBeGreaterThanOrEqual(2);
    expect(res.qualities.perfect).toBe(res.crafted);
    expect(res.state.cultivator.satchel.find((s) => s.itemId === 'PIL-001' && s.quality === 'perfect')?.qty).toBe(res.crafted);

    // Using Perfect Morning Dew Pill: +350 * 1.75 = 613 Qi, +10 * 0.4 = +4 Tox
    const qiBefore = res.state.cultivator.qiReserve;
    const toxBefore = res.state.cultivator.pillToxicity;
    state = batchUseSatchelItem(res.state, 'PIL-001', 'perfect', 1);
    expect(state.cultivator.qiReserve).toBe(qiBefore + Math.round(350 * 1.75));
    expect(state.cultivator.pillToxicity).toBe(toxBefore + 4);
  });

  it('supports all 4 selling channels with correct fees, margins, and Vault donation', () => {
    let state = createInitialGameState(cfg, 1000);
    state.cultivator.age = 18;
    state.cultivator.governance = 100; // +30% direct sell
    state.cultivator.spiritStones = 2000;
    addToSatchel(state.cultivator.satchel, 'PIL-001', 'perfect', 2); // basePrice 80 * 3.0 = 240 unit value

    // Direct: 240 * 0.7 * 1.3 = 218.4 -> 218
    const direct = calcSellPayout(state, 'PIL-001', 'perfect', 1, 'direct');
    expect(direct.payout).toBe(218);

    // Auction without Auction House -> 15% fee
    const aucFee = calcSellPayout(state, 'PIL-001', 'perfect', 1, 'auction', () => 0.5); // 2.0x gross = 480, fee = 72, net = 408
    expect(aucFee.fee).toBe(72);
    expect(aucFee.payout).toBe(408);

    // With Auction House -> 0% fee
    state = buyBusiness(state, 'auction_house');
    const aucFree = calcSellPayout(state, 'PIL-001', 'perfect', 1, 'auction', () => 0.5);
    expect(aucFree.fee).toBe(0);
    expect(aucFree.payout).toBe(480);

    // Business stocking (+35% margin)
    state = buyBusiness(state, 'alchemy_apothecary');
    const biz = calcSellPayout(state, 'PIL-001', 'perfect', 1, 'business');
    expect(biz.payout).toBe(Math.round(240 * 1.35));

    // Donate to Org Vault
    state = batchSellSatchelItem(state, 'PIL-001', 'perfect', 1, 'donate');
    expect(state.stronghold.vaultStones).toBe(240);
    expect(state.cultivator.contribution).toBe(24);
  });

  it('equips gifted gear on player and NPCs and triggers Bottlenecked NPC breakthrough next season', () => {
    let state = createInitialGameState(cfg, 1000);
    addToSatchel(state.cultivator.satchel, 'ITM-0001', 'standard', 1); // Qinghe Sword (+120 CP)
    const cpBefore = calcCombatRating(state);
    state = batchUseSatchelItem(state, 'ITM-0001', 'standard', 1);
    expect(calcCombatRating(state)).toBe(cpBefore + 120);

    // Gift Qinghe Sword to Su Wan'er (bottlenecked)
    const suBefore = state.relationships.companions.find((c) => c.id === 'su_waner')!;
    const suCpBefore = suBefore.combatPower;
    state = batchGiftSatchelItem(state, 'ITM-0001', 'standard', 1, 'companion', 'su_waner');
    const suAfterGear = state.relationships.companions.find((c) => c.id === 'su_waner')!;
    expect(suAfterGear.combatPower).toBe(suCpBefore + 120);

    // Gift Pure Breakthrough Pill (PIL-026) -> 2x Affinity + pendingBreakthrough -> resolves next season!
    const affBefore = suAfterGear.affinity;
    const tierBefore = suAfterGear.realmTier;
    state = batchGiftSatchelItem(state, 'PIL-026', 'pure', 1, 'companion', 'su_waner');
    const suPending = state.relationships.companions.find((c) => c.id === 'su_waner')!;
    expect(suPending.pendingBreakthrough).toBe(true);
    expect(suPending.affinity).toBeGreaterThan(affBefore + 10); // 2x multiplier applied

    state = advanceSeason(state, 5000);
    const suAfter = state.relationships.companions.find((c) => c.id === 'su_waner')!;
    expect(suAfter.pendingBreakthrough).toBe(false);
    expect(suAfter.bottlenecked).toBe(false);
    expect(suAfter.realmTier).toBe(tierBefore + 1);
  });
});
