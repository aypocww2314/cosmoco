import React from 'react';
import { Crosshair, Pause, Volume2, VolumeX, Zap } from 'lucide-react';
import { LEVELS } from '../data/levels';
import { WEAPON_LIST } from '../data/weapons';
import { HudSnapshot, WeaponId } from '../types/game';

interface HudOverlayProps {
  hud: HudSnapshot;
  levelId: number;
  totalStarlight: number;
  activeWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  autoFire: boolean;
  soundEnabled: boolean;
  onSelectWeapon: (weapon: WeaponId) => void;
  onToggleAutoFire: () => void;
  onToggleSound: () => void;
  onPause: () => void;
  onBoost: () => void;
}

const SHORT_WEAPON_NAMES: Record<WeaponId, string> = {
  laser: 'Лазер',
  plasma: 'Плазма',
  missile: 'Ракеты',
  quantum: 'Квант',
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  levelId,
  totalStarlight,
  activeWeapon,
  unlockedWeapons,
  autoFire,
  soundEnabled,
  onSelectWeapon,
  onToggleAutoFire,
  onToggleSound,
  onPause,
  onBoost,
}) => {
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
  const hullPct = Math.max(0, Math.min(100, (hud.hull / Math.max(1, hud.maxHull)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));
  const progressPct = Math.round(hud.progress * 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:p-5">
      {/* Top Row: Solid/Translucent RGBA without backdrop-blur over WebGL */}
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          {/* Left: Hull, Shield & Boost */}
          <div className="pointer-events-auto flex flex-col gap-1 sm:gap-1.5 rounded-xl border border-white/10 bg-[#080d1a]/88 px-2.5 py-2 sm:px-4 sm:py-3 min-w-[138px] sm:min-w-[225px]">
            <div className="flex items-center justify-between gap-2 sm:gap-4 text-[11px] sm:text-xs">
              <span className="text-slate-300 font-medium">Корпус</span>
              <span className="font-mono-tabular text-slate-100">
                {hud.hull}<span className="hidden sm:inline"> / {hud.maxHull}</span>
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  hullPct > 35 ? 'bg-emerald-400' : 'bg-rose-500'
                }`}
                style={{ width: `${hullPct}%` }}
              />
            </div>

            <div className="mt-0.5 flex items-center justify-between gap-2 sm:gap-4 text-[11px] sm:text-xs">
              <span className="text-slate-300 font-medium">Щит</span>
              <span className="font-mono-tabular text-sky-300">
                {hud.shield}<span className="hidden sm:inline"> / {hud.maxShield}</span>
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-sky-400 transition-all duration-150"
                style={{ width: `${shieldPct}%` }}
              />
            </div>

            <div className="mt-0.5 flex items-center justify-between gap-2 sm:gap-4 text-[10px] sm:text-xs">
              <span className="text-slate-400 hidden sm:inline">Скорость · Импульс</span>
              <span className="text-slate-400 sm:hidden">Ск. · Имп.</span>
              <span className="font-mono-tabular text-amber-300">
                {hud.speedUnits} · {hud.boostCharge}%
              </span>
            </div>
          </div>

          {/* Center (Desktop / Tablet): Sector Progress */}
          <div className="hidden md:flex flex-col items-center gap-2">
            <div className="rounded-xl border border-white/10 bg-[#080d1a]/88 px-5 py-2.5 min-w-[320px]">
              <div className="flex items-center justify-between gap-4 text-xs">
                <span className="font-medium text-slate-200 truncate">
                  {level.name} · {level.planetName}
                </span>
                <span className="font-mono-tabular text-sky-300 shrink-0">
                  {progressPct}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                <span>Скорость сектора: {level.speedMultiplierLabel}</span>
                <span className="font-mono-tabular text-rose-300">
                  Уничтожено врагов: {hud.enemiesDestroyed}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Starlight, Sound & Pause */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <div className="rounded-xl border border-white/10 bg-[#080d1a]/88 px-2.5 py-1.5 sm:px-4 sm:py-2 text-right">
              <div className="text-[10px] sm:text-[11px] text-slate-400">Пыль · Счёт</div>
              <div className="font-mono-tabular text-xs sm:text-sm font-semibold text-amber-300">
                {totalStarlight + hud.levelStarlight}
                <span className="mx-1 sm:mx-1.5 text-slate-600">·</span>
                <span className="text-white">{hud.score}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Выключить звук' : 'Включить звук'}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#080d1a]/88 text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white active:scale-95"
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 text-slate-500" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="Пауза"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#080d1a]/88 text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white active:scale-95"
            >
              <Pause className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile Compact Progress Strip */}
        <div className="flex md:hidden items-center gap-2.5 rounded-lg border border-white/10 bg-[#080d1a]/88 px-3 py-1.5 text-[11px]">
          <span className="font-medium text-slate-200 truncate max-w-[44%]">
            {level.planetName} ({level.speedMultiplierLabel})
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono-tabular text-sky-300 shrink-0">{progressPct}%</span>
        </div>

        {/* Hazard Alerts */}
        {(hud.nearBlackHole || hud.meteorWarning) && (
          <div className="mx-auto flex items-center gap-2.5 rounded-lg border border-amber-400/35 bg-[#0b1020]/95 px-3 py-1 text-[11px] sm:text-xs font-medium text-amber-300">
            {hud.nearBlackHole && <span>▲ Гравитация чёрной дыры</span>}
            {hud.nearBlackHole && hud.meteorWarning && <span aria-hidden="true">·</span>}
            {hud.meteorWarning && <span>▲ Метеоритный поток</span>}
          </div>
        )}
      </div>

      {/* Bottom Compact Weapon & Boost Dock (Thumb Zone) */}
      <div className="flex items-end justify-between gap-2 sm:gap-3">
        {/* Weapon Switcher Bar */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar rounded-xl border border-white/10 bg-[#080d1a]/88 p-1">
          {WEAPON_LIST.map((w) => {
            const isUnlocked = unlockedWeapons.includes(w.id);
            const isSelected = activeWeapon === w.id;
            return (
              <button
                key={w.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectWeapon(w.id)}
                className={`flex min-h-[44px] items-center gap-1.5 sm:gap-2 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  !isUnlocked
                    ? 'text-slate-600 cursor-not-allowed'
                    : isSelected
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span className="hidden sm:inline font-mono-tabular opacity-75">[{w.hotkey}]</span>
                <span className="sm:hidden">{SHORT_WEAPON_NAMES[w.id]}</span>
                <span className="hidden sm:inline">{w.name}</span>
              </button>
            );
          })}

          <div className="h-6 w-px bg-white/10 mx-0.5 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleAutoFire}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              autoFire
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5 shrink-0" />
            <span className="sm:hidden">{autoFire ? 'Авто' : 'Ручн.'}</span>
            <span className="hidden sm:inline">{autoFire ? 'Авто-огонь: Вкл' : 'Огонь: F / Клик'}</span>
          </button>
        </div>

        {/* Right: Boost Action */}
        <button
          type="button"
          onClick={onBoost}
          disabled={hud.boostCharge < 30}
          className={`pointer-events-auto flex min-h-[44px] items-center gap-1.5 sm:gap-2 rounded-xl border px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
            hud.boostCharge >= 30
              ? 'border-amber-400/45 bg-amber-500/25 text-amber-200 hover:bg-amber-500/35 active:scale-95'
              : 'border-white/10 bg-slate-900/70 text-slate-500 cursor-not-allowed'
          }`}
        >
          <Zap className="h-4 w-4 shrink-0" />
          <span className="sm:hidden">Импульс</span>
          <span className="hidden sm:inline">Импульс (Пробел)</span>
        </button>
      </div>
    </div>
  );
};
