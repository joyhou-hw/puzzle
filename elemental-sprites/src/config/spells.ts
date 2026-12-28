import type { SpellConfig } from '../types';

// 四元素基础法术配置
export const SPELLS: Record<string, SpellConfig> = {
  fireball: {
    id: 'fireball',
    element: 'fire',
    name: '火球',
    damage: 25,
    cooldown: 600,
    manaCost: 8,
    speed: 400,
    radius: 50,
    projectileCount: 1,
    pierce: 0,
    chainCount: 0,
    special: {
      burn: { dps: 8, duration: 3000 },
    },
    color: 0xff6b3d,
    texture: 'projectile_fire',
    projectileRadius: 10,
  },
  ice_shard: {
    id: 'ice_shard',
    element: 'water',
    name: '冰锥',
    damage: 18,
    cooldown: 400,
    manaCost: 5,
    speed: 550,
    radius: 30,
    projectileCount: 1,
    pierce: 1,
    chainCount: 0,
    special: {
      slow: { factor: 0.5, duration: 2000 },
    },
    color: 0x4db8ff,
    texture: 'projectile_water',
    projectileRadius: 8,
  },
  wind_blade: {
    id: 'wind_blade',
    element: 'wind',
    name: '风刃',
    damage: 15,
    cooldown: 350,
    manaCost: 4,
    speed: 600,
    radius: 0,
    projectileCount: 1,
    pierce: 3,
    chainCount: 0,
    special: {
      knockback: 80,
    },
    color: 0x7dffae,
    texture: 'projectile_wind',
    projectileRadius: 7,
  },
  chain_lightning: {
    id: 'chain_lightning',
    element: 'lightning',
    name: '闪电链',
    damage: 20,
    cooldown: 800,
    manaCost: 10,
    speed: 0, // 即时命中
    radius: 0,
    projectileCount: 1,
    pierce: 0,
    chainCount: 3,
    special: {
      chainRange: 150,
    },
    color: 0xffee4d,
    texture: 'projectile_lightning',
    projectileRadius: 6,
  },
};

// 元素对应的法术 ID 映射
export const ELEMENT_SPELL_MAP: Record<string, string> = {
  fire: 'fireball',
  water: 'ice_shard',
  wind: 'wind_blade',
  lightning: 'chain_lightning',
};
