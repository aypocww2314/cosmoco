import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crosshair,
  Flame,
  Magnet,
  Palette,
  Rocket,
  Shield,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { ambientAudio } from '../audio/ambientEngine';
import { drawSpacecraft } from '../canvas/shipRenderer';
import { SHIP_MODELS, SHIP_SKINS, UPGRADE_TRACKS } from '../data/ships';
import { WEAPON_LIST } from '../data/weapons';
import { PlayerSave, ShipTier, ShipUpgrades, WeaponId } from '../types/game';

interface HangarModalProps {
  playerSave: PlayerSave;
  onBuyOrSelectTier: (tier: ShipTier) => void;
  onBuyOrSelectSkin: (skinId: string) => void;
  onBuyOrSelectWeapon: (weaponId: WeaponId) => void;
  onUpgradeWeapon: (weaponId: WeaponId) => void;
  onUpgradeModule: (key: keyof ShipUpgrades) => void;
  onClose: () => void;
  onLaunch: () => void;
}

type HangarTab = 'models' | 'weapons' | 'modules' | 'style';

const TIERS: ShipTier[] = [1, 2, 3, 4, 5];

export const HangarModal: React.FC<HangarModalProps> = ({
  playerSave,
  onBuyOrSelectTier,
  onBuyOrSelectSkin,
  onBuyOrSelectWeapon,
  onUpgradeWeapon,
  onUpgradeModule,
  onClose,
  onLaunch,
}) => {
  const [activeTab, setActiveTab] = useState<HangarTab>('models');
  const [previewBoost, setPreviewBoost] = useState(false);
  const [hoveredTier, setHoveredTier] = useState<ShipTier | null>(null);
  const [hoveredSkinId, setHoveredSkinId] = useState<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const displayTier = hoveredTier ?? playerSave.shipTier;
  const displaySkinId = hoveredSkinId ?? playerSave.activeSkinId;
  const activeModel = SHIP_MODELS[displayTier];
  const activeSkin = SHIP_SKINS.find((s) => s.id === displaySkinId) ?? SHIP_SKINS[0];

  const totalHull = activeModel.baseHull + (playerSave.upgrades.hullLevel - 1) * 30;
  const totalShield = activeModel.baseShield + (playerSave.upgrades.shieldRegenLevel - 1) * 25;
  const agilityPct = Math.round(
    activeModel.baseAgility * (1 + (playerSave.upgrades.thrusterLevel - 1) * 0.14) * 100
  );
  const weaponPowerPct = 100 + (playerSave.upgrades.weaponPowerLevel - 1) * 20;

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 440;
    const h = 210;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const stars = Array.from({ length: 48 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      spd: 25 + Math.random() * 85,
      sz: 0.8 + Math.random() * 1.4,
    }));

    let rafId = 0;
    let last = performance.now();
    let time = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;

      ctx.fillStyle = '#060a16';
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, 165);
      glow.addColorStop(0, `${activeSkin.accentColor}26`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const speedMult = previewBoost ? 3.2 : 1;
      ctx.fillStyle = '#e2e8f0';
      for (const s of stars) {
        s.x -= s.spd * speedMult * dt;
        if (s.x < -4) {
          s.x = w + 4;
          s.y = Math.random() * h;
        }
        ctx.globalAlpha = 0.45 + (s.spd / 110) * 0.45;
        ctx.fillRect(s.x, s.y, previewBoost ? s.sz * 3.5 : s.sz, s.sz);
      }
      ctx.globalAlpha = 1;

      drawSpacecraft(ctx, {
        x: w * 0.52,
        y: h * 0.5 + Math.sin(time * 2.1) * 5,
        angle: Math.cos(time * 2.1) * 0.04,
        tier: displayTier,
        skinId: displaySkinId,
        time,
        thrust: 0.8,
        isBoosting: previewBoost,
        shieldRatio: 1,
        shieldFlash: 0,
        invulnTimer: 0,
        scale: 2.25,
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [displayTier, displaySkinId, previewBoost, activeSkin.accentColor]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#03060f]/88 p-2.5 pt-[max(0.65rem,env(safe-area-inset-top))] pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:p-6">
      <div className="flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#090e1c]/95 shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[44px] items-center gap-2 rounded-lg border border-white/10 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-sky-400/40 hover:text-white whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Назад</span>
            </button>
            <h2 className="font-display text-base sm:text-xl font-semibold text-white">
              Ангар и арсенал
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-right">
              <div className="text-[10px] sm:text-[11px] text-slate-400">Звёздная пыль</div>
              <div className="font-mono-tabular text-base sm:text-lg font-semibold text-amber-300">
                {playerSave.starlight}
              </div>
            </div>
            <button
              type="button"
              onClick={onLaunch}
              className="min-h-[44px] rounded-xl bg-sky-500 px-4 sm:px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
            >
              В полёт
            </button>
          </div>
        </div>

        {/* Main Split Content */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left Preview & Ship Telemetry */}
          <div className="flex flex-col justify-between border-b border-white/10 p-6 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div>
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#060a16]">
                <canvas
                  ref={previewCanvasRef}
                  className="block h-[200px] w-full object-contain"
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="text-xs text-slate-400">
                  {hoveredTier || hoveredSkinId ? 'Предпросмотр' : 'Активный корабль'}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="text-slate-200">{activeSkin.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewBoost((prev) => !prev);
                    if (!previewBoost) ambientAudio.playBoost();
                  }}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    previewBoost
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                      : 'border-white/10 bg-slate-900/90 text-slate-300 hover:border-sky-400/40'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>{previewBoost ? 'Форсаж вкл.' : 'Тест форсажа'}</span>
                </button>
              </div>

              <div className="mt-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {activeModel.name}
                  </h3>
                  <span className="font-mono-tabular text-xs text-sky-300">
                    {activeModel.code}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-400">{activeModel.era}</div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {activeModel.description}
                </p>
              </div>
            </div>

            {/* Live Stat Summary */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-xs">
              <div className="rounded-lg border border-white/10 bg-slate-900/70 p-3">
                <div className="text-slate-400">Корпус / Щит</div>
                <div className="mt-1 font-mono-tabular text-sm font-semibold text-emerald-300">
                  {totalHull} / {totalShield}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/70 p-3">
                <div className="text-slate-400">Манёвренность</div>
                <div className="mt-1 font-mono-tabular text-sm font-semibold text-sky-300">
                  {agilityPct}%
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/70 p-3">
                <div className="text-slate-400">Мощь орудий</div>
                <div className="mt-1 font-mono-tabular text-sm font-semibold text-amber-300">
                  {weaponPowerPct}%
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-slate-900/70 p-3">
                <div className="text-slate-400">Грави-защита</div>
                <div className="mt-1 font-mono-tabular text-sm font-semibold text-purple-300">
                  {(playerSave.upgrades.gravShieldLevel - 1) * 15}%
                </div>
              </div>
            </div>
          </div>

          {/* Right 4-Tab Hangar & Arsenal */}
          <div className="flex flex-col p-4 sm:p-6 lg:col-span-7">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('models')}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'models'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Rocket className="h-3.5 w-3.5 shrink-0" />
                <span>Корпус ({playerSave.unlockedTiers.length}/5)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('weapons')}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'weapons'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5 shrink-0" />
                <span>Оружие ({playerSave.unlockedWeapons.length}/4)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('modules')}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'modules'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Wrench className="h-3.5 w-3.5 shrink-0" />
                <span>Модули (6)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('style')}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === 'style'
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Palette className="h-3.5 w-3.5 shrink-0" />
                <span>Окраска</span>
              </button>
            </div>

            {/* Tab 1: Ship Hulls */}
            {activeTab === 'models' && (
              <div className="mt-5 space-y-3">
                {TIERS.map((tier) => {
                  const model = SHIP_MODELS[tier];
                  const isUnlocked = playerSave.unlockedTiers.includes(tier);
                  const isEquipped = playerSave.shipTier === tier;
                  const canAfford = playerSave.starlight >= model.unlockCost;

                  return (
                    <div
                      key={tier}
                      onMouseEnter={() => setHoveredTier(tier)}
                      onMouseLeave={() => setHoveredTier(null)}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
                        isEquipped
                          ? 'border-sky-400/60 bg-sky-500/10'
                          : 'border-white/10 bg-slate-900/50 hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 text-xs text-slate-400">
                          <span className="font-mono-tabular text-sky-300 font-semibold">
                            {model.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{model.era}</span>
                        </div>
                        <div className="mt-1 text-base font-semibold text-white">
                          {model.name}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          Корпус {model.baseHull} · Щит {model.baseShield} · Скорость {Math.round(model.baseSpeed * 100)}% · Манёвренность {Math.round(model.baseAgility * 100)}%
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isEquipped ? (
                          <div className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-300 whitespace-nowrap">
                            <Check className="h-4 w-4" />
                            <span>Установлен</span>
                          </div>
                        ) : isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => onBuyOrSelectTier(tier)}
                            className="rounded-lg border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/30 whitespace-nowrap"
                          >
                            Установить
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyOrSelectTier(tier)}
                            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'border border-white/10 bg-slate-800/70 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            Купить · {model.unlockCost} пыли
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tab 2: 4 Unlockable & Upgradable Weapons */}
            {activeTab === 'weapons' && (
              <div className="mt-5 space-y-3.5">
                {WEAPON_LIST.map((w) => {
                  const isUnlocked = playerSave.unlockedWeapons.includes(w.id);
                  const isEquipped = playerSave.activeWeapon === w.id;
                  const wLvl = playerSave.weaponLevels[w.id] ?? 1;
                  const isMaxLvl = wLvl >= 3;
                  const upgCost = isMaxLvl ? 0 : w.upgradeCosts[wLvl];
                  const canAffordUnlock = playerSave.starlight >= w.unlockCost;
                  const canAffordUpg = isUnlocked && !isMaxLvl && playerSave.starlight >= upgCost;

                  return (
                    <div
                      key={w.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        isEquipped
                          ? 'border-sky-400/60 bg-sky-500/10'
                          : 'border-white/10 bg-slate-900/60'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-slate-400">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: w.color }}
                            />
                            <span className="font-mono-tabular text-slate-300">
                              Клавиша [{w.hotkey}]
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{w.subtitle}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-2.5">
                            <span className="text-base font-semibold text-white">{w.name}</span>
                            {isUnlocked && (
                              <span className="font-mono-tabular text-xs text-amber-300">
                                Ур. {wLvl}/3
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-400">
                            {w.description}
                          </p>
                        </div>

                        <div className="flex flex-wrap sm:flex-col items-end gap-2 shrink-0">
                          {isEquipped ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-300 whitespace-nowrap">
                              <Check className="h-4 w-4" />
                              <span>Активно</span>
                            </span>
                          ) : isUnlocked ? (
                            <button
                              type="button"
                              onClick={() => onBuyOrSelectWeapon(w.id)}
                              className="rounded-lg border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/30 whitespace-nowrap"
                            >
                              Выбрать
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAffordUnlock}
                              onClick={() => onBuyOrSelectWeapon(w.id)}
                              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                                canAffordUnlock
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                  : 'border border-white/10 bg-slate-800/70 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              Купить · {w.unlockCost} пыли
                            </button>
                          )}

                          {isUnlocked && (
                            isMaxLvl ? (
                              <span className="text-[11px] font-medium text-emerald-300 whitespace-nowrap">
                                Оружие макс. уровня
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!canAffordUpg}
                                onClick={() => onUpgradeWeapon(w.id)}
                                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                                  canAffordUpg
                                    ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                                    : 'border border-white/10 bg-slate-800/70 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                Усилить (+30%) · {upgCost} пыли
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tab 3: 6 Performance & Combat Modules */}
            {activeTab === 'modules' && (
              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {UPGRADE_TRACKS.map((track) => {
                  const currentLvl = playerSave.upgrades[track.key];
                  const isMax = currentLvl >= track.maxLevel;
                  const nextCost = isMax ? 0 : track.costs[currentLvl];
                  const canAfford = !isMax && playerSave.starlight >= nextCost;

                  return (
                    <div
                      key={track.key}
                      className="flex flex-col justify-between rounded-xl border border-white/10 bg-slate-900/60 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          {track.key === 'thrusterLevel' && <Flame className="h-4 w-4 text-amber-300 shrink-0" />}
                          {track.key === 'weaponPowerLevel' && <Zap className="h-4 w-4 text-rose-400 shrink-0" />}
                          {track.key === 'hullLevel' && <Shield className="h-4 w-4 text-emerald-300 shrink-0" />}
                          {track.key === 'shieldRegenLevel' && <Sparkles className="h-4 w-4 text-sky-300 shrink-0" />}
                          {track.key === 'gravShieldLevel' && <Rocket className="h-4 w-4 text-purple-300 shrink-0" />}
                          {track.key === 'magnetBoostLevel' && <Magnet className="h-4 w-4 text-amber-200 shrink-0" />}
                          <span>{track.name}</span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                          {track.subtitle}
                        </p>
                      </div>

                      <div className="mt-3.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono-tabular text-sky-300">
                            Ур. {currentLvl}/{track.maxLevel}
                          </span>
                          <span className="text-slate-300 truncate">
                            {track.effectLabel(currentLvl)}
                          </span>
                        </div>

                        <div className="mt-2 grid grid-cols-5 gap-1">
                          {[1, 2, 3, 4, 5].map((step) => (
                            <div
                              key={step}
                              className={`h-1.5 rounded-full ${
                                step <= currentLvl ? 'bg-sky-400' : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="mt-3">
                          {isMax ? (
                            <div className="flex items-center gap-1.5 py-1.5 text-xs font-semibold text-emerald-300">
                              <Check className="h-4 w-4" />
                              <span>Максимум</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onUpgradeModule(track.key)}
                              className={`w-full rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                                canAfford
                                  ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                                  : 'border border-white/10 bg-slate-800/70 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              Установить · {nextCost} пыли
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tab 4: Visual Coatings */}
            {activeTab === 'style' && (
              <div className="mt-5 space-y-3">
                {SHIP_SKINS.map((skin) => {
                  const isUnlocked = playerSave.unlockedSkinIds.includes(skin.id);
                  const isActive = playerSave.activeSkinId === skin.id;
                  const canAfford = playerSave.starlight >= skin.cost;

                  return (
                    <div
                      key={skin.id}
                      onMouseEnter={() => setHoveredSkinId(skin.id)}
                      onMouseLeave={() => setHoveredSkinId(null)}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
                        isActive
                          ? 'border-sky-400/60 bg-sky-500/10'
                          : 'border-white/10 bg-slate-900/50 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-slate-950">
                          <div
                            className="h-5 w-5 rounded-full border border-white/30"
                            style={{
                              background: `linear-gradient(135deg, ${skin.hullTint} 0%, ${skin.accentColor} 60%, ${skin.thrusterColor} 100%)`,
                            }}
                          />
                        </div>
                        <div>
                          <div className="text-sm sm:text-base font-semibold text-white">
                            {skin.name}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-400">{skin.subtitle}</div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isActive ? (
                          <div className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-300 whitespace-nowrap">
                            <Check className="h-4 w-4" />
                            <span>Применено</span>
                          </div>
                        ) : isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => onBuyOrSelectSkin(skin.id)}
                            className="rounded-lg border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/30 whitespace-nowrap"
                          >
                            Выбрать
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyOrSelectSkin(skin.id)}
                            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'border border-white/10 bg-slate-800/70 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            Открыть · {skin.cost} пыли
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
