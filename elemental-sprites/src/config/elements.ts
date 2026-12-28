import type { ElementType, ReactionEntry } from '../types';

// 元素定义
export const ELEMENTS: Record<
  ElementType,
  { name: string; color: number; secondaryColor: number; icon: string }
> = {
  fire: { name: '火', color: 0xff6b3d, secondaryColor: 0xffaa44, icon: 'fire' },
  water: {
    name: '水',
    color: 0x4db8ff,
    secondaryColor: 0x88ddff,
    icon: 'water',
  },
  wind: {
    name: '风',
    color: 0x7dffae,
    secondaryColor: 0xaaffcc,
    icon: 'wind',
  },
  lightning: {
    name: '雷',
    color: 0xffee4d,
    secondaryColor: 0xffff88,
    icon: 'lightning',
  },
};

export const ELEMENT_ORDER: ElementType[] = ['fire', 'water', 'wind', 'lightning'];

// 元素反应表 — key 格式: "elem1+elem2" (按字母排序保证一致性)
export const REACTION_TABLE: Record<string, ReactionEntry> = {
  'fire+wind': {
    name: '扩散',
    damageMultiplier: 1.5,
    effect: 'spread_burn',
    radius: 80,
    duration: 3000,
  },
  'lightning+water': {
    name: '感电',
    damageMultiplier: 1.3,
    effect: 'chain_stun',
    chainCount: 3,
    duration: 1500,
  },
  'fire+water': {
    name: '蒸发',
    damageMultiplier: 1.8,
    effect: 'clear_cold',
  },
  'lightning+wind': {
    name: '超载',
    damageMultiplier: 1.4,
    effect: 'overload',
    radius: 60,
    duration: 2000,
  },
  'water+wind': {
    name: '冻结',
    damageMultiplier: 1.0,
    effect: 'freeze',
    duration: 2500,
  },
  'fire+lightning': {
    name: '碎裂',
    damageMultiplier: 1.6,
    effect: 'shatter',
    radius: 50,
  },
};

// 获取元素反应 key
export function getReactionKey(a: ElementType, b: ElementType): string {
  return [a, b].sort().join('+');
}

// 查询元素反应
export function getReaction(
  a: ElementType,
  b: ElementType,
): ReactionEntry | null {
  const key = getReactionKey(a, b);
  return REACTION_TABLE[key] || null;
}
