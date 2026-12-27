import { getRootTier, ROOTS_CONFIG } from './data';
import type { ElementId, GameState, RootTierId, VariantId } from './types';

const VARIANT_BY_ELEMENT: Record<ElementId, VariantId> = {
  Metal: 'sword', Wood: 'lightning', Earth: 'sword', Water: 'ice', Fire: 'blood',
};

export function awakenSuccessor(state: GameState, tier: RootTierId, elements: ElementId[]) {
  const cultivator = state.cultivator;
  cultivator.rootTier = tier;
  cultivator.rootElements = [...new Set([...elements, ...ROOTS_CONFIG.elements])].slice(0, getRootTier(tier).elementCount);
  cultivator.rootVariant = tier === 'variant' ? VARIANT_BY_ELEMENT[cultivator.rootElements[0]] : null;
  cultivator.bodyPath = { tierIndex: 0, subRealm: 1, storedQi: 0, mastered: false };
  cultivator.pendingBreakthroughBonus = 0;
  state.relationships.spouseId = null;
  state.relationships.marriageType = null;
  for (const companion of state.relationships.companions) companion.married = false;
}
