import { WeaponId, WeaponSpec } from '../types/game';

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  laser: {
    id: 'laser',
    name: 'Импульсный лазер',
    subtitle: 'Скорострельные сдвоенные лучи',
    description:
      'Точные сдвоенные лазурные импульсы с высокой скорострельностью. Идеальны для перехвата быстрых роботов-разведчиков.',
    unlockCost: 0,
    upgradeCosts: [0, 85, 175],
    baseDamage: 18,
    fireInterval: 0.16,
    projectileSpeed: 135,
    color: '#38bdf8',
    hotkey: '1',
  },
  plasma: {
    id: 'plasma',
    name: 'Плазменная пушка',
    subtitle: 'Тяжёлые огненные сферы',
    description:
      'Выстреливает концентрированные сгустки звёздной плазмы. Наносит сокрушительный урон бронированным злодеям и космическим тварям.',
    unlockCost: 110,
    upgradeCosts: [0, 105, 210],
    baseDamage: 46,
    fireInterval: 0.36,
    projectileSpeed: 105,
    color: '#fb923c',
    hotkey: '2',
  },
  missile: {
    id: 'missile',
    name: 'Ракеты «Звезда»',
    subtitle: 'Самонаводящиеся микроракеты',
    description:
      'Выпускает манёвренные боеголовки, которые сами захватывают цель и преследуют уклоняющихся врагов в 3D-пространстве.',
    unlockCost: 190,
    upgradeCosts: [0, 125, 245],
    baseDamage: 38,
    fireInterval: 0.42,
    projectileSpeed: 88,
    color: '#34d399',
    hotkey: '3',
  },
  quantum: {
    id: 'quantum',
    name: 'Квантовый три-луч',
    subtitle: 'Веерный гиперпространственный залп',
    description:
      'Залп из трёх расходящихся квантовых разрядов. Накрывает широкую зону и мгновенно сметает рой врагов и астероидов.',
    unlockCost: 310,
    upgradeCosts: [0, 155, 290],
    baseDamage: 25,
    fireInterval: 0.24,
    projectileSpeed: 145,
    color: '#c084fc',
    hotkey: '4',
  },
};

export const WEAPON_LIST: WeaponSpec[] = [
  WEAPONS.laser,
  WEAPONS.plasma,
  WEAPONS.missile,
  WEAPONS.quantum,
];
