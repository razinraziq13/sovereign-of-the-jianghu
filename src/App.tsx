import { X } from 'lucide-react';
import { UpperSeasonReview } from './components/UpperSeasonReview';
import { PeopleModal } from './components/PeopleModal';
import { interactWithPerson, promisesDueThisSeason, type PersonId } from './engine/people';
import { applyCampaignAction } from './engine/campaign';
import { applyFrontierAction } from './engine/frontier';
import { applyCrossingAction } from './engine/crossings';
import { provinceAction } from './engine/province';
import { useDialogFocus } from './components/useDialogFocus';
import { useEffect, useState } from 'react';
import { AlchemyModal } from './components/AlchemyModal';
import { ArtifactArtModal } from './components/ArtifactArtModal';
import { BottomNav } from './components/BottomNav';
import { BusinessModal } from './components/BusinessModal';
import { CatalogCraftModal } from './components/CatalogCraftModal';
import { CheatModal } from './components/CheatModal';
import { CityHubScreen } from './components/CityHubScreen';
import { CreationScreen } from './components/CreationScreen';
import { FamilyModal } from './components/FamilyModal';
import { HistoryModal } from './components/HistoryModal';
import { ImperialCourtModal } from './components/ImperialCourtModal';
import { InventoryModal } from './components/InventoryModal';
import { LegacyModal } from './components/LegacyModal';
import { OrgRosterModal } from './components/OrgRosterModal';
import { SanctuaryScreen } from './components/SanctuaryScreen';
import { SaveModal } from './components/SaveModal';
import { SecretRealmModal } from './components/SecretRealmModal';
import { SkillsModal } from './components/SkillsModal';
import { StrongholdScreen } from './components/StrongholdScreen';
import { TopHud } from './components/TopHud';
import { TournamentModal } from './components/TournamentModal';
import { UpperRealmModal } from './components/UpperRealmModal';
import { WarEspionageModal } from './components/WarEspionageModal';
import { WorldMapModal } from './components/WorldMapModal';
import { applyCheat } from './engine/cheats';
import { toggleAmbience } from './engine/audio';
import {
  batchCraftCatalogItem,
  batchGiftSatchelItem,
  batchSellSatchelItem,
  batchUseSatchelItem,
  buyCatalogItem,
} from './engine/crafting';
import { getAlignmentBand } from './engine/formulas';
import {
  administerBusiness,
  advanceReviewedSeason,
  advanceSeason,
  advanceUpperSeason,
  allocateQi,
  attemptMajorBreakthrough,
  bondNatalArtifact,
  buyBusiness,
  buyShopItem,
  claimWarSpoils,
  conceiveOrAdoptHeir,
  continueAsHeir,
  courtCompanion,
  createInitialGameState,
  createSignatureArt,
  creditPassiveQi,
  declareSectWar,
  equipManual,
  extractExpedition,
  fightTournamentRound,
  formTradePact,
  foundOrganization,
  joinOrganization,
  marryCompanion,
  performAction,
  placeAuctionBid,
  plantSpy,
  promoteRank,
  pushExpeditionStage,
  refinePill,
  reincarnateSameWorld,
  resolveDilemma,
  resolveWarPhase1,
  resolveWarPhase2,
  runEspionageMission,
  runSeclusion,
  startExpedition,
  startTournament,
  toggleBusinessManager,
  tutorHeir,
  upgradeHall,
  useConsumable,
} from './engine/simulation';
import {
  assignNpcJob,
  decideTrialApplicant,
  resolveDungeonCaptive,
  resolveNpcBadge,
  runInternalPeakTournament,
  voteCouncilMotion,
} from './engine/roster';
import {
  claimImperialTitle,
  continueAsHeadDisciple,
  courtTavernProdigy,
  declareImperialOutlaw,
  designateHeadDisciple,
  duelNemesis,
  giftDisciplePill,
  overthrowImperialCourt,
  passDaoToDisciple,
  payImperialTribute,
  recruitDirectDisciple,
  resolveDragonGuardRaid,
  resolveRoadEncounter,
  suppressImperialThreat,
  travelToRegion,
  upgradeTravelGear,
} from './engine/system9';
import {
  attemptUpperBreakthrough,
  bestowLowerRelic,
  blessLowerBloodline,
  buildAscensionAltar,
  burnFaithForDao,
  challengeImmortalKing,
  convertFaithToCrystals,
  cultivateUpperRealm,
  descendImmortalAvatar,
  issueEmergencyEdict,
  mineImmortalCrystals,
  sendImmortalWhisper,
  setUpperFactionMode,
  shatterVoidAndAscend,
  triggerAscendedReunion,
} from './engine/system10';
import { clearLocalStorage, loadFromLocalStorage, saveToLocalStorage } from './engine/storage';
import type { CharacterCreationConfig, CraftStation, GameState, ScreenId } from './engine/types';

export default function App() {
  useDialogFocus();
  const [savedBoot, setSavedBoot] = useState<GameState | null>(() => loadFromLocalStorage());
  const [state, setState] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<ScreenId>('sanctuary');
  const [showSave, setShowSave] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showBusinesses, setShowBusinesses] = useState(false);
  const [showFamily, setShowFamily] = useState(false);
  const [showAlchemy, setShowAlchemy] = useState(false);
  const [showRealms, setShowRealms] = useState(false);
  const [showWar, setShowWar] = useState(false);
  const [showTournament, setShowTournament] = useState(false);
  const [showArtifactArt, setShowArtifactArt] = useState(false);
  const [showLegacy, setShowLegacy] = useState(false);
  const [showWorldMap, setShowWorldMap] = useState(false);
  const [showRoster, setShowRoster] = useState(false);
  const [showImperial, setShowImperial] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<PersonId | null>(null);
  const [showSeasonReview, setShowSeasonReview] = useState(false);
  const [showUpperRealm, setShowUpperRealm] = useState(false);
  const [showCheats, setShowCheats] = useState(false);
  const [codexStation, setCodexStation] = useState<'all' | CraftStation | null>(null);
  const [audioOn, setAudioOn] = useState(false);
  const [offlineNotice, setOfflineNotice] = useState<{ seconds: number; qi: number } | null>(null);

  const alignmentBand = state ? getAlignmentBand(state.cultivator.karma) : 'neutral';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', alignmentBand);
  }, [alignmentBand]);

  useEffect(() => {
    if (state) {
      saveToLocalStorage(state);
    }
  }, [state]);

  useEffect(() => {
    if (!state || !state.cultivator.alive) return;
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (!prev || !prev.cultivator.alive) return prev;
        const res = creditPassiveQi(prev, Date.now());
        return res.creditedSeconds > 0 ? res.state : prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [Boolean(state), state?.cultivator.alive]);

  useEffect(() => {
    if (!state?.lastEventMessage) return;
    const id = window.setTimeout(() => {
      setState((prev) => (prev ? { ...prev, lastEventMessage: null } : prev));
    }, 4500);
    return () => window.clearTimeout(id);
  }, [state?.lastEventMessage]);

  const handleStartNew = (config: CharacterCreationConfig) => {
    const fresh = createInitialGameState(config, Date.now());
    setState(fresh);
    setScreen('sanctuary');
    setOfflineNotice(null);
  };

  const handleResumeState = (loaded: GameState) => {
    const credited = creditPassiveQi(loaded, Date.now());
    setState(credited.state);
    setScreen('sanctuary');
    if (credited.creditedSeconds >= 2 && credited.creditedQi >= 1) {
      setOfflineNotice({ seconds: credited.creditedSeconds, qi: credited.creditedQi });
    } else {
      setOfflineNotice(null);
    }
  };

  const handleResetNewLife = () => {
    clearLocalStorage();
    setSavedBoot(null);
    setShowSave(false);
    setState(null);
    setOfflineNotice(null);
  };

  const panoramaUrl = (() => {
    if (!state) return 'assets/panoramas/sanctuary.jpg';
    if (screen === 'sanctuary') return 'assets/panoramas/sanctuary.jpg';
    if (screen === 'city') return 'assets/panoramas/city_hub.jpg';
    return alignmentBand === 'demonic'
      ? 'assets/panoramas/stronghold_demonic.jpg'
      : 'assets/panoramas/stronghold_righteous.jpg';
  })();

  if (!state) {
    return (
      <div className="app-shell opening">
        <div
          className="panorama-backdrop"
          style={{ backgroundImage: `url('assets/panoramas/dawn.png')` }}
        />
        <div className="panorama-vignette" />
        <div className="app-foreground">
          <CreationScreen
            onConfirm={handleStartNew}
            hasExistingSave={Boolean(savedBoot)}
            onResumeSave={() => savedBoot && handleResumeState(savedBoot)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div
        className="panorama-backdrop"
        style={{ backgroundImage: `url('${panoramaUrl}')` }}
      />
      <div className="panorama-vignette" />

      <div className="app-foreground">
        <TopHud
          state={state}
          audioOn={audioOn}
          onToggleAudio={() => setAudioOn(toggleAmbience())}
          onOpenLegacy={() => setShowLegacy(true)}
          onOpenWorldMap={() => setShowWorldMap(true)}
          onOpenUpperRealm={() => setShowUpperRealm(true)}
          onOpenPeople={() => setSelectedPerson('liu')}
          onOpenHistory={() => setShowHistory(true)}
          onOpenSave={() => setShowSave(true)}
          onOpenCheats={() => setShowCheats(true)}
        />

        {state.lastEventMessage && (
          <div className="scenic-toast" role="status">
            <span>{state.lastEventMessage}</span>
            <button
              type="button"
              className="btn"
              style={{ padding: '1px 7px', fontSize: 10 }}
              onClick={() => setState((prev) => (prev ? { ...prev, lastEventMessage: null } : prev))}
            >
              OK
            </button>
          </div>
        )}

        {screen === 'sanctuary' && state.cultivator.qiPath.mastered && !state.upperRealm.unlocked && (
          <div className="gate-invitation ink-panel">
            <span>Immortal Ascension 10 mastered</span>
            <button className="btn btn-primary" onClick={() => setShowUpperRealm(true)}>Approach the Heavenly Gate</button>
          </div>
        )}
        {screen === 'sanctuary' && (
          <SanctuaryScreen
            state={state}
            offlineNotice={offlineNotice}
            onDismissOfflineNotice={() => setOfflineNotice(null)}
            onAllocateQi={(path, amount) => setState((prev) => (prev ? allocateQi(prev, path, amount) : prev))}
            onAttemptBreakthrough={() =>
              setState((prev) => (prev ? attemptMajorBreakthrough(prev).state : prev))
            }
            onPerformAction={(action) => setState((prev) => (prev ? performAction(prev, action) : prev))}
            onResolveDilemma={(choiceIdx) =>
              setState((prev) => (prev ? resolveDilemma(prev, choiceIdx) : prev))
            }
            onAdvanceSeason={() => {
              if (state.upperRealm.unlocked || promisesDueThisSeason(state).length) setShowSeasonReview(true);
              else setState(prev => prev ? advanceSeason(prev, Date.now()) : prev);
            }}
            onOpenRealms={() => setShowRealms(true)}
          />
        )}

        {screen === 'stronghold' && (
          <StrongholdScreen
            state={state}
            onJoinOrg={(id) => setState((prev) => (prev ? joinOrganization(prev, id) : prev))}
            onFoundOrg={(name, arch) => setState((prev) => (prev ? foundOrganization(prev, name, arch) : prev))}
            onPromoteRank={() => setState((prev) => (prev ? promoteRank(prev) : prev))}
            onUpgradeHall={(hallId) => setState((prev) => (prev ? upgradeHall(prev, hallId) : prev))}
            onRunSeclusion={(seasons, steward) =>
              setState((prev) => (prev ? runSeclusion(prev, seasons, steward, Date.now()).state : prev))
            }
            onOpenAlchemy={() => setShowAlchemy(true)}
            onOpenFamily={() => setShowFamily(true)}
            onOpenWar={() => setShowWar(true)}
            onOpenPerson={setSelectedPerson}
            onOpenRoster={() => setShowRoster(true)}
            onOpenCodex={(st) => setCodexStation(st)}
          />
        )}

        {screen === 'city' && (
          <CityHubScreen
            state={state}
            onBuyItem={(shopId, refId) => setState((prev) => (prev ? buyShopItem(prev, shopId, refId) : prev))}
            onBidAuction={(lotIdx) => setState((prev) => (prev ? placeAuctionBid(prev, lotIdx) : prev))}
            onOpenInventory={() => setShowInventory(true)}
            onOpenBusinesses={() => setShowBusinesses(true)}
            onOpenRealms={() => setShowRealms(true)}
            onOpenFamily={() => setShowFamily(true)}
            onOpenTournament={() => setShowTournament(true)}
            onOpenWorldMap={() => setShowWorldMap(true)}
            onOpenImperial={() => setShowImperial(true)}
            onOpenUpperRealm={() => setShowUpperRealm(true)}
          />
        )}

        <BottomNav
          activeScreen={screen}
          skillsOpen={showSkills}
          inventoryOpen={showInventory}
          onSelectScreen={(s) => {
            setScreen(s);
            window.scrollTo(0, 0);
            setShowSkills(false);
            setShowInventory(false);
          }}
          onOpenSkills={() => {
            setShowSkills(true);
            setShowInventory(false);
          }}
          onOpenInventory={() => {
            setShowInventory(true);
            setShowSkills(false);
          }}
        />

        {showSkills && (
          <SkillsModal
            state={state}
            onClose={() => setShowSkills(false)}
            onEquipManual={(manualId) => setState((prev) => (prev ? equipManual(prev, manualId) : prev))}
            onStudyManual={() => setState((prev) => (prev ? performAction(prev, 'study_manual') : prev))}
            onOpenArtifactArt={() => setShowArtifactArt(true)}
            onOpenCodex={() => setCodexStation('all')}
          />
        )}

        {showInventory && (
          <InventoryModal
            state={state}
            onClose={() => setShowInventory(false)}
            onUseItem={(itemId) => setState((prev) => (prev ? useConsumable(prev, itemId) : prev))}
            onUseSatchel={(id, q, b) => setState((prev) => (prev ? batchUseSatchelItem(prev, id, q, b) : prev))}
            onSellSatchel={(id, q, b, ch) => setState((prev) => (prev ? batchSellSatchelItem(prev, id, q, b, ch) : prev))}
            onGiftSatchel={(id, q, b, tk, tid) => setState((prev) => (prev ? batchGiftSatchelItem(prev, id, q, b, tk, tid) : prev))}
            onOpenCodex={() => setCodexStation('all')}
          />
        )}

        {codexStation !== null && (
          <CatalogCraftModal
            state={state}
            initialStation={codexStation}
            onClose={() => setCodexStation(null)}
            onCraft={(id, batch) => setState((prev) => (prev ? batchCraftCatalogItem(prev, id, batch).state : prev))}
            onBuy={(id, batch) => setState((prev) => (prev ? buyCatalogItem(prev, id, batch) : prev))}
            onToggleScholarly={() =>
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      stronghold: { ...prev.stronghold, scholarlyMaster: !prev.stronghold.scholarlyMaster },
                      lastEventMessage: `Hall Master focus: ${!prev.stronghold.scholarlyMaster ? 'Scholarly (+20% Perfect chance)' : 'Standard'}.`,
                    }
                  : prev,
              )
            }
          />
        )}

        {showBusinesses && (
          <BusinessModal
            state={state}
            onClose={() => setShowBusinesses(false)}
            onBuyBusiness={(id) => setState((prev) => (prev ? buyBusiness(prev, id) : prev))}
            onToggleManager={(id) => setState((prev) => (prev ? toggleBusinessManager(prev, id) : prev))}
            onAdminister={(id) => setState((prev) => (prev ? administerBusiness(prev, id) : prev))}
          />
        )}

        {showFamily && (
          <FamilyModal
            state={state}
            onClose={() => setShowFamily(false)}
            onCourt={(id) => setState((prev) => (prev ? courtCompanion(prev, id) : prev))}
            onMarry={(id, type) => setState((prev) => (prev ? marryCompanion(prev, id, type) : prev))}
            onWelcomeHeir={(name) => setState((prev) => (prev ? conceiveOrAdoptHeir(prev, name) : prev))}
            onTutorHeir={(id) => setState((prev) => (prev ? tutorHeir(prev, id) : prev))}
          />
        )}

        {showAlchemy && (
          <AlchemyModal
            state={state}
            onClose={() => setShowAlchemy(false)}
            onRefinePill={(recipeId) => setState((prev) => (prev ? refinePill(prev, recipeId) : prev))}
          />
        )}

        {showRealms && (
          <SecretRealmModal
            state={state}
            onClose={() => setShowRealms(false)}
            onStartExpedition={(realmId) => setState((prev) => (prev ? startExpedition(prev, realmId) : prev))}
            onPushStage={() => setState((prev) => (prev ? pushExpeditionStage(prev) : prev))}
            onExtract={(useTalisman) => setState((prev) => (prev ? extractExpedition(prev, useTalisman) : prev))}
          />
        )}

        {showWar && (
          <WarEspionageModal
            state={state}
            onClose={() => setShowWar(false)}
            onPlantSpy={(orgId, method) => setState((prev) => (prev ? plantSpy(prev, orgId, method) : prev))}
            onRunMission={(orgId, m) => setState((prev) => (prev ? runEspionageMission(prev, orgId, m) : prev))}
            onTradePact={(orgId) => setState((prev) => (prev ? formTradePact(prev, orgId) : prev))}
            onDeclareWar={(orgId) => setState((prev) => (prev ? declareSectWar(prev, orgId) : prev))}
            onResolvePhase1={(f) => setState((prev) => (prev ? resolveWarPhase1(prev, f) : prev))}
            onResolvePhase2={(t, el) => setState((prev) => (prev ? resolveWarPhase2(prev, t, el) : prev))}
            onClaimSpoils={(mode) => setState((prev) => (prev ? claimWarSpoils(prev, mode) : prev))}
          />
        )}

        {showTournament && (
          <TournamentModal
            state={state}
            onClose={() => setShowTournament(false)}
            onStart={() => setState((prev) => (prev ? startTournament(prev) : prev))}
            onFightRound={(el) => setState((prev) => (prev ? fightTournamentRound(prev, el) : prev))}
          />
        )}

        {showArtifactArt && (
          <ArtifactArtModal
            state={state}
            onClose={() => setShowArtifactArt(false)}
            onBondArtifact={(id) => setState((prev) => (prev ? bondNatalArtifact(prev, id) : prev))}
            onCreateArt={(name, a, b) => setState((prev) => (prev ? createSignatureArt(prev, name, a, b) : prev))}
          />
        )}

        {showLegacy && (
          <LegacyModal
            state={state}
            onClose={() => setShowLegacy(false)}
            onContinueAsHeir={(id) => setState((prev) => (prev ? continueAsHeir(prev, id, Date.now()) : prev))}
            onContinueAsHeadDisciple={(id) => setState((prev) => (prev ? continueAsHeadDisciple(prev, id, Date.now()) : prev))}
            onReincarnate={(cfg, clue) => setState((prev) => (prev ? reincarnateSameWorld(prev, cfg, clue, Date.now()) : prev))}
          />
        )}

        {showWorldMap && (
          <WorldMapModal
            state={state}
            onClose={() => setShowWorldMap(false)}
            onTravel={(region, voidStep) => setState((prev) => (prev ? travelToRegion(prev, region, voidStep) : prev))}
            onUpgradeTravel={(kind) => setState((prev) => (prev ? upgradeTravelGear(prev, kind) : prev))}
            onResolveEncounter={(choice) => setState((prev) => (prev ? resolveRoadEncounter(prev, choice) : prev))}
          />
        )}

        {showImperial && (
          <ImperialCourtModal
            state={state}
            onClose={() => setShowImperial(false)}
            onPayTribute={() => setState((prev) => (prev ? payImperialTribute(prev) : prev))}
            onSuppressThreat={() => setState((prev) => (prev ? suppressImperialThreat(prev) : prev))}
            onClaimTitle={(title) => setState((prev) => (prev ? claimImperialTitle(prev, title) : prev))}
            onDeclareOutlaw={(orgId) => setState((prev) => (prev ? declareImperialOutlaw(prev, orgId) : prev))}
            onResolveRaid={(mode) => setState((prev) => (prev ? resolveDragonGuardRaid(prev, mode) : prev))}
            onOverthrowCourt={() => setState((prev) => (prev ? overthrowImperialCourt(prev) : prev))}
          />
        )}

        {selectedPerson && (
          <PeopleModal state={state} initialId={selectedPerson}
            onClose={() => setSelectedPerson(null)}
            onAction={(id, action) => setState(previous => previous ? interactWithPerson(previous, id, action) : previous)}
          />
        )}
        {showSeasonReview && (
          <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Review next season">
            <div className="modal-box ink-panel-strong stack">
              <div className="row-between">
                <h2 className="section-title">Review next season</h2>
                <button className="icon-square-btn" aria-label="Close" onClick={() => setShowSeasonReview(false)}><X size={16} /></button>
              </div>
              <UpperSeasonReview state={state} onCancel={() => setShowSeasonReview(false)}
                onResolveDilemma={(choice) => setState(prev => prev ? resolveDilemma(prev, choice) : prev)}
                onAdvanceSeason={(season) => {
                  setState(prev => prev ? advanceReviewedSeason(prev, season, Date.now()) : prev);
                  setShowSeasonReview(false);
                }} />
            </div>
          </div>
        )}
        {showUpperRealm && (
          <UpperRealmModal
            state={state}
            onClose={() => setShowUpperRealm(false)}
            onCampaignAction={(action) => setState(prev => prev ? applyCampaignAction(prev, action) : prev)}
            onFrontierAction={(action) => setState(prev => prev ? applyFrontierAction(prev, action) : prev)}
            onCrossingAction={(action) => setState(prev => prev ? applyCrossingAction(prev, action) : prev)}
            onProvinceAction={(action) => setState(prev => prev ? provinceAction(prev, action) : prev)}
            onResolveDilemma={(choice) => setState(prev => prev ? resolveDilemma(prev, choice) : prev)}
            onAdvanceSeason={(season) => setState(prev => prev ? advanceUpperSeason(prev, season) : prev)}
            onBuildAltar={() => setState((prev) => (prev ? buildAscensionAltar(prev) : prev))}
            onShatterVoid={(sp, beast, heir) => setState((prev) => (prev ? shatterVoidAndAscend(prev, sp, beast, heir) : prev))}
            onMineCrystals={() => setState(prev => prev ? mineImmortalCrystals(prev) : prev)}
            onIssueEdict={(id) => setState(prev => prev ? issueEmergencyEdict(prev, id) : prev)}
            onCultivateUpper={(law) => setState((prev) => (prev ? cultivateUpperRealm(prev, law) : prev))}
            onUpperBreakthrough={() => setState((prev) => (prev ? attemptUpperBreakthrough(prev) : prev))}
            onConvertFaith={(amt) => setState((prev) => (prev ? convertFaithToCrystals(prev, amt) : prev))}
            onBurnFaithForDao={() => setState((prev) => (prev ? burnFaithForDao(prev) : prev))}
            onSetFaction={(mode, name) => setState((prev) => (prev ? setUpperFactionMode(prev, mode, name) : prev))}
            onSendWhisper={(rid, dir) => setState((prev) => (prev ? sendImmortalWhisper(prev, rid, dir) : prev))}
            onBestowRelic={(rid, tier) => setState((prev) => (prev ? bestowLowerRelic(prev, rid, tier) : prev))}
            onBlessBloodline={(rid) => setState((prev) => (prev ? blessLowerBloodline(prev, rid) : prev))}
            onDescendAvatar={(rid) => setState((prev) => (prev ? descendImmortalAvatar(prev, rid) : prev))}
            onTriggerReunion={() => setState((prev) => (prev ? triggerAscendedReunion(prev) : prev))}
            onChallengeKing={(kid) => setState((prev) => (prev ? challengeImmortalKing(prev, kid) : prev))}
          />
        )}

        {showRoster && (
          <OrgRosterModal
            state={state}
            onClose={() => setShowRoster(false)}
            onAssignJob={(npcId, job) => setState((prev) => (prev ? assignNpcJob(prev, npcId, job) : prev))}
            onResolveBadge={(npcId, accept) => setState((prev) => (prev ? resolveNpcBadge(prev, npcId, accept) : prev))}
            onVoteCouncil={(app) => setState((prev) => (prev ? voteCouncilMotion(prev, app) : prev))}
            onDecideApplicant={(id, dec) => setState((prev) => (prev ? decideTrialApplicant(prev, id, dec) : prev))}
            onRunPeakTournament={() => setState((prev) => (prev ? runInternalPeakTournament(prev) : prev))}
            onDungeonAction={(id, act) => setState((prev) => (prev ? resolveDungeonCaptive(prev, id, act) : prev))}
            onRecruitDisciple={(source, cid) => setState((prev) => (prev ? recruitDirectDisciple(prev, source, cid) : prev))}
            onCourtTavern={() => setState((prev) => (prev ? courtTavernProdigy(prev) : prev))}
            onDesignateHead={(id) => setState((prev) => (prev ? designateHeadDisciple(prev, id) : prev))}
            onPassDao={(id, kind) => setState((prev) => (prev ? passDaoToDisciple(prev, id, kind) : prev))}
            onGiftDisciplePill={(id) => setState((prev) => (prev ? giftDisciplePill(prev, id) : prev))}
            onDuelNemesis={(id) => setState((prev) => (prev ? duelNemesis(prev, id) : prev))}
          />
        )}

        {showHistory && (
          <HistoryModal entries={state.historyBook} onClose={() => setShowHistory(false)} />
        )}

        {showSave && (
          <SaveModal
            state={state}
            onClose={() => setShowSave(false)}
            onImportState={handleResumeState}
            onResetNewLife={handleResetNewLife}
            onOpenCheats={() => setShowCheats(true)}
          />
        )}

        {showCheats && (
          <CheatModal
            state={state}
            onClose={() => setShowCheats(false)}
            onApplyCheat={(action) => setState((prev) => (prev ? applyCheat(prev, action) : prev))}
          />
        )}
      </div>
    </div>
  );
}
