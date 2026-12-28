import type { BlessingConfig } from '../types';

export const BLESSINGS: BlessingConfig[] = [
  {
    id: 'element_affinity',
    name: '元素亲和',
    description: '随机提升某元素伤害 +15%',
    icon: 'affinity',
    effect: {
      elementAffinity: { element: 'fire', amount: 0.15 },
    },
    stackable: true,
    maxStacks: 10,
  },
  {
    id: 'spell_pierce',
    name: '法术穿透',
    description: '所有法术穿透 +1',
    icon: 'pierce',
    effect: {
      pierceBonus: 1,
    },
    stackable: true,
    maxStacks: 5,
  },
  {
    id: 'chain_enhance',
    name: '连锁强化',
    description: '闪电链连锁 +1',
    icon: 'chain',
    effect: {
      chainBonus: 1,
    },
    stackable: true,
    maxStacks: 5,
  },
  {
    id: 'cooldown_reduction',
    name: '冷却缩减',
    description: '所有法术冷却 -10%',
    icon: 'cooldown',
    effect: {
      cooldownReduction: 0.1,
    },
    stackable: true,
    maxStacks: 5,
  },
  {
    id: 'mana_surge',
    name: '魔力涌动',
    description: '魔力回复速度 +20%',
    icon: 'mana',
    effect: {
      manaRegenBonus: 0.2,
    },
    stackable: true,
    maxStacks: 5,
  },
  {
    id: 'swift_step',
    name: '疾风步',
    description: '移动速度 +15%',
    icon: 'speed',
    effect: {
      moveSpeedBonus: 0.15,
    },
    stackable: true,
    maxStacks: 5,
  },
  {
    id: 'pickup_range',
    name: '广域拾取',
    description: '拾取范围 +50%',
    icon: 'pickup',
    effect: {
      pickupRangeBonus: 0.5,
    },
    stackable: true,
    maxStacks: 5,
  },
  {
    id: 'reaction_boost',
    name: '元素反应强化',
    description: '所有元素反应伤害 +25%',
    icon: 'reaction',
    effect: {
      reactionDamageBonus: 0.25,
    },
    stackable: true,
    maxStacks: 5,
  },
];
