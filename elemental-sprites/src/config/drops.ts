import type { DropConfig } from '../types';

export const DROPS: Record<string, DropConfig> = {
  mana_crystal: {
    id: 'mana_crystal',
    type: 'mana_crystal',
    name: '魔力结晶',
    dropChance: 0.8,
    effect: {
      exp: 3,
    },
    color: 0x8a7cf0,
    radius: 8,
  },
  element_rune: {
    id: 'element_rune',
    type: 'element_rune',
    name: '元素符文',
    dropChance: 0.1,
    effect: {
      affinityBoost: { element: 'fire', amount: 0.05 },
    },
    color: 0xffd700,
    radius: 10,
  },
  life_essence: {
    id: 'life_essence',
    type: 'life_essence',
    name: '生命精华',
    dropChance: 0.05,
    effect: {
      heal: 20,
    },
    color: 0xff5577,
    radius: 10,
  },
  magnet: {
    id: 'magnet',
    type: 'magnet',
    name: '磁铁',
    dropChance: 0.03,
    effect: {
      magnetDuration: 5000,
    },
    color: 0x4488ff,
    radius: 10,
  },
  time_slow: {
    id: 'time_slow',
    type: 'time_slow',
    name: '时缓水晶',
    dropChance: 0.02,
    effect: {
      timeSlowFactor: 0.4,
      timeSlowDuration: 4000,
    },
    color: 0xaa88ff,
    radius: 10,
  },
};
