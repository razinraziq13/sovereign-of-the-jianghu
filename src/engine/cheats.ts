import { REALMS_CONFIG, getRealm } from './data';
import { calcQiPerTick, calcSubRealmStepCost, clamp, formatRealmLabel } from './formulas';
import { shatterVoidAndAscend } from './system10';
import type { DaoLawId, GameState } from './types';

export type CheatAction =
  | { type: 'add_stones'; amount: number }
  | { type: 'add_vault'; amount: number }
  | { type: 'add_qi'; amount: number }
  | { type: 'add_contrib_rumors' }
  | { type: 'refill_actions' }
  | { type: 'advance_qi_realm' }
  | { type: 'advance_body_realm' }
  | { type: 'guaranteed_breakthrough' }
  | { type: 'purge_afflictions' }
  | { type: 'add_lifespan' }
  | { type: 'shift_karma'; delta: number }
  | { type: 'shift_standing'; delta: number }
  | { type: 'max_skills' }
  | { type: 'unlock_upper_realm' }
  | { type: 'add_upper_resources' };

export function applyCheat(input: GameState, action: CheatAction): GameState {
  let next = structuredClone(input);

  switch (action.type) {
    case 'add_stones': {
      const amt = Math.max(0, Math.round(action.amount));
      next.cultivator.spiritStones += amt;
      next.lastEventMessage = `[Cheat] +${amt.toLocaleString()} Personal Spirit Stones.`;
      break;
    }
    case 'add_vault': {
      const amt = Math.max(0, Math.round(action.amount));
      next.stronghold.vaultStones += amt;
      next.lastEventMessage = `[Cheat] +${amt.toLocaleString()} Org Vault Stones.`;
      break;
    }
    case 'add_qi': {
      const amt = Math.max(0, Math.round(action.amount));
      next.cultivator.qiReserve += amt;
      next.lastEventMessage = `[Cheat] +${amt.toLocaleString()} Qi Reserve.`;
      break;
    }
    case 'add_contrib_rumors': {
      next.cultivator.contribution += 1000;
      next.cultivator.rumors += 20;
      next.lastEventMessage = '[Cheat] +1,000 Contribution and +20 Rumors.';
      break;
    }
    case 'refill_actions': {
      next.calendar.actionsRemaining = Math.max(next.calendar.actionsRemaining, 10);
      next.lastEventMessage = '[Cheat] Actions refilled to 10.';
      break;
    }
    case 'advance_qi_realm': {
      const maxTier = REALMS_CONFIG.realms.length - 1;
      if (next.cultivator.qiPath.tierIndex < maxTier) {
        const newTier = next.cultivator.qiPath.tierIndex + 1;
        const realmDef = getRealm(newTier);
        next.cultivator.qiPath.tierIndex = newTier;
        next.cultivator.qiPath.subRealm = 1;
        next.cultivator.qiPath.storedQi = 0;
        if (realmDef.isEternal) next.cultivator.isEternal = true;
        else next.cultivator.lifespan += realmDef.lifespanBonus;
      } else {
        next.cultivator.qiPath.subRealm = 10;
        next.cultivator.qiPath.storedQi = calcSubRealmStepCost(maxTier);
        next.cultivator.isEternal = true;
      }
      next.calendar.seasonQiRate = calcQiPerTick(next);
      next.lastEventMessage = `[Cheat] Qi Realm set to ${formatRealmLabel(next.cultivator.qiPath, 'qi')}.`;
      break;
    }
    case 'advance_body_realm': {
      const maxTier = REALMS_CONFIG.realms.length - 1;
      if (next.cultivator.bodyPath.tierIndex < maxTier) {
        next.cultivator.bodyPath.tierIndex += 1;
        next.cultivator.bodyPath.subRealm = 1;
        next.cultivator.bodyPath.storedQi = 0;
      } else {
        next.cultivator.bodyPath.subRealm = 10;
        next.cultivator.bodyPath.storedQi = calcSubRealmStepCost(maxTier);
      }
      next.lastEventMessage = `[Cheat] Body Realm set to ${formatRealmLabel(next.cultivator.bodyPath, 'body')}.`;
      break;
    }
    case 'guaranteed_breakthrough': {
      next.cultivator.pendingBreakthroughBonus = 100;
      next.cultivator.qiPath.subRealm = 10;
      next.cultivator.qiPath.storedQi = calcSubRealmStepCost(next.cultivator.qiPath.tierIndex);
      next.lastEventMessage = '[Cheat] Ready for breakthrough with +100% odds bonus.';
      break;
    }
    case 'purge_afflictions': {
      next.cultivator.heartDemons = 0;
      next.cultivator.pillToxicity = 0;
      next.lastEventMessage = '[Cheat] Purged all Heart Demons and Pill Toxicity.';
      break;
    }
    case 'add_lifespan': {
      next.cultivator.lifespan += 100;
      if (next.cultivator.lifespan >= 1000) next.cultivator.isEternal = true;
      next.lastEventMessage = next.cultivator.isEternal
        ? '[Cheat] Eternal Lifespan granted!'
        : `[Cheat] +100 Lifespan (now ${next.cultivator.lifespan} Yrs).`;
      break;
    }
    case 'shift_karma': {
      next.cultivator.karma = clamp(next.cultivator.karma + action.delta, -100, 100);
      next.lastEventMessage = `[Cheat] Karma is now ${next.cultivator.karma}.`;
      break;
    }
    case 'shift_standing': {
      next.imperialCourt.standing = clamp(next.imperialCourt.standing + action.delta, -100, 100);
      next.lastEventMessage = `[Cheat] Imperial Standing is now ${next.imperialCourt.standing}.`;
      break;
    }
    case 'max_skills': {
      next.cultivator.governance = 100;
      next.cultivator.masterSkill = 100;
      for (const m of next.cultivator.ownedManuals) {
        m.mastery = 'Perfected';
        m.progress = 0;
      }
      next.lastEventMessage = '[Cheat] Governance 100, Master Skill 100, all owned manuals Perfected.';
      break;
    }
    case 'unlock_upper_realm': {
      next.cultivator.qiPath.tierIndex = Math.max(next.cultivator.qiPath.tierIndex, 6);
      next.cultivator.isEternal = true;
      next.cultivator.qiPath.subRealm = 10;
      next.cultivator.qiPath.mastered = true;
      next.upperRealm.altarBuilt = true;
      if (!next.upperRealm.unlocked) {
        next = shatterVoidAndAscend(
          next,
          next.relationships.spouseId,
          next.upperRealm.spiritBeast,
          next.relationships.heirs[0]?.name ?? 'Lin Feng',
        );
      }
      next.upperRealm.immortalCrystals += 5000;
      next.upperRealm.incenseFaith += 5000;
      next.lastEventMessage = '[Cheat] Upper Immortal Realm unlocked (+5,000 Crystals, +5,000 Faith)!';
      break;
    }
    case 'add_upper_resources': {
      next.upperRealm.immortalCrystals += 5000;
      next.upperRealm.incenseFaith += 5000;
      next.upperRealm.immortalQi += 100_000_000;
      const laws: DaoLawId[] = ['sword', 'space', 'time', 'flame', 'karma', 'chaos'];
      for (const law of laws) {
        next.upperRealm.daoLaws[law] = clamp(next.upperRealm.daoLaws[law] + 1, 0, 10);
      }
      next.lastEventMessage = '[Cheat] +5,000 Crystals, +5,000 Faith, +100M Immortal Qi, +1 All Dao Laws.';
      break;
    }
  }

  return next;
}
