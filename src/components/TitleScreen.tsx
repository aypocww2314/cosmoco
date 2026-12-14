import React from 'react';
import { Lock, Play, RotateCcw, Volume2, VolumeX, Wrench } from 'lucide-react';
import { LEVELS } from '../data/levels';
import { SHIP_MODELS } from '../data/ships';
import { WEAPONS } from '../data/weapons';
import { PlayerSave } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  playerSave: PlayerSave;
  selectedLevelId: number;
  onSelectLevel: (levelId: number) => void;
  onStartFlight: () => void;
  onOpenHangar: () => void;
  onToggleSound: () => void;
  onResetProgress: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerSave,
  selectedLevelId,
  onSelectLevel,
  onStartFlight,
  onOpenHangar,
  onToggleSound,
  onResetProgress,
}) => {
  const currentShip = SHIP_MODELS[playerSave.shipTier];
  const activeWeapon = WEAPONS[playerSave.activeWeapon];
  const selectedLevel = LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-gradient-to-r from-[#040711]/88 via-[#040711]/55 to-[#040711]/30 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-8 lg:p-12">
      {/* Top Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300">
          <span className="font-medium text-sky-300">{currentShip.name}</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-200">{activeWeapon.name}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-amber-300">
            Пыль: {playerSave.starlight}
          </span>
          {playerSave.totalKills > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-rose-300">
                Побеждено врагов: {playerSave.totalKills}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton />

          <button
            type="button"
            onClick={onToggleSound}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-[#090e1c]/90 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/50 whitespace-nowrap shrink-0"
          >
            {playerSave.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-sky-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
            <span>{playerSave.soundEnabled ? 'Эмбиент: Вкл' : 'Звук выкл.'}</span>
          </button>

          {playerSave.unlockedLevel > 1 && (
            <button
              type="button"
              onClick={onResetProgress}
              title="Сбросить прогресс"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#090e1c]/90 px-3 py-2 text-xs text-slate-400 transition-colors hover:border-rose-400/40 hover:text-rose-200 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Сброс</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="my-auto grid grid-cols-1 items-center gap-8 sm:gap-10 py-5 sm:py-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h1 className="font-display text-2xl sm:text-5xl font-bold tracking-tight text-white text-balance leading-[1.12]">
            Эфир 3D: Звёздный Рубеж
          </h1>
          <p className="mt-3 sm:mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-slate-200">
            Пролетайте сквозь 3D-космос мимо гигантских планет с кольцами, истребляйте злых роботов, тяжёлых злодеев и космических существ, уклоняйтесь от чёрных дыр на растущей скорости и проверяйте знания о Вселенной.
          </p>

          <div className="mt-6 sm:mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartFlight}
              className="flex min-h-[48px] items-center gap-2.5 rounded-xl bg-sky-500 px-6 sm:px-7 py-3 text-sm sm:text-base font-semibold text-slate-950 transition-all hover:bg-sky-400 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Начать полёт</span>
            </button>

            <button
              type="button"
              onClick={onOpenHangar}
              className="flex min-h-[48px] items-center gap-2.5 rounded-xl border border-white/15 bg-[#0b1224]/92 px-5 sm:px-6 py-3 text-sm sm:text-base font-medium text-white transition-colors hover:border-sky-400/50 hover:bg-slate-800/90 whitespace-nowrap shrink-0"
            >
              <Wrench className="h-4 w-4 text-amber-300" />
              <span>Ангар и арсенал</span>
            </button>
          </div>

          <div className="mt-5 sm:mt-6 text-xs text-slate-300 leading-relaxed">
            Полёт: <span className="text-white">Палец по экрану / Мышь / WASD</span> · Оружие:{' '}
            <span className="text-white">1–4 / Авто-огонь</span> · Импульс:{' '}
            <span className="text-white">Пробел / Кнопка</span>
          </div>
        </div>

        {/* Right Sector Selector */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-white/10 bg-[#080d1b]/92 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3.5">
              <h2 className="font-display text-sm sm:text-base font-semibold text-white">
                Галактические сектора и планеты
              </h2>
              <span className="font-mono-tabular text-xs text-slate-400">
                Открыто {playerSave.unlockedLevel} из {LEVELS.length}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {LEVELS.map((lvl) => {
                const isUnlocked = lvl.id <= playerSave.unlockedLevel;
                const isSelected = lvl.id === selectedLevelId;

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => onSelectLevel(lvl.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                      !isUnlocked
                        ? 'border-white/5 bg-slate-900/40 text-slate-500 cursor-not-allowed'
                        : isSelected
                          ? 'border-sky-400/70 bg-sky-500/15 text-white'
                          : 'border-white/10 bg-slate-900/65 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold truncate">{lvl.name}</span>
                      {!isUnlocked ? (
                        <Lock className="h-4 w-4 shrink-0 text-slate-600" />
                      ) : (
                        <span className="font-mono-tabular text-xs text-amber-300 shrink-0">
                          {lvl.speedMultiplierLabel} · +{lvl.rewardBonus} пыли
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-400 truncate">
                      {lvl.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-300 border-t border-white/10 pt-3.5">
              {selectedLevel.description}
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Рекорд: <span className="font-mono-tabular text-slate-200">{playerSave.highScore}</span></span>
        <span>5 3D-планет · 4 вида оружия · 6 систем улучшений</span>
      </div>
    </div>
  );
};
