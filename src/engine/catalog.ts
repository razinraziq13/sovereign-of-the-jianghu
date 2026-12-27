import catalogRaw from '../data/catalog_1850.json';
import type { CatalogEntry, CatalogTier, SatchelStack } from './types';

export const CATALOG_1850: CatalogEntry[] = catalogRaw as CatalogEntry[];

export const CATALOG_BY_ID: Map<string, CatalogEntry> = new Map(
  CATALOG_1850.map((entry) => [entry.id, entry]),
);

export const CATALOG_TIERS: CatalogTier[] = ['Mortal', 'Earth', 'Heaven', 'Immortal', 'Divine'];

export const CATALOG_CATEGORIES: string[] = Array.from(
  new Set(CATALOG_1850.map((e) => e.category)),
);

export const MATERIAL_TAG_LABELS: Record<string, string> = {
  herb_qi_10yr: '10-Yr Qi-Gathering Herb',
  herb_qi_100yr: '100-Yr Qi-Gathering Herb',
  herb_qi_1000yr: '1,000-Yr Qi-Gathering Herb',
  herb_qi_10000yr: '10,000-Yr Qi-Gathering Herb',
  herb_body_10yr: '10-Yr Body/Blood Herb',
  herb_body_100yr: '100-Yr Body/Blood Herb',
  herb_body_1000yr: '1,000-Yr Body/Blood Herb',
  herb_body_10000yr: '10,000-Yr Body/Blood Herb',
  herb_soul_10yr: '10-Yr Soul-Nourishing Herb',
  herb_soul_100yr: '100-Yr Soul-Nourishing Herb',
  herb_soul_1000yr: '1,000-Yr Soul-Nourishing Herb',
  herb_soul_10000yr: '10,000-Yr Soul-Nourishing Herb',
  herb_venom_10yr: '10-Yr Venom/Yin Herb',
  herb_venom_100yr: '100-Yr Venom/Yin Herb',
  herb_venom_1000yr: '1,000-Yr Venom/Yin Herb',
  herb_venom_10000yr: '10,000-Yr Venom/Yin Herb',
  spirit_water: 'Spirit Spring Water',
  spirit_iron_dust: 'Spirit Iron Dust',
  cold_jade_powder: 'Cold Jade Powder',
  blood_essence: 'Blood Essence',
  rare_catalyst: 'Rare Catalyst',
  forging_ore_mortal: 'Mortal Forging Ore',
  forging_ore_earth: 'Earth Forging Ore',
  forging_ore_heaven: 'Heaven Forging Ore',
  forging_ore_immortal: 'Immortal Forging Ore',
  forging_ore_divine: 'Divine Forging Ore',
  spirit_silk_mortal: 'Mortal Spirit Silk',
  spirit_silk_earth: 'Earth Spirit Silk',
  spirit_silk_heaven: 'Heaven Spirit Silk',
  spirit_silk_immortal: 'Immortal Spirit Silk',
  spirit_silk_divine: 'Divine Spirit Silk',
  beast_core_mortal: 'Mortal Beast Core',
  beast_core_earth: 'Earth Beast Core',
  beast_core_heaven: 'Heaven Beast Core',
  beast_core_immortal: 'Immortal Beast Core',
  beast_core_divine: 'Divine Beast Core',
  talisman_paper_mortal: 'Mortal Talisman Paper',
  talisman_paper_earth: 'Earth Talisman Paper',
  talisman_paper_heaven: 'Heaven Talisman Paper',
  talisman_paper_immortal: 'Immortal Talisman Paper',
  talisman_paper_divine: 'Divine Talisman Paper',
  talisman_ink_mortal: 'Mortal Spirit Ink',
  talisman_ink_earth: 'Earth Spirit Ink',
  talisman_ink_heaven: 'Heaven Spirit Ink',
  talisman_ink_immortal: 'Immortal Spirit Ink',
  talisman_ink_divine: 'Divine Spirit Ink',
};

export function getCatalogEntry(id: string): CatalogEntry | undefined {
  return CATALOG_BY_ID.get(id);
}

export function matchMaterialTag(entry: CatalogEntry, tag: string): boolean {
  const tier = entry.tier.toLowerCase();
  if (tag === 'herb_qi_10yr') return entry.category === 'Herb (Qi-Gathering Herb)' && entry.tier === 'Mortal';
  if (tag === 'herb_qi_100yr') return entry.category === 'Herb (Qi-Gathering Herb)' && entry.tier === 'Earth';
  if (tag === 'herb_qi_1000yr') return entry.category === 'Herb (Qi-Gathering Herb)' && entry.tier === 'Heaven';
  if (tag === 'herb_qi_10000yr') return entry.category === 'Herb (Qi-Gathering Herb)' && (entry.tier === 'Immortal' || entry.tier === 'Divine');
  if (tag === 'herb_body_10yr') return entry.category === 'Herb (Body/Blood Herb)' && entry.tier === 'Mortal';
  if (tag === 'herb_body_100yr') return entry.category === 'Herb (Body/Blood Herb)' && entry.tier === 'Earth';
  if (tag === 'herb_body_1000yr') return entry.category === 'Herb (Body/Blood Herb)' && entry.tier === 'Heaven';
  if (tag === 'herb_body_10000yr') return entry.category === 'Herb (Body/Blood Herb)' && (entry.tier === 'Immortal' || entry.tier === 'Divine');
  if (tag === 'herb_soul_10yr') return entry.category === 'Herb (Soul-Nourishing Herb)' && entry.tier === 'Mortal';
  if (tag === 'herb_soul_100yr') return entry.category === 'Herb (Soul-Nourishing Herb)' && entry.tier === 'Earth';
  if (tag === 'herb_soul_1000yr') return entry.category === 'Herb (Soul-Nourishing Herb)' && entry.tier === 'Heaven';
  if (tag === 'herb_soul_10000yr') return entry.category === 'Herb (Soul-Nourishing Herb)' && (entry.tier === 'Immortal' || entry.tier === 'Divine');
  if (tag === 'herb_venom_10yr') return entry.category === 'Herb (Venom/Yin Herb)' && entry.tier === 'Mortal';
  if (tag === 'herb_venom_100yr') return entry.category === 'Herb (Venom/Yin Herb)' && entry.tier === 'Earth';
  if (tag === 'herb_venom_1000yr') return entry.category === 'Herb (Venom/Yin Herb)' && entry.tier === 'Heaven';
  if (tag === 'herb_venom_10000yr') return entry.category === 'Herb (Venom/Yin Herb)' && (entry.tier === 'Immortal' || entry.tier === 'Divine');

  if (tag.startsWith('forging_ore_')) return entry.category === 'Material (Forging Ore)' && tier === tag.slice(12);
  if (tag.startsWith('spirit_silk_')) return entry.category === 'Material (Spirit Wood & Silk)' && tier === tag.slice(12);
  if (tag.startsWith('beast_core_')) return entry.category === 'Material (Beast Core)' && tier === tag.slice(11);
  if (tag.startsWith('talisman_paper_')) return entry.category === 'Talisman Craft (Talisman Paper)' && tier === tag.slice(15);
  if (tag.startsWith('talisman_ink_')) return entry.category === 'Talisman Craft (Spirit Ink & Blood)' && tier === tag.slice(13);

  // Common catalysts satisfied by matching mortal/any consumables or spirit water/materials
  if (tag === 'spirit_water') return entry.category === 'Herb (Qi-Gathering Herb)' || entry.category === 'Gift (Spirit Tea & Fine Wine)';
  if (tag === 'spirit_iron_dust') return entry.category === 'Material (Forging Ore)';
  if (tag === 'cold_jade_powder') return entry.category === 'Material (Elemental Crystal)' || entry.category === 'Material (Forging Ore)';
  if (tag === 'blood_essence') return entry.category === 'Material (Beast Core)' || entry.category === 'Herb (Venom/Yin Herb)';
  if (tag === 'rare_catalyst') return entry.category === 'Material (Elemental Crystal)' || entry.category === 'Material (Beast Core)';
  return entry.category.toLowerCase().includes(tag.toLowerCase());
}

export function isAuctionEligible(entry: CatalogEntry, quality: string): boolean {
  if (entry.catalog === 'Pill' && (quality === 'pure' || quality === 'perfect')) return true;
  if (entry.tier === 'Heaven' || entry.tier === 'Immortal' || entry.tier === 'Divine') return true;
  if (entry.category.startsWith('Manual')) return true;
  return false;
}

export function getGearSlotForEntry(entry: CatalogEntry): 'weapon' | 'armor' | 'accessory' | null {
  if (entry.category.startsWith('Weapon')) return 'weapon';
  if (entry.category.startsWith('Armor')) return 'armor';
  if (entry.category.startsWith('Accessory')) return 'accessory';
  return null;
}

export function getStarterSatchel(): SatchelStack[] {
  return [
    { itemId: 'ITM-0651', quality: 'standard', qty: 10 }, // 10-Yr Dewleaf (Qi-Gathering)
    { itemId: 'ITM-0691', quality: 'standard', qty: 8 },  // 10-Yr Dewleaf (Body/Blood)
    { itemId: 'ITM-0731', quality: 'standard', qty: 6 },  // 10-Yr Dewleaf (Soul-Nourishing)
    { itemId: 'ITM-0771', quality: 'standard', qty: 4 },  // 10-Yr Dewleaf (Venom/Yin)
    { itemId: 'ITM-0811', quality: 'standard', qty: 12 }, // Mortal Black Iron (Forging Ore)
    { itemId: 'ITM-0851', quality: 'standard', qty: 10 }, // Mortal Black Iron (Spirit Wood & Silk)
    { itemId: 'ITM-0891', quality: 'standard', qty: 8 },  // Mortal Black Iron (Beast Core)
    { itemId: 'ITM-0931', quality: 'standard', qty: 6 },  // Mortal Black Iron (Elemental Crystal)
    { itemId: 'ITM-1121', quality: 'standard', qty: 10 }, // Yellow Hemp (Talisman Paper)
    { itemId: 'ITM-1161', quality: 'standard', qty: 10 }, // Yellow Hemp (Spirit Ink & Blood)
    { itemId: 'ITM-1301', quality: 'standard', qty: 4 },  // Qinghe Green (Spirit Tea)
    { itemId: 'PIL-001', quality: 'standard', qty: 3 },   // Morning Dew Qi-Gathering Pill
    { itemId: 'PIL-026', quality: 'pure', qty: 2 },       // Foundation Breakthrough Pill (Pure)
  ];
}
