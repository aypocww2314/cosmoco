export type GameState =
  | 'TITLE_MENU'
  | 'HANGAR'
  | 'PLAYING'
  | 'PAUSED'
  | 'TRIVIA'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'VICTORY';

export type ShipTier = 1 | 2 | 3 | 4 | 5;

export type WeaponId = 'laser' | 'plasma' | 'missile' | 'quantum';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  subtitle: string;
  description: string;
  unlockCost: number;
  upgradeCosts: number[]; // for levels 1..3
  baseDamage: number;
  fireInterval: number; // seconds
  projectileSpeed: number;
  color: string;
  hotkey: string;
}

export interface ShipUpgrades {
  hullLevel: number;         // 1..5: max hull
  shieldRegenLevel: number;  // 1..5: max shield & regen speed
  thrusterLevel: number;     // 1..5: agility & boost speed
  weaponPowerLevel: number;  // 1..5: global weapon damage & fire rate
  gravShieldLevel: number;   // 1..5: black hole pull & damage resistance
  magnetBoostLevel: number;  // 1..5: crystal magnet radius & boost recharge
}

export interface ShipModelSpec {
  tier: ShipTier;
  code: string;
  name: string;
  era: string;
  description: string;
  unlockCost: number;
  baseSpeed: number;
  baseAgility: number;
  baseHull: number;
  baseShield: number;
  primaryColor: string;
  accentColor: string;
  thrusterColor: string;
}

export type PlanetKind = 'terran' | 'gas_giant' | 'ice_world' | 'volcanic' | 'elysium';

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  distanceGoal: number;
  cruiseSpeed: number;       // 3D units/sec — ramps up every level!
  speedMultiplierLabel: string;
  nebulaHex: number;
  fogHex: number;
  accentHex: number;
  planetKind: PlanetKind;
  planetName: string;
  hasRings: boolean;
  enemySpawnInterval: number;
  obstacleInterval: number;
  meteoriteRate: number;
  blackHoleRate: number;
  enemyHpMultiplier: number;
  rewardBonus: number;
}

export interface TriviaQuestion {
  id: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface ShipStyleSkin {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  hullTint: string;
  accentColor: string;
  thrusterColor: string;
}

export interface PlayerSave {
  starlight: number;
  shipTier: ShipTier;
  unlockedTiers: ShipTier[];
  activeSkinId: string;
  unlockedSkinIds: string[];
  activeWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  weaponLevels: Record<WeaponId, number>;
  upgrades: ShipUpgrades;
  unlockedLevel: number;
  highScore: number;
  totalKills: number;
  answeredTriviaIds: string[];
  correctTriviaCount: number;
  totalTriviaCount: number;
  soundEnabled: boolean;
  autoFire: boolean;
}

export interface HudSnapshot {
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  boostCharge: number; // 0..100
  speedUnits: number;  // live 3D speed readout
  progress: number;    // 0..1
  distance: number;
  distanceGoal: number;
  levelStarlight: number;
  score: number;
  enemiesDestroyed: number;
  nearBlackHole: boolean;
  meteorWarning: boolean;
}

export interface LevelRunSummary {
  levelId: number;
  levelName: string;
  starlightEarned: number;
  scoreEarned: number;
  enemiesDestroyed: number;
  triviaCorrect: number;
  triviaTotal: number;
  hullRemainingPct: number;
  victory: boolean;
}
