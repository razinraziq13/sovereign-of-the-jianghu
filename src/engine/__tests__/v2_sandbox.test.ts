import { describe, expect, it } from 'vitest';
import { calcQiPerTick, calcSeasonalIncome } from '../formulas';
import {
  administerBusiness,
  advanceSeason,
  buyBusiness,
  conceiveOrAdoptHeir,
  courtCompanion,
  createInitialGameState,
  extractExpedition,
  marryCompanion,
  placeAuctionBid,
  pushExpeditionStage,
  refinePill,
  startExpedition,
  toggleBusinessManager,
  tutorHeir,
} from '../simulation';
import { deserializeSave } from '../storage';
import type { CharacterCreationConfig } from '../types';

const adultConfig: CharacterCreationConfig = {
  name: 'Shen Lin',
  gender: 'male',
  hairStyle: 'wild',
  facialMark: 'unmarked',
  robePalette: 'ivory_jade',
  rootTier: 'dual',
  rootElements: ['Metal', 'Water'],
  rootVariant: null,
  fateTraitId: 'golden_abacus',
};

describe('Phase 2 (V2 Deep Sandbox)', () => {
  it('handles 8 Jianghu Businesses with wages/upkeep before profit, manager toggle, and Tavern rumors', () => {
    let state = createInitialGameState(adultConfig, 1000);
    state.cultivator.age = 16;
    state.cultivator.spiritStones = 1000;

    state = buyBusiness(state, 'tavern_teahouse');
    expect(state.businesses.length).toBe(1);
    expect(state.cultivator.spiritStones).toBe(820);

    // Base seasonal income = 25 + 20 (Golden Abacus) = 45
    // Tavern operating with manager: +75 profit - 15 upkeep - 20 wage = +40 net => 85 total
    expect(calcSeasonalIncome(state)).toBe(85);

    state = advanceSeason(state, 2000);
    expect(state.cultivator.rumors).toBe(2);

    // Dismiss manager => idle loses upkeep (-15) and yields 0 rumors
    state = toggleBusinessManager(state, 'tavern_teahouse');
    expect(calcSeasonalIncome(state)).toBe(30); // 45 - 15

    // Administer personally => full +75 profit - 15 upkeep (no wage!) => 105
    state = administerBusiness(state, 'tavern_teahouse');
    expect(calcSeasonalIncome(state)).toBe(105);
  });

  it('supports Love Marriage (+40% Qi), Political Marriage (40-szn NAP + dowry), and Heir Age-10 blended root', () => {
    let loveState = createInitialGameState(adultConfig, 1000);
    loveState.cultivator.age = 16;
    loveState.cultivator.spiritStones = 500;
    const baseRate = calcQiPerTick(loveState);

    for (let i = 0; i < 3; i++) {
      loveState.calendar.actionsRemaining = 2;
      loveState = courtCompanion(loveState, 'su_waner');
    }
    expect(loveState.relationships.companions.find((c) => c.id === 'su_waner')?.affinity).toBe(85);
    loveState = marryCompanion(loveState, 'su_waner', 'love');
    expect(loveState.relationships.marriageType).toBe('love');
    expect(calcQiPerTick(loveState)).toBeCloseTo(baseRate * 1.4, 1);

    // Welcome & age heir 10 years -> blended root awakens
    loveState = conceiveOrAdoptHeir(loveState, 'Su Ling');
    loveState = tutorHeir(loveState, loveState.relationships.heirs[0].id);
    for (let s = 0; s < 40; s++) {
      loveState = advanceSeason(loveState, 5000 + s * 1000);
    }
    expect(loveState.relationships.heirs[0].age).toBe(10);
    expect(loveState.relationships.heirs[0].rootTier).not.toBeNull();

    // Political marriage
    let polState = createInitialGameState(adultConfig, 1000);
    polState.cultivator.age = 16;
    polState.cultivator.spiritStones = 100;
    polState = marryCompanion(polState, 'lin_qingqiu', 'political');
    expect(polState.cultivator.spiritStones).toBe(750);
    const linRival = polState.rivals.find((r) => r.orgId === 'lin_merchant_clan');
    expect(linRival?.nonAggressionSeasons).toBe(40);
  });

  it('refines pills from herbs and scales quality with Alchemy Hall level', () => {
    let state = createInitialGameState(adultConfig, 1000);
    state.cultivator.spiritStones = 200;
    state.cultivator.inventory.herb_qi_10yr = 1;
    state.stronghold.halls.alchemy_hall = 5;

    // Force high roll -> Perfect double-yield batch
    state = refinePill(state, 'recipe_qi_pill', () => 0.9);
    expect(state.cultivator.inventory.herb_qi_10yr ?? 0).toBe(0);
    expect(state.cultivator.inventory.qi_gathering_pill_mortal).toBe(2);
    expect(state.cultivator.spiritStones).toBe(165);
  });

  it('supports live Seasonal Auction bidding and winning', () => {
    let state = createInitialGameState(adultConfig, 1000);
    state.cultivator.spiritStones = 2000;
    const lot = state.auction.lots[0];
    const bid = Math.round(lot.currentBid * 1.15);

    // Force win (rng < 0.35)
    state = placeAuctionBid(state, 0, () => 0.1);
    expect(state.auction.lots[0].closed).toBe(true);
    expect(state.auction.lots[0].wonByPlayer).toBe(true);
    expect(state.cultivator.spiritStones).toBe(2000 - bid);
  });

  it('runs 5-stage push-your-luck Secret Realms with safe extraction and defeat loss', () => {
    let state = createInitialGameState(adultConfig, 1000);
    state = startExpedition(state, 'qinghe_tomb');
    expect(state.activeExpedition?.stage).toBe(1);

    // Win stages 1 & 2, then extract safely
    state = pushExpeditionStage(state, () => 0.01);
    expect(state.activeExpedition?.stage).toBe(2);
    expect(state.activeExpedition?.bankedStones).toBe(60);

    state = pushExpeditionStage(state, () => 0.01);
    expect(state.activeExpedition?.stage).toBe(3);
    const stonesBefore = state.cultivator.spiritStones;
    state = extractExpedition(state, false);
    expect(state.activeExpedition?.status).toBe('extracted');
    expect(state.cultivator.spiritStones).toBe(stonesBefore + 155);

    // Failure clears unextracted loot & adds Heart Demons
    state.calendar.actionsRemaining = 2;
    state = startExpedition(state, 'qinghe_tomb');
    state = pushExpeditionStage(state, () => 0.99);
    expect(state.activeExpedition?.status).toBe('defeated');
    expect(state.cultivator.heartDemons).toBeGreaterThanOrEqual(6);
  });

  it('migrates legacy v1 save envelopes cleanly to v2', () => {
    const v2 = createInitialGameState(adultConfig, 1234);
    const legacyState = { ...(v2 as unknown as Record<string, unknown>) };
    legacyState.version = 1;
    delete legacyState.businesses;
    delete legacyState.relationships;
    delete legacyState.rivals;
    delete legacyState.auction;
    delete legacyState.activeExpedition;

    const raw = JSON.stringify({
      schema: 'sovereign-of-the-jianghu',
      version: 1,
      savedAt: 1234,
      state: legacyState,
    });
    const migrated = deserializeSave(raw);
    expect(migrated.version).toBe(3);
    expect(Array.isArray(migrated.businesses)).toBe(true);
    expect(migrated.rivals.length).toBe(8);
    expect(migrated.auction.lots.length).toBe(3);
    expect(migrated.relationships.companions.length).toBe(6);
  });
});
