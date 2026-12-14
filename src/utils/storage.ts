import { PlayerSave, ShipTier, WeaponId } from '../types/game';

const SAVE_KEY = 'ether_cosmic_odyssey_3d_v3';

export const DEFAULT_SAVE: PlayerSave = {
  starlight: 120,
  shipTier: 1,
  unlockedTiers: [1],
  activeSkinId: 'ether_cyan',
  unlockedSkinIds: ['ether_cyan'],
  activeWeapon: 'laser',
  unlockedWeapons: ['laser'],
  weaponLevels: {
    laser: 1,
    plasma: 1,
    missile: 1,
    quantum: 1,
  },
  upgrades: {
    hullLevel: 1,
    shieldRegenLevel: 1,
    thrusterLevel: 1,
    weaponPowerLevel: 1,
    gravShieldLevel: 1,
    magnetBoostLevel: 1,
  },
  unlockedLevel: 1,
  highScore: 0,
  totalKills: 0,
  answeredTriviaIds: [],
  correctTriviaCount: 0,
  totalTriviaCount: 0,
  soundEnabled: true,
  autoFire: true,
};

export function loadPlayerSave(): PlayerSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return cloneDefaultSave();
    }
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    const shipTier = ([1, 2, 3, 4, 5].includes(parsed.shipTier ?? 1) ? parsed.shipTier : 1) as ShipTier;
    const unlockedTiers =
      Array.isArray(parsed.unlockedTiers) && parsed.unlockedTiers.length > 0
        ? (parsed.unlockedTiers.filter((t) => [1, 2, 3, 4, 5].includes(t)) as ShipTier[])
        : [1 as ShipTier];
    if (!unlockedTiers.includes(1)) unlockedTiers.unshift(1);

    const unlockedSkinIds =
      Array.isArray(parsed.unlockedSkinIds) && parsed.unlockedSkinIds.length > 0
        ? parsed.unlockedSkinIds
        : ['ether_cyan'];

    const validWeapons: WeaponId[] = ['laser', 'plasma', 'missile', 'quantum'];
    const unlockedWeapons =
      Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? parsed.unlockedWeapons.filter((w): w is WeaponId => validWeapons.includes(w))
        : ['laser' as WeaponId];
    if (!unlockedWeapons.includes('laser')) unlockedWeapons.unshift('laser');

    const activeWeapon =
      parsed.activeWeapon && unlockedWeapons.includes(parsed.activeWeapon)
        ? parsed.activeWeapon
        : 'laser';

    return {
      starlight: typeof parsed.starlight === 'number' ? parsed.starlight : DEFAULT_SAVE.starlight,
      shipTier,
      unlockedTiers,
      activeSkinId: typeof parsed.activeSkinId === 'string' ? parsed.activeSkinId : 'ether_cyan',
      unlockedSkinIds,
      activeWeapon,
      unlockedWeapons,
      weaponLevels: {
        laser: parsed.weaponLevels?.laser ?? 1,
        plasma: parsed.weaponLevels?.plasma ?? 1,
        missile: parsed.weaponLevels?.missile ?? 1,
        quantum: parsed.weaponLevels?.quantum ?? 1,
      },
      upgrades: {
        hullLevel: parsed.upgrades?.hullLevel ?? 1,
        shieldRegenLevel: parsed.upgrades?.shieldRegenLevel ?? 1,
        thrusterLevel: parsed.upgrades?.thrusterLevel ?? 1,
        weaponPowerLevel: parsed.upgrades?.weaponPowerLevel ?? 1,
        gravShieldLevel: parsed.upgrades?.gravShieldLevel ?? 1,
        magnetBoostLevel: parsed.upgrades?.magnetBoostLevel ?? 1,
      },
      unlockedLevel: Math.min(5, Math.max(1, parsed.unlockedLevel ?? 1)),
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      totalKills: typeof parsed.totalKills === 'number' ? parsed.totalKills : 0,
      answeredTriviaIds: Array.isArray(parsed.answeredTriviaIds) ? parsed.answeredTriviaIds : [],
      correctTriviaCount: typeof parsed.correctTriviaCount === 'number' ? parsed.correctTriviaCount : 0,
      totalTriviaCount: typeof parsed.totalTriviaCount === 'number' ? parsed.totalTriviaCount : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      autoFire: typeof parsed.autoFire === 'boolean' ? parsed.autoFire : true,
    };
  } catch {
    return cloneDefaultSave();
  }
}

function cloneDefaultSave(): PlayerSave {
  return {
    ...DEFAULT_SAVE,
    unlockedTiers: [...DEFAULT_SAVE.unlockedTiers],
    unlockedSkinIds: [...DEFAULT_SAVE.unlockedSkinIds],
    unlockedWeapons: [...DEFAULT_SAVE.unlockedWeapons],
    weaponLevels: { ...DEFAULT_SAVE.weaponLevels },
    upgrades: { ...DEFAULT_SAVE.upgrades },
    answeredTriviaIds: [],
  };
}

export function savePlayerProgress(save: PlayerSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage quota failures
  }
}

export function resetPlayerProgress(): PlayerSave {
  const fresh = cloneDefaultSave();
  savePlayerProgress(fresh);
  return fresh;
}
