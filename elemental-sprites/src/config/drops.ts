import type { DropConfig } from '../types';

export const DROPS: Record<string, DropConfig> = {
  // ──────────────────────────────────────────────
  // 基础掉落物 (原有5种)
  // ──────────────────────────────────────────────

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

  // ──────────────────────────────────────────────
  // 装备掉落 (按稀有度分级)
  // ──────────────────────────────────────────────

  gear_normal: {
    id: 'gear_normal',
    type: 'gear',
    name: '普通装备',
    dropChance: 0.03,
    effect: {
      gearRarity: 'normal',
      gearSlots: ['weapon', 'robe', 'accessory1', 'accessory2', 'sigil', 'boots'],
    },
    color: 0xcccccc,
    radius: 12,
  },

  gear_magic: {
    id: 'gear_magic',
    type: 'gear',
    name: '魔法装备',
    dropChance: 0.015,
    effect: {
      gearRarity: 'magic',
      gearSlots: ['weapon', 'robe', 'accessory1', 'accessory2', 'sigil', 'boots'],
    },
    color: 0x4488ff,
    radius: 12,
  },

  gear_rare: {
    id: 'gear_rare',
    type: 'gear',
    name: '稀有装备',
    dropChance: 0.005,
    effect: {
      gearRarity: 'rare',
      gearSlots: ['weapon', 'robe', 'accessory1', 'accessory2', 'sigil', 'boots'],
    },
    color: 0xaa44ff,
    radius: 14,
  },

  gear_epic: {
    id: 'gear_epic',
    type: 'gear',
    name: '史诗装备',
    dropChance: 0.001,
    effect: {
      gearRarity: 'epic',
      gearSlots: ['weapon', 'robe', 'accessory1', 'accessory2', 'sigil', 'boots'],
    },
    color: 0xff8800,
    radius: 14,
  },

  gear_legendary: {
    id: 'gear_legendary',
    type: 'gear',
    name: '传说装备',
    dropChance: 0.0002,
    effect: {
      gearRarity: 'legendary',
      gearSlots: ['weapon', 'robe', 'accessory1', 'accessory2', 'sigil', 'boots'],
    },
    color: 0xff2244,
    radius: 16,
  },

  // ──────────────────────────────────────────────
  // 能力核心
  // ──────────────────────────────────────────────

  ability_core: {
    id: 'ability_core',
    type: 'ability_core',
    name: '能力核心',
    dropChance: 0.005,
    effect: {
      abilityId: 'random',
    },
    color: 0x00ff88,
    radius: 14,
  },

  // ──────────────────────────────────────────────
  // 元素粉尘
  // ──────────────────────────────────────────────

  element_dust: {
    id: 'element_dust',
    type: 'element_dust',
    name: '元素粉尘',
    dropChance: 0.1,
    effect: {
      dustAmount: 1,
      dustElement: 'fire',
    },
    color: 0x88aaff,
    radius: 6,
  },
};
