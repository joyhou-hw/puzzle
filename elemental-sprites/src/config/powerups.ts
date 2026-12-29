// ============================================================
// 道具系统 (PowerUpSystem) — 9种特殊道具配置
// ============================================================

/**
 * 道具类型枚举
 */
export type PowerUpType =
  | 'full_heal'
  | 'invincible'
  | 'screen_clear'
  | 'invisibility'
  | 'freeze_all'
  | 'tornado'
  | 'charge'
  | 'meteor'
  | 'black_hole';

/**
 * 道具配置
 */
export interface PowerUpConfig {
  /** 道具类型 */
  type: PowerUpType;
  /** 显示名称 */
  name: string;
  /** 描述 */
  description: string;
  /** 颜色 */
  color: number;
  /** 掉率 (0-1) */
  dropChance: number;
  /** 掉落物 ID (对应 DROPS 中的 key) */
  dropId: string;
  /** 持续时间 (ms)，瞬时效果为 0 */
  duration: number;
}

/**
 * 9种特殊道具配置
 */
export const POWERUPS: Record<PowerUpType, PowerUpConfig> = {
  // ── 满血药剂 ──
  full_heal: {
    type: 'full_heal',
    name: '满血药剂',
    description: '立即恢复全部生命值',
    color: 0xffd700,
    dropChance: 0.08,
    dropId: 'powerup_full_heal',
    duration: 0,
  },

  // ── 无敌护盾 ──
  invincible: {
    type: 'invincible',
    name: '无敌护盾',
    description: '5秒内无敌，免疫一切伤害',
    color: 0x4488ff,
    dropChance: 0.05,
    dropId: 'powerup_invincible',
    duration: 5000,
  },

  // ── 全屏清除 ──
  screen_clear: {
    type: 'screen_clear',
    name: '全屏清除',
    description: '对全屏所有敌人造成200点伤害',
    color: 0xffffff,
    dropChance: 0.03,
    dropId: 'powerup_screen_clear',
    duration: 0,
  },

  // ── 隐身 ──
  invisibility: {
    type: 'invisibility',
    name: '隐身术',
    description: '10秒内隐身，敌人无法瞄准你',
    color: 0x9966ff,
    dropChance: 0.05,
    dropId: 'powerup_invisibility',
    duration: 10000,
  },

  // ── 冰冻全屏 ──
  freeze_all: {
    type: 'freeze_all',
    name: '冰冻全场',
    description: '冰冻全屏敌人5秒',
    color: 0x66ccff,
    dropChance: 0.05,
    dropId: 'powerup_freeze_all',
    duration: 5000,
  },

  // ── 龙卷风 ──
  tornado: {
    type: 'tornado',
    name: '龙卷风',
    description: '将周围敌人卷到一起并吹飞',
    color: 0x00ffaa,
    dropChance: 0.04,
    dropId: 'powerup_tornado',
    duration: 2500,
  },

  // ── 冲锋模式 ──
  charge: {
    type: 'charge',
    name: '冲锋模式',
    description: '10秒内撞击敌人造成50伤害',
    color: 0xff6633,
    dropChance: 0.05,
    dropId: 'powerup_charge',
    duration: 10000,
  },

  // ── 陨石天降 ──
  meteor: {
    type: 'meteor',
    name: '陨石天降',
    description: '天降3颗陨石，造成范围伤害',
    color: 0xff4422,
    dropChance: 0.04,
    dropId: 'powerup_meteor',
    duration: 0,
  },

  // ── 黑洞 ──
  black_hole: {
    type: 'black_hole',
    name: '黑洞',
    description: '创建黑洞吸引敌人并随机传送',
    color: 0x660099,
    dropChance: 0.03,
    dropId: 'powerup_black_hole',
    duration: 5000,
  },
};

/**
 * 所有道具类型列表 (按掉率从高到低排序)
 */
export const POWERUP_LIST: PowerUpConfig[] = Object.values(POWERUPS).sort(
  (a, b) => b.dropChance - a.dropChance,
);
