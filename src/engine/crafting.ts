import {
  getCatalogEntry,
  getGearSlotForEntry,
  isAuctionEligible,
  matchMaterialTag,
} from './catalog';
import { getCompanionDef, getRealm } from './data';
import { clamp } from './formulas';
import type {
  BatchAmount,
  CraftQuality,
  CraftStation,
  GameState,
  SatchelStack,
  SellChannel,
} from './types';

export interface QualitySpec {
  id: CraftQuality;
  label: string;
  altLabel: string;
  effectMult: number;
  priceMult: number;
  toxicityMult: number;
}

export const QUALITY_SPECS: Record<CraftQuality, QualitySpec> = {
  impure: {
    id: 'impure',
    label: 'Impure',
    altLabel: 'Common',
    effectMult: 0.8,
    priceMult: 0.7,
    toxicityMult: 1.0,
  },
  standard: {
    id: 'standard',
    label: 'Standard',
    altLabel: 'Fine',
    effectMult: 1.0,
    priceMult: 1.0,
    toxicityMult: 1.0,
  },
  pure: {
    id: 'pure',
    label: 'Pure',
    altLabel: 'Masterwork',
    effectMult: 1.35,
    priceMult: 1.8,
    toxicityMult: 0.7, // -30% Toxicity
  },
  perfect: {
    id: 'perfect',
    label: 'Perfect',
    altLabel: 'Spirit-Awakened',
    effectMult: 1.75,
    priceMult: 3.0,
    toxicityMult: 0.4, // -60% Toxicity
  },
};

export function addToSatchel(satchel: SatchelStack[], itemId: string, quality: CraftQuality, qty: number): void {
  if (qty <= 0) return;
  const existing = satchel.find((s) => s.itemId === itemId && s.quality === quality);
  if (existing) existing.qty += qty;
  else satchel.push({ itemId, quality, qty });
}

export function removeFromSatchel(
  satchel: SatchelStack[],
  itemId: string,
  quality: CraftQuality,
  qty: number,
): boolean {
  const idx = satchel.findIndex((s) => s.itemId === itemId && s.quality === quality);
  if (idx === -1 || satchel[idx].qty < qty) return false;
  satchel[idx].qty -= qty;
  if (satchel[idx].qty <= 0) satchel.splice(idx, 1);
  return true;
}

export function getStationHallLevel(state: GameState, station: CraftStation): number {
  if (station === 'alchemy_hall' || station === 'blood_altar') return Math.max(1, state.stronghold.halls.alchemy_hall);
  if (station === 'forging_pavilion') return Math.max(1, state.stronghold.halls.forging_pavilion);
  if (station === 'talisman_desk') return Math.max(1, Math.max(state.stronghold.halls.scripture_library, state.stronghold.halls.mountain_array));
  return 1;
}

export function calcPerfectCraftChance(
  state: GameState,
  station: CraftStation,
  blueprintBonus = 0,
): number {
  const hallLevel = getStationHallLevel(state, station);
  const scholarlyBonus = state.stronghold.scholarlyMaster ? 20 : 0;
  return Number(clamp(5 + 4 * hallLevel + 0.4 * state.cultivator.masterSkill + blueprintBonus + scholarlyBonus, 5, 85).toFixed(1));
}

export function rollCraftQuality(
  state: GameState,
  station: CraftStation,
  blueprintBonus = 0,
  rng: () => number = Math.random,
): CraftQuality {
  const perfectPct = calcPerfectCraftChance(state, station, blueprintBonus);
  const purePct = Math.min(92 - perfectPct, 18 + getStationHallLevel(state, station) * 3);
  const roll = rng() * 100;
  if (roll < perfectPct) return 'perfect';
  if (roll < perfectPct + purePct) return 'pure';
  if (roll < perfectPct + purePct + 35) return 'standard';
  return 'impure';
}

export function countMatchingMaterial(satchel: SatchelStack[], tag: string): number {
  let total = 0;
  for (const s of satchel) {
    const entry = getCatalogEntry(s.itemId);
    if (entry && matchMaterialTag(entry, tag)) total += s.qty;
  }
  return total;
}

function consumeMatchingMaterial(satchel: SatchelStack[], tag: string, needed: number): boolean {
  if (countMatchingMaterial(satchel, tag) < needed) return false;
  let remaining = needed;
  for (let i = satchel.length - 1; i >= 0 && remaining > 0; i--) {
    const stack = satchel[i];
    const entry = getCatalogEntry(stack.itemId);
    if (!entry || !matchMaterialTag(entry, tag)) continue;
    const take = Math.min(stack.qty, remaining);
    stack.qty -= take;
    remaining -= take;
    if (stack.qty <= 0) satchel.splice(i, 1);
  }
  return remaining === 0;
}

export function getMaxCraftableQty(state: GameState, itemId: string): number {
  const entry = getCatalogEntry(itemId);
  if (!entry || entry.station === 'gather_or_shop' || entry.recipe.length === 0) return 0;
  let maxQty = Infinity;
  for (const ing of entry.recipe) {
    const owned = countMatchingMaterial(state.cultivator.satchel, ing.materialTag);
    maxQty = Math.min(maxQty, Math.floor(owned / ing.qty));
  }
  return Number.isFinite(maxQty) ? Math.max(0, maxQty) : 0;
}

function resolveBatch(maxAvailable: number, batch: BatchAmount): number {
  if (batch === 'max') return maxAvailable;
  return Math.min(maxAvailable, batch);
}

export function buyCatalogItem(input: GameState, itemId: string, batch: BatchAmount = 1): GameState {
  const entry = getCatalogEntry(itemId);
  if (!entry || !input.cultivator.alive) return input;
  const maxAfford = Math.floor(input.cultivator.spiritStones / Math.max(1, entry.basePrice));
  const qty = resolveBatch(maxAfford, batch);
  if (qty <= 0) return input;

  const next = structuredClone(input);
  next.cultivator.spiritStones -= entry.basePrice * qty;
  addToSatchel(next.cultivator.satchel, entry.id, 'standard', qty);
  next.lastEventMessage = `Purchased ${qty}x ${entry.name} for ${entry.basePrice * qty} Spirit Stones.`;
  return next;
}

export function batchCraftCatalogItem(
  input: GameState,
  itemId: string,
  batch: BatchAmount,
  rng: () => number = Math.random,
): { state: GameState; crafted: number; qualities: Record<CraftQuality, number> } {
  const entry = getCatalogEntry(itemId);
  const emptyCounts: Record<CraftQuality, number> = { impure: 0, standard: 0, pure: 0, perfect: 0 };
  if (!entry || !input.cultivator.alive || entry.station === 'gather_or_shop') {
    return { state: input, crafted: 0, qualities: emptyCounts };
  }
  const maxQty = getMaxCraftableQty(input, itemId);
  const qty = resolveBatch(maxQty, batch);
  if (qty <= 0) return { state: input, crafted: 0, qualities: emptyCounts };

  const next = structuredClone(input);
  const counts: Record<CraftQuality, number> = { impure: 0, standard: 0, pure: 0, perfect: 0 };

  for (let i = 0; i < qty; i++) {
    for (const ing of entry.recipe) {
      consumeMatchingMaterial(next.cultivator.satchel, ing.materialTag, ing.qty);
    }
    const q = rollCraftQuality(next, entry.station, 0, rng);
    counts[q] += 1;
    addToSatchel(next.cultivator.satchel, entry.id, q, 1);
  }

  next.cultivator.masterSkill = clamp(next.cultivator.masterSkill + Math.min(8, Math.ceil(qty * 0.4)), 0, 100);
  const summary = (Object.entries(counts) as Array<[CraftQuality, number]>)
    .filter(([, n]) => n > 0)
    .map(([q, n]) => `${n} ${QUALITY_SPECS[q].label}`)
    .join(', ');
  next.lastEventMessage = `Crafted ${qty}x ${entry.name} (${summary}).`;
  return { state: next, crafted: qty, qualities: counts };
}

export function batchUseSatchelItem(
  input: GameState,
  itemId: string,
  quality: CraftQuality,
  batch: BatchAmount,
): GameState {
  const entry = getCatalogEntry(itemId);
  const stack = input.cultivator.satchel.find((s) => s.itemId === itemId && s.quality === quality);
  if (!entry || !stack || !input.cultivator.alive) return input;

  const gearSlot = getGearSlotForEntry(entry);
  if (gearSlot) {
    const next = structuredClone(input);
    next.cultivator.equippedGear[gearSlot] = entry.id;
    next.lastEventMessage = `Equipped ${entry.name} (${QUALITY_SPECS[quality].label}) in ${gearSlot} slot.`;
    return next;
  }

  const qty = resolveBatch(stack.qty, batch);
  if (qty <= 0) return input;

  const spec = QUALITY_SPECS[quality];
  const next = structuredClone(input);
  removeFromSatchel(next.cultivator.satchel, itemId, quality, qty);

  const qiGain = Math.round(entry.stats.qi * spec.effectMult) * qty;
  const btBonus = Math.round(entry.stats.breakthroughPct * spec.effectMult) * qty;
  const lifeGain = Math.round(entry.stats.lifespanYears * spec.effectMult) * qty;
  const toxDelta =
    entry.stats.toxicity < 0
      ? Math.round(entry.stats.toxicity * spec.effectMult) * qty
      : Math.round(entry.stats.toxicity * spec.toxicityMult) * qty;

  if (qiGain > 0) next.cultivator.qiReserve += qiGain;
  if (btBonus > 0) next.cultivator.pendingBreakthroughBonus += btBonus;
  if (lifeGain > 0 && !next.cultivator.isEternal) next.cultivator.lifespan += lifeGain;
  if (toxDelta !== 0) next.cultivator.pillToxicity = clamp(next.cultivator.pillToxicity + toxDelta, 0, 100);
  if (entry.category === 'Detox & Heart-Calming') {
    const demonPurge = Math.max(4, Math.round(8 * spec.effectMult)) * qty;
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons - demonPurge, 0, 100);
  }
  if (entry.category === 'Forbidden & Blood') {
    next.cultivator.heartDemons = clamp(next.cultivator.heartDemons + 8 * qty, 0, 100);
    next.cultivator.karma = clamp(next.cultivator.karma - 5 * qty, -100, 100);
  }

  next.lastEventMessage = `Used ${qty}x ${entry.name} (${spec.label}).`;
  return next;
}

export function calcSellPayout(
  state: GameState,
  itemId: string,
  quality: CraftQuality,
  qty: number,
  channel: SellChannel,
  rng: () => number = Math.random,
): { payout: number; fee: number; eligible: boolean; reason?: string } {
  const entry = getCatalogEntry(itemId);
  if (!entry || qty <= 0) return { payout: 0, fee: 0, eligible: false, reason: 'Item not found.' };
  const qMult = QUALITY_SPECS[quality].priceMult;
  const unitVal = entry.basePrice * qMult;

  if (channel === 'direct') {
    const govMult = 1 + 0.003 * state.cultivator.governance;
    return { payout: Math.round(unitVal * 0.7 * govMult * qty), fee: 0, eligible: true };
  }

  if (channel === 'auction') {
    if (!isAuctionEligible(entry, quality)) {
      return {
        payout: 0,
        fee: 0,
        eligible: false,
        reason: 'Auction requires Pure/Perfect pills, Heaven+ gear, or manuals.',
      };
    }
    const gross = unitVal * (1.5 + rng() * 1.0) * qty;
    const ownsAuction = state.businesses.some((b) => b.businessId === 'auction_house');
    const feeRate = ownsAuction ? 0 : 0.15;
    const fee = Math.round(gross * feeRate);
    return { payout: Math.round(gross) - fee, fee, eligible: true };
  }

  if (channel === 'business') {
    const isApoth = entry.catalog === 'Pill' || entry.category.startsWith('Herb');
    const hasApoth = state.businesses.some((b) => b.businessId === 'alchemy_apothecary');
    const hasForge = state.businesses.some((b) => b.businessId === 'spirit_forge');
    if (isApoth && !hasApoth) {
      return { payout: 0, fee: 0, eligible: false, reason: 'Requires Alchemy Apothecary business.' };
    }
    if (!isApoth && !hasForge) {
      return { payout: 0, fee: 0, eligible: false, reason: 'Requires Spirit Forge business.' };
    }
    return { payout: Math.round(unitVal * 1.35 * qty), fee: 0, eligible: true };
  }

  // donate -> Org Vault for Contribution
  return { payout: Math.round(unitVal * qty), fee: 0, eligible: true };
}

export function batchSellSatchelItem(
  input: GameState,
  itemId: string,
  quality: CraftQuality,
  batch: BatchAmount,
  channel: SellChannel,
  rng: () => number = Math.random,
): GameState {
  const stack = input.cultivator.satchel.find((s) => s.itemId === itemId && s.quality === quality);
  const entry = getCatalogEntry(itemId);
  if (!stack || !entry || !input.cultivator.alive) return input;
  const qty = resolveBatch(stack.qty, batch);
  const calc = calcSellPayout(input, itemId, quality, qty, channel, rng);
  if (!calc.eligible || qty <= 0) {
    const next = structuredClone(input);
    next.lastEventMessage = calc.reason ?? 'Cannot sell on this channel.';
    return next;
  }

  const next = structuredClone(input);
  removeFromSatchel(next.cultivator.satchel, itemId, quality, qty);
  if (channel === 'donate') {
    const contrib = Math.max(1, Math.round(calc.payout / 10));
    next.stronghold.vaultStones += calc.payout;
    next.cultivator.contribution += contrib;
    next.lastEventMessage = `Donated ${qty}x ${entry.name} to Org Vault (+${calc.payout} Vault, +${contrib} Contrib).`;
  } else {
    next.cultivator.spiritStones += calc.payout;
    next.lastEventMessage = `Sold ${qty}x ${entry.name} via ${channel} (+${calc.payout} Personal Stones${calc.fee ? `, fee ${calc.fee}` : ''}).`;
  }
  return next;
}

export function batchGiftSatchelItem(
  input: GameState,
  itemId: string,
  quality: CraftQuality,
  batch: BatchAmount,
  targetKind: 'companion' | 'heir',
  targetId: string,
): GameState {
  const stack = input.cultivator.satchel.find((s) => s.itemId === itemId && s.quality === quality);
  const entry = getCatalogEntry(itemId);
  if (!stack || !entry || !input.cultivator.alive) return input;
  const qty = resolveBatch(stack.qty, batch);
  if (qty <= 0) return input;

  const next = structuredClone(input);
  removeFromSatchel(next.cultivator.satchel, itemId, quality, qty);
  const spec = QUALITY_SPECS[quality];
  const baseAff = Math.max(4, Math.round((entry.tier === 'Divine' ? 28 : entry.tier === 'Immortal' ? 22 : entry.tier === 'Heaven' ? 16 : entry.tier === 'Earth' ? 11 : 6) * spec.effectMult)) * qty;

  if (targetKind === 'companion') {
    const rec = next.relationships.companions.find((c) => c.id === targetId);
    const def = getCompanionDef(targetId);
    if (!rec || !def) return input;

    let affGain = baseAff;
    let note = '';
    if (entry.category.startsWith('Weapon')) {
      rec.equippedWeaponId = entry.id;
      rec.combatPower += Math.round(entry.stats.cp * spec.effectMult);
      note = ` equipped ${entry.name} (+${Math.round(entry.stats.cp * spec.effectMult)} CP)`;
    } else if (entry.category.startsWith('Armor')) {
      rec.equippedArmorId = entry.id;
      rec.combatPower += Math.round(entry.stats.cp * spec.effectMult);
      note = ` donned ${entry.name} (+${Math.round(entry.stats.cp * spec.effectMult)} CP)`;
    } else if (entry.category.startsWith('Manual')) {
      if (!rec.equippedManualIds.includes(entry.id)) rec.equippedManualIds.push(entry.id);
      rec.combatPower += 180;
      note = ` began studying ${entry.name} (+180 CP)`;
    } else if (entry.category === 'Breakthrough' && rec.bottlenecked) {
      affGain *= 2;
      rec.pendingBreakthrough = true;
      note = ' — 2x Affinity! Will attempt breakthrough next season';
    }
    rec.affinity = clamp(rec.affinity + affGain, 0, 100);
    next.lastEventMessage = `Gifted ${qty}x ${entry.name} to ${def.name} (+${affGain} Affinity)${note}.`;
    return next;
  }

  // Heir gifting
  const heir = next.relationships.heirs.find((h) => h.id === targetId);
  if (!heir) return input;
  if (entry.category.startsWith('Weapon')) {
    heir.equippedWeaponId = entry.id;
    heir.combatPower += Math.round(entry.stats.cp * spec.effectMult);
  } else if (entry.category.startsWith('Armor')) {
    heir.equippedArmorId = entry.id;
    heir.combatPower += Math.round(entry.stats.cp * spec.effectMult);
  } else {
    heir.aptitude = clamp(heir.aptitude + 4 * qty, 0, 100);
    heir.cultivationLevel += qty;
    heir.combatPower += 50 * qty;
  }
  next.lastEventMessage = `Gifted ${qty}x ${entry.name} to heir ${heir.name} (CP: ${heir.combatPower}).`;
  return next;
}

export function resolvePendingCompanionBreakthroughs(state: GameState): string[] {
  const logs: string[] = [];
  for (const rec of state.relationships.companions) {
    if (!rec.pendingBreakthrough) continue;
    rec.pendingBreakthrough = false;
    rec.bottlenecked = false;
    rec.realmTier = Math.min(6, rec.realmTier + 1);
    rec.combatPower = Math.round(rec.combatPower * 1.45 + 300);
    const def = getCompanionDef(rec.id);
    const realmName = getRealm(rec.realmTier).qiName;
    logs.push(`${def?.name ?? rec.id} broke through to ${realmName} after your gifted pill! (CP: ${rec.combatPower})`);
  }
  return logs;
}
