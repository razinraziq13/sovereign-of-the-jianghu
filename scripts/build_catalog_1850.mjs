import fs from 'node:fs';
import path from 'node:path';

const CSV_PATH = 'c:\\Users\\RAZIN\\Downloads\\sovereign_of_the_jianghu_1850_catalog.csv';
const OUT_PATH = path.resolve(process.cwd(), 'src/data/catalog_1850.json');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      // ignore
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  return rows;
}

const TIER_TO_LEVEL = {
  Mortal: 1,
  Earth: 2,
  Heaven: 3,
  Immortal: 4,
  Divine: 5,
};

function parseFirstInt(text, re) {
  const m = text.match(re);
  if (!m) return 0;
  return parseInt(m[1].replace(/,/g, ''), 10) || 0;
}

function inferStation(catalog, category, howToBuild) {
  if (catalog === 'Pill') {
    if (category === 'Forbidden & Blood' || /Blood Altar/i.test(howToBuild)) return 'blood_altar';
    return 'alchemy_hall';
  }
  if (catalog === 'Talisman') {
    if (category === 'Curse, Seal & Demonic' || /Cult Altar/i.test(howToBuild)) return 'blood_altar';
    return 'talisman_desk';
  }
  if (/^Weapon|^Armor|^Accessory/i.test(category)) return 'forging_pavilion';
  if (/^Relic/i.test(category) && /Forging Pavilion/i.test(howToBuild)) return 'forging_pavilion';
  return 'gather_or_shop';
}

function normalizeMaterialTag(rawName, tier) {
  const s = rawName.toLowerCase();
  const tierKey = (tier || 'mortal').toLowerCase();
  if (/qi-gathering herb|qi herb/.test(s)) {
    if (/10,000|primordial/.test(s)) return 'herb_qi_10000yr';
    if (/1,000/.test(s)) return 'herb_qi_1000yr';
    if (/100-yr/.test(s)) return 'herb_qi_100yr';
    return 'herb_qi_10yr';
  }
  if (/body\/blood herb|body herb/.test(s)) {
    if (/10,000|primordial/.test(s)) return 'herb_body_10000yr';
    if (/1,000/.test(s)) return 'herb_body_1000yr';
    if (/100-yr/.test(s)) return 'herb_body_100yr';
    return 'herb_body_10yr';
  }
  if (/soul-nourishing herb|soul herb/.test(s)) {
    if (/10,000|primordial/.test(s)) return 'herb_soul_10000yr';
    if (/1,000/.test(s)) return 'herb_soul_1000yr';
    if (/100-yr/.test(s)) return 'herb_soul_100yr';
    return 'herb_soul_10yr';
  }
  if (/venom\/yin herb|venom herb/.test(s)) {
    if (/10,000|primordial/.test(s)) return 'herb_venom_10000yr';
    if (/1,000/.test(s)) return 'herb_venom_1000yr';
    if (/100-yr/.test(s)) return 'herb_venom_100yr';
    return 'herb_venom_10yr';
  }
  if (/spirit spring water/.test(s)) return 'spirit_water';
  if (/spirit iron dust/.test(s)) return 'spirit_iron_dust';
  if (/cold jade powder/.test(s)) return 'cold_jade_powder';
  if (/blood essence/.test(s)) return 'blood_essence';
  if (/rare catalyst/.test(s)) return 'rare_catalyst';
  if (/beast core|essence core/.test(s)) return `beast_core_${tierKey}`;
  if (/spirit silk/.test(s)) return `spirit_silk_${tierKey}`;
  if (/spirit iron|cold jade ore|red copper|star-meteorite|immortal gold/.test(s)) {
    return `forging_ore_${tierKey}`;
  }
  if (/paper|scroll/.test(s)) return `talisman_paper_${tierKey}`;
  if (/ink|blood|venom/.test(s)) return `talisman_ink_${tierKey}`;
  return `mat_${tierKey}`;
}

function parseRecipe(howToBuild, tier, station) {
  if (station === 'gather_or_shop') return [];
  const afterColon = howToBuild.includes(':') ? howToBuild.split(':').slice(1).join(':') : howToBuild;
  const parts = afterColon.split('+').map((p) => p.trim());
  const recipe = [];
  for (const p of parts) {
    const m = p.match(/(?:Refine|Forge|Weave|Carve|Inscribe)?\s*(\d+)\s*x\s+(.+?)\.?$/i);
    if (m) {
      const qty = parseInt(m[1], 10);
      const tag = normalizeMaterialTag(m[2].replace(/\.$/, '').trim(), tier);
      const existing = recipe.find((r) => r.materialTag === tag);
      if (existing) existing.qty += qty;
      else recipe.push({ materialTag: tag, qty });
    }
  }
  if (recipe.length === 0 && /talisman/i.test(station)) {
    const t = tier.toLowerCase();
    return [
      { materialTag: `talisman_paper_${t}`, qty: 1 },
      { materialTag: `talisman_ink_${t}`, qty: 1 },
    ];
  }
  return recipe;
}

function extractStats(catalog, category, effectText) {
  const stats = {
    qi: 0,
    toxicity: 0,
    cp: 0,
    defense: 0,
    breakthroughPct: 0,
    lifespanYears: 0,
  };

  if (catalog === 'Pill') {
    if (category === 'Qi-Gathering' || category === 'Forbidden & Blood') {
      stats.qi = parseFirstInt(effectText, /\+(\d[\d,]*)\s*Qi/i);
    }
    if (category === 'Body-Tempering') {
      stats.qi = parseFirstInt(effectText, /\+(\d[\d,]*)\s*Body Tempering XP/i);
      stats.defense = parseFirstInt(effectText, /\+(\d+)%\s*Tribulation/i);
    }
    if (category === 'Breakthrough') {
      stats.breakthroughPct = parseFirstInt(effectText, /\+(\d+)%\s*Breakthrough/i);
    }
    if (category === 'Detox & Heart-Calming') {
      stats.toxicity = -parseFirstInt(effectText, /-(\d+)\s*Pill Toxicity/i);
    } else {
      const toxMatch = effectText.match(/\+(\d+)\s*(?:Pill\s*)?Toxicity/i);
      if (toxMatch) stats.toxicity = parseInt(toxMatch[1], 10);
    }
    if (category === 'Longevity & Soul') {
      stats.lifespanYears = parseFirstInt(effectText, /\+(\d+)\s*years/i);
    }
    if (category === 'Combat & Burst' || category === 'Forbidden & Blood') {
      const cpPct = parseFirstInt(effectText, /\+(\d+)%\s*Combat/i);
      if (cpPct) stats.cp = cpPct;
    }
  } else if (catalog === 'Item') {
    if (/^Weapon/i.test(category)) {
      stats.cp = parseFirstInt(effectText, /\+(\d[\d,]*)\s*Combat Rating/i);
    } else if (/^Armor/i.test(category)) {
      stats.defense = parseFirstInt(effectText, /\+(\d[\d,]*)\s*Defense/i);
      stats.cp = Math.round(stats.defense * 0.6);
    } else if (/^Herb/i.test(category)) {
      stats.qi = parseFirstInt(effectText, /\+(\d[\d,]*)\s*(?:raw Qi|Body XP)/i);
      const toxNeg = effectText.match(/-(\d+)\s*Toxicity/i);
      if (toxNeg) stats.toxicity = -parseInt(toxNeg[1], 10);
    } else if (/^Accessory/i.test(category)) {
      stats.cp = parseFirstInt(effectText, /\+(\d+)%/i) * 15;
    }
  } else if (catalog === 'Talisman') {
    if (category === 'Offensive Elemental') {
      stats.cp = parseFirstInt(effectText, /\+(\d[\d,]*)\s*instant/i);
    } else if (category === 'Defensive & Tribulation Ward') {
      stats.defense = parseFirstInt(effectText, /(\d+)%/i);
    }
  }
  return stats;
}

const raw = fs.readFileSync(CSV_PATH, 'utf8').replace(/^\uFEFF/, '');
const rows = parseCsv(raw);
const header = rows[0];
if (header[0] !== 'ID' || header.length < 8) {
  throw new Error(`Unexpected CSV header: ${JSON.stringify(header)}`);
}

const entries = [];
const idSet = new Set();
const nameSet = new Set();

for (let i = 1; i < rows.length; i++) {
  const [id, catalog, category, name, tier, effectText, howToBuild, basePriceRaw] = rows[i].map((s) => s.trim());
  if (idSet.has(id)) throw new Error(`Duplicate ID: ${id}`);
  if (nameSet.has(name)) throw new Error(`Duplicate name: ${name}`);
  if (/^Item\s+\d+$/i.test(name)) throw new Error(`Placeholder name detected: ${name}`);

  idSet.add(id);
  nameSet.add(name);

  const station = inferStation(catalog, category, howToBuild);
  const lvlMatch = howToBuild.match(/Lv\.(\d+)/i);
  const hallLevelReq = lvlMatch ? parseInt(lvlMatch[1], 10) : (TIER_TO_LEVEL[tier] ?? 1);
  const recipe = parseRecipe(howToBuild, tier, station);
  const stats = extractStats(catalog, category, effectText);
  const basePrice = parseInt(basePriceRaw, 10) || 10;

  entries.push({
    id,
    catalog,
    category,
    name,
    tier,
    effectText,
    stats,
    howToBuild,
    station,
    hallLevelReq,
    recipe,
    basePrice,
  });
}

const pillCount = entries.filter((e) => e.catalog === 'Pill').length;
const itemCount = entries.filter((e) => e.catalog === 'Item').length;
const talismanCount = entries.filter((e) => e.catalog === 'Talisman').length;

if (entries.length !== 1850 || pillCount !== 200 || itemCount !== 1500 || talismanCount !== 150) {
  throw new Error(`Count mismatch: total=${entries.length}, pills=${pillCount}, items=${itemCount}, talismans=${talismanCount}`);
}

fs.writeFileSync(OUT_PATH, JSON.stringify(entries), 'utf8');
const sizeKb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
console.log(`SUCCESS: Wrote ${entries.length} unique entries (${pillCount} Pills, ${itemCount} Items, ${talismanCount} Talismans) to ${OUT_PATH} (${sizeKb} KB)`);
