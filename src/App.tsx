import { useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CityHubScreen } from './components/CityHubScreen';
import { CreationScreen } from './components/CreationScreen';
import { HistoryModal } from './components/HistoryModal';
import { InventoryModal } from './components/InventoryModal';
import { SanctuaryScreen } from './components/SanctuaryScreen';
import { SaveModal } from './components/SaveModal';
import { SkillsModal } from './components/SkillsModal';
import { StrongholdScreen } from './components/StrongholdScreen';
import { TopHud } from './components/TopHud';
import { getAlignmentBand } from './engine/formulas';
import {
  advanceSeason,
  allocateQi,
  attemptMajorBreakthrough,
  buyShopItem,
  createInitialGameState,
  creditPassiveQi,
  equipManual,
  foundOrganization,
  joinOrganization,
  performAction,
  promoteRank,
  resolveDilemma,
  runSeclusion,
  upgradeHall,
  useConsumable,
} from './engine/simulation';
import { clearLocalStorage, loadFromLocalStorage, saveToLocalStorage } from './engine/storage';
import type { CharacterCreationConfig, GameState, ScreenId } from './engine/types';

export default function App() {
  const [savedBoot] = useState<GameState | null>(() => loadFromLocalStorage());
  const [state, setState] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<ScreenId>('sanctuary');
  const [showSave, setShowSave] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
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

  // Auto-fade transient toast messages after 4.5s so the panorama stays clean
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
      <div className="app-shell">
        <div
          className="panorama-backdrop"
          style={{ backgroundImage: `url('assets/panoramas/sanctuary.jpg')` }}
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
          onOpenHistory={() => setShowHistory(true)}
          onOpenSave={() => setShowSave(true)}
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
            onAdvanceSeason={() => setState((prev) => (prev ? advanceSeason(prev, Date.now()) : prev))}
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
          />
        )}

        {screen === 'city' && (
          <CityHubScreen
            state={state}
            onBuyItem={(shopId, refId) => setState((prev) => (prev ? buyShopItem(prev, shopId, refId) : prev))}
            onOpenInventory={() => setShowInventory(true)}
          />
        )}

        <BottomNav
          activeScreen={screen}
          skillsOpen={showSkills}
          inventoryOpen={showInventory}
          onSelectScreen={(s) => {
            setScreen(s);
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
          />
        )}

        {showInventory && (
          <InventoryModal
            state={state}
            onClose={() => setShowInventory(false)}
            onUseItem={(itemId) => setState((prev) => (prev ? useConsumable(prev, itemId) : prev))}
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
          />
        )}
      </div>
    </div>
  );
}
