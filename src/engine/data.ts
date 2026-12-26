import realmsJson from '../data/realms.json';
import rootsJson from '../data/roots.json';
import fateTraitsJson from '../data/fateTraits.json';
import factionsJson from '../data/factions.json';
import manualsJson from '../data/manuals.json';
import eventsJson from '../data/events.json';
import businessesJson from '../data/businesses.json';
import companionsJson from '../data/companions.json';
import secretRealmsJson from '../data/secretRealms.json';
import artifactsJson from '../data/artifacts.json';
import type {
  AlchemyRecipeDef,
  BusinessDef,
  CompanionDef,
  DilemmaDef,
  ElementId,
  FateTraitDef,
  HallDef,
  HallId,
  ItemDef,
  ManualDef,
  ManualRarity,
  NatalArtifactDef,
  OrgArchetypeDef,
  OrgArchetypeId,
  RealmDef,
  RivalOrgDef,
  RootTierDef,
  RootTierId,
  Season,
  SecretRealmDef,
  ShopDef,
  VariantDef,
  VariantId,
} from './types';

export const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const MAX_SEASON_PASSIVE_SECONDS = 600;
export const ACTION_TRAINING_SECONDS = 300;
export const BASE_QI_TICK = 2.0;

export const REALMS_CONFIG = realmsJson as {
  baseLifespan: number;
  subRealmCount: number;
  subRealmCpStep: number;
  realms: RealmDef[];
};

export const ROOTS_CONFIG = rootsJson as {
  elements: ElementId[];
  counterWheel: Record<ElementId, { counters: ElementId; resistedBy: ElementId }>;
  variants: VariantDef[];
  tiers: RootTierDef[];
};

export const FATE_TRAITS: FateTraitDef[] = fateTraitsJson.traits as FateTraitDef[];

export const FACTIONS_CONFIG = factionsJson as {
  archetypes: OrgArchetypeDef[];
  rankRequirements: Array<{
    rank: number;
    minTier: number;
    minSub: number;
    contributionReq: number;
    salary: number;
  }>;
  halls: HallDef[];
  rivalOrganizations: RivalOrgDef[];
};

export const MANUALS_CONFIG = manualsJson as {
  rarityMultipliers: Record<ManualRarity, number>;
  manuals: ManualDef[];
  items: ItemDef[];
  recipes: AlchemyRecipeDef[];
  shops: ShopDef[];
};

export const BUSINESSES: BusinessDef[] = businessesJson.businesses as BusinessDef[];
export const COMPANIONS: CompanionDef[] = companionsJson.companions as CompanionDef[];
export const SECRET_REALMS: SecretRealmDef[] = secretRealmsJson.secretRealms as SecretRealmDef[];
export const ALCHEMY_RECIPES: AlchemyRecipeDef[] = MANUALS_CONFIG.recipes;
export const NATAL_ARTIFACTS: NatalArtifactDef[] = artifactsJson.artifacts as NatalArtifactDef[];
export const TOURNAMENT_OPPONENTS = artifactsJson.tournamentOpponents as {
  youth: Array<{ name: string; title: string; cp: number; element: ElementId }>;
  sovereign: Array<{ name: string; title: string; cp: number; element: ElementId }>;
};

export const DILEMMAS: DilemmaDef[] = eventsJson.dilemmas as DilemmaDef[];

export function getArtifactDef(id: string | null | undefined): NatalArtifactDef | undefined {
  if (!id) return undefined;
  return NATAL_ARTIFACTS.find((a) => a.id === id);
}

export function getBusinessDef(id: string): BusinessDef | undefined {
  return BUSINESSES.find((b) => b.id === id);
}

export function getCompanionDef(id: string): CompanionDef | undefined {
  return COMPANIONS.find((c) => c.id === id);
}

export function getSecretRealmDef(id: string): SecretRealmDef | undefined {
  return SECRET_REALMS.find((r) => r.id === id);
}

export function getRecipeDef(id: string): AlchemyRecipeDef | undefined {
  return ALCHEMY_RECIPES.find((r) => r.id === id);
}

export function getRealm(tierIndex: number): RealmDef {
  return REALMS_CONFIG.realms[Math.max(0, Math.min(tierIndex, REALMS_CONFIG.realms.length - 1))];
}

export function getRootTier(id: RootTierId): RootTierDef {
  return ROOTS_CONFIG.tiers.find((t) => t.id === id) ?? ROOTS_CONFIG.tiers[1];
}

export function getVariantDef(id: VariantId | null): VariantDef | null {
  if (!id) return null;
  return ROOTS_CONFIG.variants.find((v) => v.id === id) ?? null;
}

export function getFateTrait(id: string): FateTraitDef {
  return FATE_TRAITS.find((t) => t.id === id) ?? FATE_TRAITS[0];
}

export function getArchetype(id: OrgArchetypeId): OrgArchetypeDef {
  return FACTIONS_CONFIG.archetypes.find((a) => a.id === id) ?? FACTIONS_CONFIG.archetypes[1];
}

export function getHallDef(id: HallId): HallDef {
  return FACTIONS_CONFIG.halls.find((h) => h.id === id) ?? FACTIONS_CONFIG.halls[0];
}

export function getManualDef(id: string): ManualDef | undefined {
  return MANUALS_CONFIG.manuals.find((m) => m.id === id);
}

export function getItemDef(id: string): ItemDef | undefined {
  return MANUALS_CONFIG.items.find((i) => i.id === id);
}

export function getDilemmaDef(id: string): DilemmaDef {
  return DILEMMAS.find((d) => d.id === id) ?? DILEMMAS[0];
}

export function getRankTitle(archetype: OrgArchetypeId | null, rank: number): string {
  if (!archetype) return 'Wandering Cultivator';
  const def = getArchetype(archetype);
  if (rank > 10) return def.beyondRank;
  return def.ranks[Math.max(0, Math.min(rank - 1, 9))];
}
