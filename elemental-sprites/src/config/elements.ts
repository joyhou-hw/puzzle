import type { ElementType, ReactionEntry } from '../types';

// ============================================================
// 14元素配置体系
// ============================================================

/**
 * 14元素定义表
 * - 基础元素 (rarity 1): fire / water / wind / lightning
 * - 进阶元素 (rarity 2): ice / light / dark / earth / metal
 * - 稀有元素 (rarity 3): life / chaos / wither / soul / blood
 */
export const ELEMENTS: Record<ElementType, {
  id: ElementType;
  name: string;
  color: number;
  secondaryColor: number;
  icon: string;
  category: 'basic' | 'advanced' | 'rare';
  rarity: number;
  coreTrait: string;
  statusEffect: string;
  unlockWave: number;
}> = {
  // ── 基础元素 (rarity 1, category 'basic') ──────────────────
  fire: {
    id: 'fire',
    name: '火',
    color: 0xff6b3d,
    secondaryColor: 0xffaa44,
    icon: 'fire',
    category: 'basic',
    rarity: 1,
    coreTrait: '持续燃烧DOT',
    statusEffect: 'burn',
    unlockWave: 1,
  },
  water: {
    id: 'water',
    name: '水',
    color: 0x4db8ff,
    secondaryColor: 0x88ddff,
    icon: 'water',
    category: 'basic',
    rarity: 1,
    coreTrait: '减速冰冻铺垫',
    statusEffect: 'slow',
    unlockWave: 2,
  },
  wind: {
    id: 'wind',
    name: '风',
    color: 0x7dffae,
    secondaryColor: 0xaaffcc,
    icon: 'wind',
    category: 'basic',
    rarity: 1,
    coreTrait: '击退穿透扩散',
    statusEffect: 'knockback',
    unlockWave: 3,
  },
  lightning: {
    id: 'lightning',
    name: '雷',
    color: 0xffee4d,
    secondaryColor: 0xffff88,
    icon: 'lightning',
    category: 'basic',
    rarity: 1,
    coreTrait: '连锁瞬发',
    statusEffect: 'stun',
    unlockWave: 4,
  },

  // ── 进阶元素 (rarity 2, category 'advanced') ───────────────
  ice: {
    id: 'ice',
    name: '冰',
    color: 0x88ddff,
    secondaryColor: 0xbbffff,
    icon: 'ice',
    category: 'advanced',
    rarity: 2,
    coreTrait: '冰冻定身碎冰',
    statusEffect: 'freeze',
    unlockWave: 5,
  },
  light: {
    id: 'light',
    name: '光',
    color: 0xfff8dc,
    secondaryColor: 0xffffaa,
    icon: 'light',
    category: 'advanced',
    rarity: 2,
    coreTrait: '治疗驱散真实伤害',
    statusEffect: 'purify',
    unlockWave: 10,
  },
  dark: {
    id: 'dark',
    name: '暗',
    color: 0x6a0dad,
    secondaryColor: 0x9a3dcf,
    icon: 'dark',
    category: 'advanced',
    rarity: 2,
    coreTrait: '吸血腐蚀诅咒',
    statusEffect: 'curse',
    unlockWave: 10,
  },
  earth: {
    id: 'earth',
    name: '土',
    color: 0xc8a060,
    secondaryColor: 0xe0c080,
    icon: 'earth',
    category: 'advanced',
    rarity: 2,
    coreTrait: '护盾重力AOE',
    statusEffect: 'shield',
    unlockWave: 15,
  },
  metal: {
    id: 'metal',
    name: '金',
    color: 0xdaa520,
    secondaryColor: 0xffd700,
    icon: 'metal',
    category: 'advanced',
    rarity: 2,
    coreTrait: '反弹破甲暴击',
    statusEffect: 'pierce_break',
    unlockWave: 15,
  },

  // ── 稀有元素 (rarity 3, category 'rare') ──────────────────
  life: {
    id: 'life',
    name: '生命',
    color: 0xff5577,
    secondaryColor: 0xff88aa,
    icon: 'life',
    category: 'rare',
    rarity: 3,
    coreTrait: '持续治疗复活',
    statusEffect: 'regen',
    unlockWave: 20,
  },
  chaos: {
    id: 'chaos',
    name: '混沌',
    color: 0xff00ff,
    secondaryColor: 0xcc66cc,
    icon: 'chaos',
    category: 'rare',
    rarity: 3,
    coreTrait: '随机效果混沌',
    statusEffect: 'random',
    unlockWave: 25,
  },
  wither: {
    id: 'wither',
    name: '枯萎',
    color: 0x8b0000,
    secondaryColor: 0xbb2222,
    icon: 'wither',
    category: 'rare',
    rarity: 3,
    coreTrait: '最大HP百分比伤害衰老',
    statusEffect: 'decay',
    unlockWave: 30,
  },
  soul: {
    id: 'soul',
    name: '灵魂',
    color: 0x9932cc,
    secondaryColor: 0xbb66dd,
    icon: 'soul',
    category: 'rare',
    rarity: 3,
    coreTrait: '吸魂亡灵控制',
    statusEffect: 'soul_drain',
    unlockWave: 35,
  },
  blood: {
    id: 'blood',
    name: '气血',
    color: 0xcc1100,
    secondaryColor: 0xee3322,
    icon: 'blood',
    category: 'rare',
    rarity: 3,
    coreTrait: '以血换力狂战',
    statusEffect: 'blood_cost',
    unlockWave: 40,
  },
};

// ============================================================
// 元素解锁顺序 (按 unlockWave 升序)
// ============================================================
export const ELEMENT_ORDER: ElementType[] = [
  'fire',       // wave 1
  'water',      // wave 2
  'wind',       // wave 3
  'lightning',  // wave 4
  'ice',        // wave 5
  'light',      // wave 10
  'dark',       // wave 10
  'earth',      // wave 15
  'metal',      // wave 15
  'life',       // wave 20
  'chaos',      // wave 25
  'wither',     // wave 30
  'soul',       // wave 35
  'blood',      // wave 40
];

// ============================================================
// 二元素反应表
// key 格式: "elemA+elemB" (按字母排序保证一致性)
// 至少 32 种二元素反应
// ============================================================
export const REACTION_TABLE: Record<string, ReactionEntry> = {
  // ── 火 fire × ──────────────────────────────────────────
  'fire+wind': {
    name: '扩散',
    damageMultiplier: 1.5,
    effect: 'spread_burn',
    radius: 80,
    duration: 3000,
  },
  'fire+water': {
    name: '蒸发',
    damageMultiplier: 1.8,
    effect: 'clear_cold',
  },
  'fire+ice': {
    name: '融冰',
    damageMultiplier: 2.0,
    effect: 'melt_freeze',
  },
  'fire+lightning': {
    name: '碎裂',
    damageMultiplier: 1.6,
    effect: 'shatter',
    radius: 50,
  },
  'fire+earth': {
    name: '熔岩',
    damageMultiplier: 1.3,
    effect: 'lava_burn',
    radius: 60,
    duration: 5000,
  },
  'fire+metal': {
    name: '灼甲',
    damageMultiplier: 1.4,
    effect: 'armor_break',
    duration: 3000,
  },
  'fire+light': {
    name: '圣焰',
    damageMultiplier: 1.5,
    effect: 'holy_burn',
    duration: 4000,
  },
  'fire+dark': {
    name: '地狱火',
    damageMultiplier: 2.2,
    effect: 'hellfire',
    duration: 5000,
  },

  // ── 水 water × (不含已列出的 fire 组合) ─────────────────
  'water+wind': {
    name: '冻结',
    damageMultiplier: 1.0,
    effect: 'freeze',
    duration: 2500,
  },
  'lightning+water': {
    name: '感电',
    damageMultiplier: 1.3,
    effect: 'chain_stun',
    chainCount: 3,
    duration: 1500,
  },
  'water+ice': {
    name: '深寒',
    damageMultiplier: 1.2,
    effect: 'deep_freeze',
    duration: 4000,
  },
  'light+water': {
    name: '净水',
    damageMultiplier: 0.8,
    effect: 'purify',
  },
  'dark+water': {
    name: '污染',
    damageMultiplier: 1.3,
    effect: 'poison',
    duration: 3000,
  },

  // ── 雷 lightning × ─────────────────────────────────────
  'lightning+wind': {
    name: '超载',
    damageMultiplier: 1.4,
    effect: 'overload',
    radius: 60,
    duration: 2000,
  },
  'ice+lightning': {
    name: '超导',
    damageMultiplier: 1.5,
    effect: 'super_conduct',
    duration: 1000,
  },
  'earth+lightning': {
    name: '接地',
    damageMultiplier: 1.6,
    effect: 'earthquake',
    radius: 80,
    duration: 1000,
  },
  'lightning+metal': {
    name: '磁暴',
    damageMultiplier: 1.7,
    effect: 'magnetic_storm',
    chainCount: 5,
    radius: 100,
  },

  // ── 冰 ice × ───────────────────────────────────────────
  'ice+wind': {
    name: '风雪',
    damageMultiplier: 1.3,
    effect: 'blizzard',
    radius: 80,
    duration: 2000,
  },
  'earth+ice': {
    name: '冰墙',
    damageMultiplier: 0.5,
    effect: 'ice_wall',
    duration: 3000,
  },

  // ── 光 light × 暗 dark (对立) ──────────────────────────
  'dark+light': {
    name: '黯灭',
    damageMultiplier: 3.0,
    effect: 'annihilation',
    radius: 100,
  },

  // ── 暗 dark × ─────────────────────────────────────────
  'dark+life': {
    name: '堕落',
    damageMultiplier: 1.0,
    effect: 'corruption',
    duration: 5000,
  },
  'dark+soul': {
    name: '灵魂收割',
    damageMultiplier: 2.0,
    effect: 'soul_harvest',
  },
  'blood+dark': {
    name: '血祭',
    damageMultiplier: 2.5,
    effect: 'blood_sacrifice',
    radius: 120,
  },

  // ── 生命 life × ────────────────────────────────────────
  'life+light': {
    name: '复苏',
    damageMultiplier: 0.5,
    effect: 'revival',
  },
  'earth+life': {
    name: '根缚',
    damageMultiplier: 1.0,
    effect: 'root',
    duration: 3000,
  },

  // ── 混沌 chaos × (与所有元素共鸣) ──────────────────────
  'chaos+fire': {
    name: '混沌共鸣',
    damageMultiplier: 2.0,
    effect: 'chaos_resonance',
  },
  'chaos+water': {
    name: '混沌共鸣',
    damageMultiplier: 1.5,
    effect: 'chaos_resonance',
  },
  'chaos+wind': {
    name: '混沌共鸣',
    damageMultiplier: 2.5,
    effect: 'chaos_resonance',
  },
  'chaos+lightning': {
    name: '混沌共鸣',
    damageMultiplier: 1.8,
    effect: 'chaos_resonance',
  },
  'chaos+ice': {
    name: '混沌共鸣',
    damageMultiplier: 1.2,
    effect: 'chaos_resonance',
  },
  'chaos+light': {
    name: '混沌共鸣',
    damageMultiplier: 1.3,
    effect: 'chaos_resonance',
  },
  'chaos+dark': {
    name: '混沌共鸣',
    damageMultiplier: 3.0,
    effect: 'chaos_resonance',
  },
  'chaos+earth': {
    name: '混沌共鸣',
    damageMultiplier: 1.6,
    effect: 'chaos_resonance',
  },
  'chaos+metal': {
    name: '混沌共鸣',
    damageMultiplier: 1.4,
    effect: 'chaos_resonance',
  },
  'chaos+life': {
    name: '混沌共鸣',
    damageMultiplier: 1.0,
    effect: 'chaos_resonance',
  },
  'chaos+soul': {
    name: '混沌共鸣',
    damageMultiplier: 2.2,
    effect: 'chaos_resonance',
  },
  'chaos+wither': {
    name: '混沌共鸣',
    damageMultiplier: 2.8,
    effect: 'chaos_resonance',
  },
  'blood+chaos': {
    name: '混沌共鸣',
    damageMultiplier: 1.9,
    effect: 'chaos_resonance',
  },

  // ── 枯萎 wither × ──────────────────────────────────────
  'light+wither': {
    name: '暮光',
    damageMultiplier: 1.5,
    effect: 'twilight',
    duration: 3000,
  },
  'life+wither': {
    name: '生死轮转',
    damageMultiplier: 1.2,
    effect: 'life_cycle',
    duration: 5000,
  },

  // ── 灵魂 soul × ───────────────────────────────────────
  'light+soul': {
    name: '升华',
    damageMultiplier: 5.0,
    effect: 'ascension',
  },
  'blood+soul': {
    name: '归魂',
    damageMultiplier: 1.0,
    effect: 'soul_return',
  },

  // ── 气血 blood × ──────────────────────────────────────
  'blood+earth': {
    name: '铁血',
    damageMultiplier: 1.0,
    effect: 'iron_blood',
    duration: 5000,
  },
  'blood+metal': {
    name: '锐血',
    damageMultiplier: 1.8,
    effect: 'sharp_blood',
  },
};

// ============================================================
// 工具函数
// ============================================================

/**
 * 获取元素反应 key
 * 将两个元素按字母排序后用 '+' 连接，保证 key 的一致性
 */
export function getReactionKey(a: ElementType, b: ElementType): string {
  return [a, b].sort().join('+');
}

/**
 * 查询元素反应
 * 返回对应的 ReactionEntry，若无反应则返回 null
 */
export function getReaction(a: ElementType, b: ElementType): ReactionEntry | null {
  const key = getReactionKey(a, b);
  return REACTION_TABLE[key] || null;
}
