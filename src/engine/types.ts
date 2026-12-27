export type Gender = 'male' | 'female';
export type AgeStage = 'child' | 'youth' | 'grandmaster';
export type FacialMark = 'unmarked' | 'scar' | 'dao';
export type HairStyle = 'wild' | 'noble' | 'ascetic';
export type RobePalette = 'ivory_jade' | 'ink_bronze' | 'crimson_obsidian';

export type AlignmentBand = 'righteous' | 'neutral' | 'demonic';
export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
export type ScreenId = 'sanctuary' | 'stronghold' | 'city';

export type RootTierId = 'mortal' | 'mixed' | 'dual' | 'heavenly' | 'variant';
export type ElementId = 'Metal' | 'Wood' | 'Earth' | 'Water' | 'Fire';
export type VariantId = 'lightning' | 'ice' | 'sword' | 'blood';

export type OrgArchetypeId = 'clan' | 'sect' | 'cult' | 'gang';
export type HallId =
  | 'meditation_pavilion'
  | 'scripture_library'
  | 'alchemy_hall'
  | 'forging_pavilion'
  | 'mountain_array'
  | 'treasury_vault';

export type TechniqueSlot = 'qi_strike' | 'footwork' | 'body_art' | 'ultimate';
export type ManualRarity = 'Mortal' | 'Earth' | 'Heaven' | 'Immortal' | 'Forbidden';
export type ManualMastery = 'Beginner' | 'Proficient' | 'Perfected';
export type ShopId = 'city_shop' | 'sect_pavilion' | 'seasonal_auction' | 'black_market';

export interface RealmDef {
  id: string;
  tier: number;
  qiName: string;
  bodyName: string;
  qiReq: number;
  lifespanBonus: number;
  isEternal: boolean;
  baseCP: number;
  baseOdds: number;
  description: string;
}

export interface RootTierDef {
  id: RootTierId;
  name: string;
  qiMultiplier: number;
  elementCount: number;
  elementComposition: string;
  strength: string;
  drawback: string;
  distinctiveChoice: string;
}

export interface VariantDef {
  id: VariantId;
  name: string;
  bonus: string;
  drawback: string;
  counters: ElementId[];
  resistedBy: ElementId[];
  duelHeartDemonCost: number;
}

export interface FateTraitDef {
  id: string;
  name: string;
  summary: string;
  effectLabel: string;
  startingSpiritStones: number;
  startingKarma: number;
  startingHeartDemons: number;
  qiVeinBonus: number;
  comprehensionBonus?: number;
  daoCombatBonus?: number;
  incomeBonus?: number;
  heartDemonDecay?: number;
  manualId: string;
  startingItemId?: string;
}

export interface OrgArchetypeDef {
  id: OrgArchetypeId;
  name: string;
  hanzi: string;
  focus: string;
  succession: string;
  ranks: string[];
  beyondRank: string;
}

export interface RivalOrgDef {
  id: string;
  name: string;
  archetype: OrgArchetypeId;
  alignment: AlignmentBand;
  karmaBaseline: number;
  leader: string;
  focus: string;
  regionTier: number;
  joinMinKarma: number;
  joinMaxKarma: number;
}

export interface HallDef {
  id: HallId;
  name: string;
  maxLevel: number;
  role: string;
}

export interface ManualDef {
  id: string;
  name: string;
  category: 'heart_method' | 'combat' | 'craft' | 'forbidden';
  slot: TechniqueSlot | null;
  rarity: ManualRarity;
  element: ElementId;
  multiplier: number;
  qiRateBonus: number;
  heartDemonCost: number;
  description: string;
}

export interface ItemDef {
  id: string;
  name: string;
  kind: 'pill' | 'herb' | 'talisman';
  pillGrade: string;
  toxicity: number;
  effect: {
    type: 'qi_reserve' | 'breakthrough_bonus' | 'heart_demon' | 'purge_toxicity' | 'lifespan';
    amount: number;
  };
  description: string;
}

export interface ShopListing {
  kind: 'item' | 'manual';
  refId: string;
  price: number;
  contributionCost?: number;
}

export interface ShopDef {
  id: ShopId;
  name: string;
  tierLabel: string;
  requiresOrg: boolean;
  requiresDarkKarma: boolean;
  listings: ShopListing[];
}

export interface DilemmaEffects {
  spiritStones?: number;
  karma?: number;
  qiReserve?: number;
  heartDemons?: number;
  contribution?: number;
  itemId?: string;
  manualId?: string;
}

export interface DilemmaChoice {
  label: string;
  summary: string;
  effects: DilemmaEffects;
  requiresMinSpiritStones?: number;
  historyNote: string;
}

export interface DilemmaDef {
  id: string;
  title: string;
  stage: 'child' | 'apprentice' | 'adult';
  prompt: string;
  defaultChoiceIndex: number;
  choices: DilemmaChoice[];
}

export interface PathProgress {
  tierIndex: number; // 0..6
  subRealm: number; // 1..10
  storedQi: number; // progress toward next step (or 10th share for crossing)
  mastered: boolean; // true at tier 6, subRealm 10 once 10th share fills
}

export interface ManualOwned {
  id: string;
  mastery: ManualMastery;
  progress: number; // 0..100 within current mastery tier
}

export type CatalogKind = 'Pill' | 'Item' | 'Talisman';
export type CatalogTier = 'Mortal' | 'Earth' | 'Heaven' | 'Immortal' | 'Divine';
export type CraftStation = 'alchemy_hall' | 'forging_pavilion' | 'talisman_desk' | 'blood_altar' | 'gather_or_shop';
export type CraftQuality = 'impure' | 'standard' | 'pure' | 'perfect';
export type BatchAmount = 1 | 5 | 10 | 'max';
export type SellChannel = 'direct' | 'auction' | 'business' | 'donate';

export interface CatalogStats {
  qi: number;
  toxicity: number;
  cp: number;
  defense: number;
  breakthroughPct: number;
  lifespanYears: number;
}

export interface CatalogRecipeIngredient {
  materialTag: string;
  qty: number;
}

export interface CatalogEntry {
  id: string;
  catalog: CatalogKind;
  category: string;
  name: string;
  tier: CatalogTier;
  effectText: string;
  stats: CatalogStats;
  howToBuild: string;
  station: CraftStation;
  hallLevelReq: number;
  recipe: CatalogRecipeIngredient[];
  basePrice: number;
}

export interface SatchelStack {
  itemId: string;
  quality: CraftQuality;
  qty: number;
}

export interface CultivatorState {
  id: string;
  name: string;
  gender: Gender;
  hairStyle: HairStyle;
  facialMark: FacialMark;
  robePalette: RobePalette;
  age: number;
  lifespan: number;
  isEternal: boolean;
  rootTier: RootTierId;
  rootElements: ElementId[];
  rootVariant: VariantId | null;
  fateTraitId: string;
  karma: number; // -100..100
  heartDemons: number; // 0..100
  pillToxicity: number; // 0..100
  spiritStones: number;
  contribution: number;
  rumors: number;
  governance: number; // 0..100, boosts direct sell price
  masterSkill: number; // 0..100, boosts Perfect craft odds
  qiPath: PathProgress;
  bodyPath: PathProgress;
  qiReserve: number;
  pendingBreakthroughBonus: number;
  ownedManuals: ManualOwned[];
  equippedHeartMethodId: string | null;
  equippedSlots: Record<TechniqueSlot, string | null>;
  equippedGear: {
    weapon: string | null;
    armor: string | null;
    accessory: string | null;
  };
  inventory: Record<string, number>;
  satchel: SatchelStack[];
  alive: boolean;
  deathCause: string | null;
}

export interface StrongholdState {
  orgId: string | null;
  orgName: string | null;
  archetype: OrgArchetypeId | null;
  isFounder: boolean;
  rank: number; // 1..10 (11 = Supreme Ancestor)
  halls: Record<HallId, number>;
  stewardName: string;
  seclusionSpendingLimit: number;
  vaultStones: number;
  scholarlyMaster: boolean;
}

export interface HistoryEntry {
  milestone?: boolean;
  id: string;
  year: number;
  season: Season;
  age: number;
  category:
    | 'life'
    | 'breakthrough'
    | 'dilemma'
    | 'organization'
    | 'economy'
    | 'seclusion'
    | 'family'
    | 'expedition'
    | 'rival'
    | 'war'
    | 'tournament'
    | 'legacy'
    | 'imperial'
    | 'travel'
    | 'upper_realm';
  summary: string;
  faction?: string;
}

export interface CalendarState {
  year: number;
  seasonIndex: number; // 0 Spring, 1 Summer, 2 Autumn, 3 Winter
  actionsRemaining: number;
  maxActions: number;
  seasonQiRate: number; // fixed Qi/sec for the current season
  seasonCreditedSeconds: number; // 0..600
  lastCreditedAt: number; // epoch ms
  activeDilemmaId: string;
  dilemmaResolvedChoice: number | null;
  seenDilemmaIds: string[];
}

export interface BusinessDef {
  id: string;
  name: string;
  hanzi: string;
  purchaseCost: number;
  upkeep: number;
  managerWage: number;
  baseProfit: number;
  karmaShift: number;
  specialYield: string;
  specialAmount: number;
  role: string;
}

export interface OwnedBusiness {
  businessId: string;
  level: number;
  hasManager: boolean;
  administeredThisSeason: boolean;
}

export interface CompanionDef {
  id: string;
  name: string;
  gender: Gender;
  orgId: string;
  portraitPath: string;
  rootTier: RootTierId;
  elements: ElementId[];
  dowryStones: number;
  dowryManualId: string;
  temperament: string;
  bio: string;
}

export interface CompanionRecord {
  id: string;
  affinity: number; // 0..100
  married: boolean;
  realmTier: number;
  combatPower: number;
  bottlenecked: boolean;
  pendingBreakthrough: boolean;
  equippedWeaponId: string | null;
  equippedArmorId: string | null;
  equippedManualIds: string[];
}

export interface HeirRecord {
  id: string;
  name: string;
  age: number;
  rootTier: RootTierId | null; // null until Age 10 awakening
  elements: ElementId[];
  aptitude: number; // 0..100
  cultivationLevel: number;
  combatPower: number;
  equippedWeaponId: string | null;
  equippedArmorId: string | null;
}

export interface RelationshipsState {
  companions: CompanionRecord[];
  spouseId: string | null;
  marriageType: 'love' | 'political' | null;
  heirs: HeirRecord[];
}

export interface RivalOrgState {
  orgId: string;
  power: number;
  treasury: number;
  spiritVeins: number;
  attitude: number; // -100..100 toward player
  nonAggressionSeasons: number;
  arrayDisabled: boolean;
  discordSeasons: number;
  vassalized: boolean;
  tradePact: boolean;
  lastAction: string;
}

export interface SpyRecord {
  orgId: string;
  method: 'disciple' | 'insider';
  cover: number; // 0..100
  active: boolean;
}

export type FormationKind = 'flying_sword' | 'iron_wall' | 'shadow_ambush';

export interface ActiveWarState {
  targetOrgId: string;
  phase: 1 | 2 | 3 | 'finished';
  phase1Formation: FormationKind | null;
  enemyFormation: FormationKind;
  phase1Score: number;
  phase2Score: number;
  won: boolean | null;
  summaryLog: string[];
}

export interface TournamentState {
  year: number;
  bracket: 'youth' | 'sovereign';
  round: 1 | 2 | 3;
  status: 'idle' | 'active' | 'won' | 'eliminated';
  opponentName: string;
  opponentCP: number;
  opponentElement: ElementId;
  log: string[];
}

export interface CustomSignatureArt {
  id: string;
  name: string;
  slot: TechniqueSlot;
  rarity: ManualRarity;
  element: ElementId;
  multiplier: number;
  heartDemonCost: number;
  parentIds: [string, string];
  creatorName: string;
}

export interface NatalArtifactDef {
  id: string;
  name: string;
  hanzi: string;
  alignment: AlignmentBand;
  bondCost: number;
  combatBonusPerTier: number;
  qiRateBonusPerTier: number;
  description: string;
}

export interface NatalArtifactState {
  id: string;
  bondTier: number;
}

export interface LegacyState {
  ascendedAncestors?: Array<{ name: string; year: number; realm: string; upperRealm: UpperRealmState }>;
  generation: number;
  lineageArts: CustomSignatureArt[];
  champions: Array<{ year: number; name: string; bracket: string }>;
  carriedMemory: string | null;
}

export interface AuctionLot {
  id: string;
  kind: 'item' | 'manual';
  refId: string;
  currentBid: number;
  leadingBidder: string;
  rivalMaxBid: number;
  closed: boolean;
  wonByPlayer: boolean;
}

export interface AuctionState {
  year: number;
  seasonIndex: number;
  lots: AuctionLot[];
}

export interface SecretRealmStageDef {
  stage: number;
  name: string;
  guardianCP: number;
  baseRisk: number;
  stones: number;
  herbId: string;
  rareManualId?: string;
}

export interface SecretRealmDef {
  id: string;
  name: string;
  hanzi: string;
  minTier: number;
  description: string;
  stages: SecretRealmStageDef[];
}

export interface ExpeditionState {
  realmId: string;
  stage: number; // 1..5 next stage to push
  bankedStones: number;
  bankedItems: Record<string, number>;
  bankedManuals: string[];
  status: 'active' | 'extracted' | 'defeated';
  lastLog: string;
}

export interface AlchemyRecipeDef {
  id: string;
  name: string;
  herbId: string;
  herbQty: number;
  stoneCost: number;
  outputItemId: string;
  baseToxicity: number;
}

export type RegionId = 'central' | 'north' | 'south' | 'east' | 'west';

export interface RegionDef {
  id: RegionId;
  name: string;
  hanzi: string;
  climate: string;
  dominantElements: ElementId[];
  secretRealms: string[];
  left: string;
  top: string;
}

export interface WorldOrg {
  id: string;
  name: string;
  region: RegionId;
  archetype: OrgArchetypeId;
  alignment: AlignmentBand;
  prestigeTier: 1 | 2 | 3 | 4 | 5;
  leaderName: string;
  leaderRealmTier: number;
  leaderAge: number;
  vaultStones: number;
  spiritVeins: number;
  disciples: number;
  power: number;
  halls: Record<HallId, number>;
  relations: number; // -100..100 with player
  vassalOfId: string | null;
  tradePartners: string[];
  active: boolean;
}

export interface GazetteEntry {
  id: string;
  year: number;
  season: Season;
  region: RegionId;
  kind: 'war' | 'diplomacy' | 'upgrade' | 'succession' | 'founded' | 'imperial' | 'upper_realm';
  headline: string;
}

export type NpcPersonality = 'Honorable' | 'Ambitious' | 'Greedy' | 'Devoted' | 'Ruthless' | 'Scholarly';
export type NpcBadgeType = 'pill_request' | 'spy_lead' | 'seat_duel' | 'coup_warning';

export type OrgJobId =
  | 'meditation_master'
  | 'library_master'
  | 'alchemy_master'
  | 'forging_master'
  | 'array_master'
  | 'treasury_master'
  | 'caravan_guard'
  | 'herb_gatherer'
  | 'spy_handler'
  | 'border_patrol'
  | 'branch_envoy'
  | 'dungeon_warden';

export interface CoreNpc {
  id: string;
  name: string;
  gender: Gender;
  portraitPath: string;
  personality: NpcPersonality;
  affinity: number; // 0..100
  loyalty: number; // 0..100
  ambition: number; // 0..100
  realmTier: number;
  combatPower: number;
  rank: number; // 1..9
  job: OrgJobId | null;
  equippedGear: string | null;
  memories: string[]; // up to 5
  badge: NpcBadgeType | null;
}

export interface TrialApplicant {
  id: string;
  name: string;
  gender: Gender;
  portraitPath: string;
  rootTier: RootTierId;
  personality: NpcPersonality;
  talentScore: number; // 1..100
  note: string;
}

export interface CouncilMotion {
  id: string;
  title: string;
  summary: string;
  votesFor: number;
  votesAgainst: number;
  resolved: boolean;
  outcome: string | null;
}

export interface DungeonCaptive {
  id: string;
  name: string;
  originOrg: string;
  realmTier: number;
  ransomValue: number;
  intelHint: string;
}

export interface OrgRosterState {
  coreNpcs: CoreNpc[];
  disciplePool: number;
  trialApplicants: TrialApplicant[];
  councilMotion: CouncilMotion;
  dungeonCaptives: DungeonCaptive[];
  lastPeakChampion: string | null;
}

export interface PersonalDisciple {
  npcId: string;
  name: string;
  gender: Gender;
  portraitPath: string;
  age: number;
  rootTier: RootTierId;
  personality: NpcPersonality;
  affinity: number;
  loyalty: number;
  ambition: number;
  combatPower: number;
  qiProgress: number;
  comprehension: number;
  isHeadDisciple: boolean;
  inheritedArts: string[];
  inheritedArtifactId: string | null;
  source: 'trials' | 'tavern' | 'road';
  isNemesis: boolean;
  defectedYear: number | null;
  nemesisReturnYear: number | null;
  nemesisReturned: boolean;
  nemesisDefeated: boolean;
  artCountAtDefection: number;
  nemesisOrgName: string | null;
}

export type ImperialTitleId =
  | 'none'
  | 'royal_alchemist'
  | 'grand_protector'
  | 'dynastic_advisor'
  | 'outlaw_overlord';

export interface ImperialRaidState {
  tier: number;
  enemyCP: number;
  note: string;
}

export interface ImperialCourtState {
  standing: number; // -100..+100
  activeTitle: ImperialTitleId;
  bountyStones: number;
  yearlyQuotaMet: boolean;
  threatsSuppressed: number;
  courtOverthrown: boolean;
  outlawedOrgIds: string[];
  pendingRaid: ImperialRaidState | null;
}

export type MountTier = 'None' | 'Mortal' | 'Earth' | 'Heaven';

export type RoadEncounterKind =
  | 'hidden_cave'
  | 'wounded_elder'
  | 'bandit_ambush'
  | 'wandering_master';

export interface RoadEncounterState {
  id: string;
  kind: RoadEncounterKind;
  region: RegionId;
  title: string;
  description: string;
  enemyCP: number;
  relicPrice: number;
  prodigyName: string;
}

export interface TavernProdigy {
  id: string;
  name: string;
  gender: Gender;
  portraitPath: string;
  age: number;
  rootTier: RootTierId;
  personality: NpcPersonality;
  affinity: number;
  talentScore: number;
}

export interface TravelState {
  currentRegion: RegionId;
  mountTier: MountTier;
  hasFlyingSword: boolean;
  activeEncounter: RoadEncounterState | null;
  tavernProdigy: TavernProdigy | null;
}

export type UpperDomainId =
  | 'azure_cloud_lower_heavens'
  | 'nine_stars_immortal_continent'
  | 'chaos_void_demon_abyss'
  | 'supreme_heavenly_court'
  | 'broken_sky_sea'
  | 'realm_borderlands';

export type DaoLawId = 'sword' | 'space' | 'time' | 'flame' | 'karma' | 'chaos';
export type UpperRealmStage = 'Early' | 'Mid' | 'Late' | 'Apex';
export type UpperFactionMode = 'loose' | 'super_sect' | 'immortal_dynasty';

export interface LowerRealmCharter {
  id: string;
  name: string;
  hanzi: string;
  ownedByPlayer: boolean;
  heirName: string;
  controlledRegions: number;
  vassalCount: number;
  ancestralPrestige: number;
  faithPerSeason: number;
  underProxyAttackBy: string | null;
  activeDirective: 'expand' | 'fortify' | 'alliance' | null;
  whisperUsedThisYear: boolean;
  relicUsedThisSeason: boolean;
  bloodlineBlessingYears: number;
  ownerKingId: string | null;
}

export interface AscendedElder {
  id: string;
  name: string;
  role: 'Heir' | 'Spouse' | 'Disciple';
  portraitPath: string;
  combatPower: number;
  inheritedArts: string[];
  ascendedYear: number;
}

export interface RivalImmortalKing {
  id: string;
  name: string;
  title: string;
  charterId: string;
  combatPower: number;
  defeated: boolean;
  lastAction: string;
}

export interface UpperRealmState {
  campaign?: import('./campaign').UpperCampaign;
  numberedStage?: number;
  frontier?: import('./frontier').FrontierState;
  crossings?: import('./crossings').CrossingsState;
  canglanOwnershipVerified?: boolean;
  trueImmortalStage?: number;
  province?: import('./province').ProvinceState;
  unlocked: boolean;
  altarBuilt: boolean;
  ascendedSpouseId: string | null;
  spiritBeast: string;
  emergencyEdictsRemaining: number;
  domain: UpperDomainId;
  immortalRealm: number; // 8..12
  immortalStage: UpperRealmStage;
  immortalQi: number;
  immortalCrystals: number;
  incenseFaith: number;
  daoLaws: Record<DaoLawId, number>;
  daoBoostSeasons: number;
  backlashYears: number;
  avatarCooldownYears: number;
  factionMode: UpperFactionMode;
  factionName: string;
  ascendedReunions: AscendedElder[];
  ownedLowerRealms: LowerRealmCharter[];
  rivalKings: RivalImmortalKing[];
}

export interface GameState {
  people?: Partial<Record<import('./people').PersonId, import('./people').PersonRecord>>;
  version: 3;
  cultivator: CultivatorState;
  stronghold: StrongholdState;
  calendar: CalendarState;
  businesses: OwnedBusiness[];
  relationships: RelationshipsState;
  rivals: RivalOrgState[];
  worldOrgs: WorldOrg[];
  gazette: GazetteEntry[];
  orgRoster: OrgRosterState;
  disciples: PersonalDisciple[];
  imperialCourt: ImperialCourtState;
  travel: TravelState;
  upperRealm: UpperRealmState;
  spies: SpyRecord[];
  activeWar: ActiveWarState | null;
  tournament: TournamentState | null;
  customArts: CustomSignatureArt[];
  natalArtifact: NatalArtifactState | null;
  tournamentRenownBonus: number;
  legacy: LegacyState;
  auction: AuctionState;
  activeExpedition: ExpeditionState | null;
  historyBook: HistoryEntry[];
  lastEventMessage: string | null;
}

export interface SaveEnvelope {
  schema: 'sovereign-of-the-jianghu';
  version: 1 | 2 | 3;
  savedAt: number;
  state: GameState;
}

export interface CharacterCreationConfig {
  name: string;
  gender: Gender;
  hairStyle: HairStyle;
  facialMark: FacialMark;
  robePalette: RobePalette;
  rootTier: RootTierId;
  rootElements: ElementId[];
  rootVariant: VariantId | null;
  fateTraitId: string;
}
