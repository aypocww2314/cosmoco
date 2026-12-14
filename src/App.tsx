import { useCallback, useEffect, useState } from 'react';
import { ambientAudio } from './audio/ambientEngine';
import { Game3DScene } from './components/Game3DScene';
import { HangarModal } from './components/HangarModal';
import { HudOverlay } from './components/HudOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ResultModal } from './components/ResultModal';
import { TitleScreen } from './components/TitleScreen';
import { TriviaModal } from './components/TriviaModal';
import { LEVELS } from './data/levels';
import { SHIP_MODELS, SHIP_SKINS, UPGRADE_TRACKS } from './data/ships';
import { COSMIC_TRIVIA } from './data/trivia';
import { WEAPONS } from './data/weapons';
import {
  GameState,
  HudSnapshot,
  LevelRunSummary,
  PlayerSave,
  ShipTier,
  ShipUpgrades,
  TriviaQuestion,
  WeaponId,
} from './types/game';
import { loadPlayerSave, resetPlayerProgress, savePlayerProgress } from './utils/storage';

const INITIAL_HUD: HudSnapshot = {
  hull: 100,
  maxHull: 100,
  shield: 50,
  maxShield: 50,
  boostCharge: 100,
  speedUnits: 408,
  progress: 0,
  distance: 0,
  distanceGoal: 1400,
  levelStarlight: 0,
  score: 0,
  enemiesDestroyed: 0,
  nearBlackHole: false,
  meteorWarning: false,
};

export default function App() {
  const [playerSave, setPlayerSave] = useState<PlayerSave>(() => loadPlayerSave());
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hangarReturnState, setHangarReturnState] = useState<GameState>('TITLE_MENU');
  const [currentLevelId, setCurrentLevelId] = useState<number>(() =>
    Math.min(LEVELS.length, loadPlayerSave().unlockedLevel)
  );
  const [runKey, setRunKey] = useState(1);
  const [boostSignal, setBoostSignal] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [activeTrivia, setActiveTrivia] = useState<{
    question: TriviaQuestion;
    source: 'probe' | 'gate';
  } | null>(null);
  const [runTriviaStats, setRunTriviaStats] = useState({
    correct: 0,
    total: 0,
    bonusStarlight: 0,
  });
  const [runSummary, setRunSummary] = useState<LevelRunSummary | null>(null);

  useEffect(() => {
    savePlayerProgress(playerSave);
  }, [playerSave]);

  useEffect(() => {
    const unlockAudio = () => {
      if (playerSave.soundEnabled) {
        ambientAudio.setEnabled(true);
      }
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };

    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [playerSave.soundEnabled]);

  const handleToggleSound = useCallback(() => {
    setPlayerSave((prev) => {
      const nextEnabled = !prev.soundEnabled;
      ambientAudio.setEnabled(nextEnabled);
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, []);

  const handleToggleAutoFire = useCallback(() => {
    setPlayerSave((prev) => ({ ...prev, autoFire: !prev.autoFire }));
  }, []);

  const handleSelectWeapon = useCallback((weaponId: WeaponId) => {
    setPlayerSave((prev) => {
      if (!prev.unlockedWeapons.includes(weaponId)) return prev;
      return { ...prev, activeWeapon: weaponId };
    });
  }, []);

  const startLevel = useCallback(
    (levelId: number) => {
      if (playerSave.soundEnabled) {
        ambientAudio.setEnabled(true);
      }
      setCurrentLevelId(levelId);
      setRunTriviaStats({ correct: 0, total: 0, bonusStarlight: 0 });
      setRunSummary(null);
      setActiveTrivia(null);
      setRunKey((k) => k + 1);
      setGameState('PLAYING');
    },
    [playerSave.soundEnabled]
  );

  const pickTriviaQuestion = useCallback((answeredIds: string[]): TriviaQuestion => {
    const unanswered = COSMIC_TRIVIA.filter((q) => !answeredIds.includes(q.id));
    const pool = unanswered.length > 0 ? unanswered : COSMIC_TRIVIA;
    return pool[Math.floor(Math.random() * pool.length)];
  }, []);

  const handleTriggerTrivia = useCallback(
    (source: 'probe' | 'gate') => {
      const question = pickTriviaQuestion(playerSave.answeredTriviaIds);
      setActiveTrivia({ question, source });
      setGameState('TRIVIA');
    },
    [pickTriviaQuestion, playerSave.answeredTriviaIds]
  );

  const handleTriviaComplete = useCallback(
    (correct: boolean) => {
      if (!activeTrivia) return;
      ambientAudio.playTriviaResult(correct);

      const qId = activeTrivia.question.id;
      const bonus = correct ? 45 : 0;

      const updatedRunStats = {
        correct: runTriviaStats.correct + (correct ? 1 : 0),
        total: runTriviaStats.total + 1,
        bonusStarlight: runTriviaStats.bonusStarlight + bonus,
      };
      setRunTriviaStats(updatedRunStats);

      if (activeTrivia.source === 'probe') {
        setPlayerSave((prev) => ({
          ...prev,
          starlight: prev.starlight + bonus,
          answeredTriviaIds: prev.answeredTriviaIds.includes(qId)
            ? prev.answeredTriviaIds
            : [...prev.answeredTriviaIds, qId],
          correctTriviaCount: prev.correctTriviaCount + (correct ? 1 : 0),
          totalTriviaCount: prev.totalTriviaCount + 1,
        }));
        setActiveTrivia(null);
        setGameState('PLAYING');
        return;
      }

      const level = LEVELS.find((l) => l.id === currentLevelId) ?? LEVELS[0];
      const totalEarnedThisRun = hud.levelStarlight + level.rewardBonus + bonus;
      const hullPct = Math.max(0, Math.min(100, Math.round((hud.hull / Math.max(1, hud.maxHull)) * 100)));
      const finalScore = hud.score + level.rewardBonus * 5 + (correct ? 250 : 0) + hullPct * 4;
      const isFinalSector = currentLevelId >= LEVELS.length;

      ambientAudio.playLevelComplete();

      setPlayerSave((prev) => ({
        ...prev,
        starlight: prev.starlight + totalEarnedThisRun,
        unlockedLevel: Math.min(LEVELS.length, Math.max(prev.unlockedLevel, currentLevelId + 1)),
        highScore: Math.max(prev.highScore, finalScore),
        totalKills: prev.totalKills + hud.enemiesDestroyed,
        answeredTriviaIds: prev.answeredTriviaIds.includes(qId)
          ? prev.answeredTriviaIds
          : [...prev.answeredTriviaIds, qId],
        correctTriviaCount: prev.correctTriviaCount + (correct ? 1 : 0),
        totalTriviaCount: prev.totalTriviaCount + 1,
      }));

      setRunSummary({
        levelId: level.id,
        levelName: level.name,
        starlightEarned: totalEarnedThisRun + runTriviaStats.bonusStarlight,
        scoreEarned: finalScore,
        enemiesDestroyed: hud.enemiesDestroyed,
        triviaCorrect: updatedRunStats.correct,
        triviaTotal: updatedRunStats.total,
        hullRemainingPct: hullPct,
        victory: isFinalSector,
      });

      setActiveTrivia(null);
      setGameState(isFinalSector ? 'VICTORY' : 'LEVEL_COMPLETE');
    },
    [activeTrivia, currentLevelId, hud, runTriviaStats]
  );

  const handleGameOver = useCallback(
    (summary: LevelRunSummary) => {
      setPlayerSave((prev) => ({
        ...prev,
        starlight: prev.starlight + summary.starlightEarned,
        highScore: Math.max(prev.highScore, summary.scoreEarned),
        totalKills: prev.totalKills + summary.enemiesDestroyed,
      }));

      setRunSummary({
        ...summary,
        starlightEarned: summary.starlightEarned + runTriviaStats.bonusStarlight,
        triviaCorrect: runTriviaStats.correct,
        triviaTotal: runTriviaStats.total,
      });
      setGameState('GAME_OVER');
    },
    [runTriviaStats]
  );

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
  }, []);

  const handleOpenHangar = useCallback((returnTo: GameState) => {
    setHangarReturnState(returnTo);
    setGameState('HANGAR');
  }, []);

  const handleBuyOrSelectTier = useCallback((tier: ShipTier) => {
    setPlayerSave((prev) => {
      if (prev.unlockedTiers.includes(tier)) {
        ambientAudio.playCollectStarlight();
        return { ...prev, shipTier: tier };
      }
      const cost = SHIP_MODELS[tier].unlockCost;
      if (prev.starlight < cost) return prev;
      ambientAudio.playLevelComplete();
      return {
        ...prev,
        starlight: prev.starlight - cost,
        shipTier: tier,
        unlockedTiers: [...prev.unlockedTiers, tier],
      };
    });
  }, []);

  const handleBuyOrSelectSkin = useCallback((skinId: string) => {
    setPlayerSave((prev) => {
      if (prev.unlockedSkinIds.includes(skinId)) {
        ambientAudio.playCollectStarlight();
        return { ...prev, activeSkinId: skinId };
      }
      const skin = SHIP_SKINS.find((s) => s.id === skinId);
      if (!skin || prev.starlight < skin.cost) return prev;
      ambientAudio.playCollectStarlight();
      return {
        ...prev,
        starlight: prev.starlight - skin.cost,
        activeSkinId: skinId,
        unlockedSkinIds: [...prev.unlockedSkinIds, skinId],
      };
    });
  }, []);

  const handleBuyOrSelectWeapon = useCallback((weaponId: WeaponId) => {
    setPlayerSave((prev) => {
      if (prev.unlockedWeapons.includes(weaponId)) {
        ambientAudio.playCollectStarlight();
        return { ...prev, activeWeapon: weaponId };
      }
      const spec = WEAPONS[weaponId];
      if (prev.starlight < spec.unlockCost) return prev;
      ambientAudio.playLevelComplete();
      return {
        ...prev,
        starlight: prev.starlight - spec.unlockCost,
        activeWeapon: weaponId,
        unlockedWeapons: [...prev.unlockedWeapons, weaponId],
      };
    });
  }, []);

  const handleUpgradeWeapon = useCallback((weaponId: WeaponId) => {
    setPlayerSave((prev) => {
      const currentLvl = prev.weaponLevels[weaponId] ?? 1;
      if (currentLvl >= 3) return prev;
      const cost = WEAPONS[weaponId].upgradeCosts[currentLvl];
      if (prev.starlight < cost) return prev;
      ambientAudio.playCollectStarlight();
      return {
        ...prev,
        starlight: prev.starlight - cost,
        weaponLevels: {
          ...prev.weaponLevels,
          [weaponId]: currentLvl + 1,
        },
      };
    });
  }, []);

  const handleUpgradeModule = useCallback((key: keyof ShipUpgrades) => {
    const track = UPGRADE_TRACKS.find((t) => t.key === key);
    if (!track) return;
    setPlayerSave((prev) => {
      const currentLvl = prev.upgrades[key];
      if (currentLvl >= track.maxLevel) return prev;
      const cost = track.costs[currentLvl];
      if (prev.starlight < cost) return prev;
      ambientAudio.playCollectStarlight();
      return {
        ...prev,
        starlight: prev.starlight - cost,
        upgrades: {
          ...prev.upgrades,
          [key]: currentLvl + 1,
        },
      };
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = resetPlayerProgress();
    setPlayerSave(fresh);
    setCurrentLevelId(1);
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#050811] select-none">
      {/* Live 3D Three.js Galactic Flight & Combat Engine */}
      <Game3DScene
        gameState={gameState}
        currentLevelId={currentLevelId}
        playerSave={playerSave}
        runKey={runKey}
        boostSignal={boostSignal}
        onHudUpdate={setHud}
        onTriggerTrivia={handleTriggerTrivia}
        onSelectWeapon={handleSelectWeapon}
        onToggleAutoFire={handleToggleAutoFire}
        onGameOver={handleGameOver}
        onTogglePause={handleTogglePause}
      />

      {/* Title Menu */}
      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          playerSave={playerSave}
          selectedLevelId={currentLevelId}
          onSelectLevel={setCurrentLevelId}
          onStartFlight={() => startLevel(currentLevelId)}
          onOpenHangar={() => handleOpenHangar('TITLE_MENU')}
          onToggleSound={handleToggleSound}
          onResetProgress={handleResetProgress}
        />
      )}

      {/* Hangar & Arsenal Customization */}
      {gameState === 'HANGAR' && (
        <HangarModal
          playerSave={playerSave}
          onBuyOrSelectTier={handleBuyOrSelectTier}
          onBuyOrSelectSkin={handleBuyOrSelectSkin}
          onBuyOrSelectWeapon={handleBuyOrSelectWeapon}
          onUpgradeWeapon={handleUpgradeWeapon}
          onUpgradeModule={handleUpgradeModule}
          onClose={() => setGameState(hangarReturnState)}
          onLaunch={() => startLevel(currentLevelId)}
        />
      )}

      {/* Active 3D Flight & Combat HUD */}
      {gameState === 'PLAYING' && (
        <HudOverlay
          hud={hud}
          levelId={currentLevelId}
          totalStarlight={playerSave.starlight}
          activeWeapon={playerSave.activeWeapon}
          unlockedWeapons={playerSave.unlockedWeapons}
          autoFire={playerSave.autoFire}
          soundEnabled={playerSave.soundEnabled}
          onSelectWeapon={handleSelectWeapon}
          onToggleAutoFire={handleToggleAutoFire}
          onToggleSound={handleToggleSound}
          onPause={() => setGameState('PAUSED')}
          onBoost={() => setBoostSignal((s) => s + 1)}
        />
      )}

      {/* Cosmic Trivia Checkpoint */}
      {gameState === 'TRIVIA' && activeTrivia && (
        <TriviaModal
          key={activeTrivia.question.id}
          question={activeTrivia.question}
          source={activeTrivia.source}
          onComplete={handleTriviaComplete}
        />
      )}

      {/* Pause, Level Complete, Game Over, Victory Modals */}
      {(gameState === 'PAUSED' ||
        gameState === 'LEVEL_COMPLETE' ||
        gameState === 'GAME_OVER' ||
        gameState === 'VICTORY') && (
        <ResultModal
          mode={gameState}
          summary={runSummary}
          hasNextLevel={currentLevelId < LEVELS.length}
          onResume={() => setGameState('PLAYING')}
          onRetry={() => startLevel(currentLevelId)}
          onNextLevel={() => startLevel(Math.min(LEVELS.length, currentLevelId + 1))}
          onOpenHangar={() => handleOpenHangar(gameState)}
          onReturnTitle={() => setGameState('TITLE_MENU')}
        />
      )}

      <OfflineIndicator />
    </main>
  );
}
