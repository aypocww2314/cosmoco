import { ShipModelSpec, ShipStyleSkin, ShipTier, ShipUpgrades } from '../types/game';

export const SHIP_MODELS: Record<ShipTier, ShipModelSpec> = {
  1: {
    tier: 1,
    code: 'MK-I',
    name: 'Искра-1',
    era: 'Классический разведчик',
    description:
      'Компактный титановый истребитель-разведчик с дельта-крылом и центральным ионным двигателем.',
    unlockCost: 0,
    baseSpeed: 1.0,
    baseAgility: 1.0,
    baseHull: 100,
    baseShield: 50,
    primaryColor: '#cbd5e1',
    accentColor: '#38bdf8',
    thrusterColor: '#60a5fa',
  },
  2: {
    tier: 2,
    code: 'MK-II',
    name: 'Астра-II',
    era: 'Стреловидный перехватчик',
    description:
      'Острые стреловидные крылья, переднее оперение и сдвоенные плазменные турбины для стремительных манёвров.',
    unlockCost: 130,
    baseSpeed: 1.12,
    baseAgility: 1.15,
    baseHull: 125,
    baseShield: 80,
    primaryColor: '#e2e8f0',
    accentColor: '#22d3ee',
    thrusterColor: '#06b6d4',
  },
  3: {
    tier: 3,
    code: 'MK-III',
    name: 'Зенит-III',
    era: 'Штурмовой крейсер',
    description:
      'Раздвоенный нос, защитное кольцо реактора и тройные дюзы. Легко выдерживает плотный огонь врагов.',
    unlockCost: 260,
    baseSpeed: 1.24,
    baseAgility: 1.28,
    baseHull: 155,
    baseShield: 115,
    primaryColor: '#f1f5f9',
    accentColor: '#34d399',
    thrusterColor: '#10b981',
  },
  4: {
    tier: 4,
    code: 'MK-IV',
    name: 'Солярис-IV',
    era: 'Фотонный парусник',
    description:
      'Изогнутые серповидные крылья с парящими магнитными гондолами и усиленной системой охлаждения орудий.',
    unlockCost: 420,
    baseSpeed: 1.36,
    baseAgility: 1.42,
    baseHull: 185,
    baseShield: 150,
    primaryColor: '#f8fafc',
    accentColor: '#fbbf24',
    thrusterColor: '#f59e0b',
  },
  5: {
    tier: 5,
    code: 'MK-V',
    name: 'Элизиум-V',
    era: 'Квантовый флагман будущего',
    description:
      'Совершенный корабль новой эры: скульптурный корпус, вращающиеся квантовые кристаллы-стабилизаторы и гипер-двигатели.',
    unlockCost: 640,
    baseSpeed: 1.5,
    baseAgility: 1.58,
    baseHull: 225,
    baseShield: 195,
    primaryColor: '#ffffff',
    accentColor: '#38bdf8',
    thrusterColor: '#a78bfa',
  },
};

export const SHIP_SKINS: ShipStyleSkin[] = [
  {
    id: 'ether_cyan',
    name: 'Лазурный эфир',
    subtitle: 'Классическая бело-голубая палитра флота',
    cost: 0,
    hullTint: '#f1f5f9',
    accentColor: '#38bdf8',
    thrusterColor: '#60a5fa',
  },
  {
    id: 'solar_gold',
    name: 'Солнечный титан',
    subtitle: 'Позолоченная обшивка и янтарный форсаж',
    cost: 70,
    hullTint: '#fef3c7',
    accentColor: '#fbbf24',
    thrusterColor: '#f59e0b',
  },
  {
    id: 'emerald_pulse',
    name: 'Изумрудный неон',
    subtitle: 'Титановый корпус с биолюминесцентным свечением',
    cost: 95,
    hullTint: '#e2e8f0',
    accentColor: '#34d399',
    thrusterColor: '#10b981',
  },
  {
    id: 'amethyst_warp',
    name: 'Квантовый аметист',
    subtitle: 'Сияющий фиолетово-звёздный спектр двигателей',
    cost: 125,
    hullTint: '#ede9fe',
    accentColor: '#c084fc',
    thrusterColor: '#a855f7',
  },
  {
    id: 'obsidian_crimson',
    name: 'Тёмный обсидиан',
    subtitle: 'Углеродная стелс-броня и рубиновые сопла',
    cost: 160,
    hullTint: '#475569',
    accentColor: '#fb7185',
    thrusterColor: '#f43f5e',
  },
];

export interface UpgradeTrack {
  key: keyof ShipUpgrades;
  name: string;
  subtitle: string;
  maxLevel: number;
  costs: number[];
  effectLabel: (level: number) => string;
}

export const UPGRADE_TRACKS: UpgradeTrack[] = [
  {
    key: 'thrusterLevel',
    name: 'Маневровые двигатели',
    subtitle: 'Повышает точность и резкость 3D-уклонения, а также скорость рывка',
    maxLevel: 5,
    costs: [0, 55, 110, 180, 270],
    effectLabel: (lvl) => `+${(lvl - 1) * 14}% манёвренность`,
  },
  {
    key: 'weaponPowerLevel',
    name: 'Оружейный реактор',
    subtitle: 'Увеличивает урон и скорострельность всех установленных пушек и ракет',
    maxLevel: 5,
    costs: [0, 65, 130, 210, 310],
    effectLabel: (lvl) => `+${(lvl - 1) * 20}% мощь оружия`,
  },
  {
    key: 'hullLevel',
    name: 'Титановая броня корпуса',
    subtitle: 'Усиливает максимальную прочность обшивки при столкновениях и обстреле',
    maxLevel: 5,
    costs: [0, 60, 115, 185, 275],
    effectLabel: (lvl) => `+${(lvl - 1) * 30} к прочности корпуса`,
  },
  {
    key: 'shieldRegenLevel',
    name: 'Генератор энергощита',
    subtitle: 'Расширяет ёмкость силового щита и ускоряет его восстановление в бою',
    maxLevel: 5,
    costs: [0, 65, 125, 200, 295],
    effectLabel: (lvl) => `+${(lvl - 1) * 25} щит · +${(lvl - 1) * 25}% регенерация`,
  },
  {
    key: 'gravShieldLevel',
    name: 'Грави-компенсатор',
    subtitle: 'Гасит притяжение чёрных дыр и смягчает урон у горизонта событий',
    maxLevel: 5,
    costs: [0, 70, 135, 210, 305],
    effectLabel: (lvl) => `-${(lvl - 1) * 15}% тяга чёрных дыр`,
  },
  {
    key: 'magnetBoostLevel',
    name: 'Магнит пыли и накопитель',
    subtitle: 'Притягивает звёздную пыль с большего расстояния и быстрее заряжает импульс',
    maxLevel: 5,
    costs: [0, 55, 105, 170, 250],
    effectLabel: (lvl) => `+${(lvl - 1) * 35}% радиус магнита и заряд`,
  },
];
