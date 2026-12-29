// ============================================================
// 子弹类型配置 - 4种特殊子弹类型
// ============================================================

/**
 * 子弹类型
 * - normal: 普通子弹（默认）
 * - pierce: 穿甲子弹，穿透一条线上多个目标
 * - shotgun: 散弹，扇形发射5颗子弹
 * - splash: 溅射子弹，击中后裂变为2颗小弹追踪附近敌人
 * - cannon: 火炮，击中第一个目标后范围爆炸AOE
 */
export type BulletType = 'normal' | 'pierce' | 'shotgun' | 'splash' | 'cannon';

/**
 * 子弹类型配置
 */
export interface BulletTypeConfig {
  type: BulletType;
  name: string;
  cooldown: number;      // 额外冷却倍率
  manaCost: number;      // 额外法力消耗倍率
  damage: number;        // 伤害倍率
  description: string;
  color: number;         // 子弹视觉颜色
}

/**
 * 子弹类型配置表
 */
export const BULLET_TYPES: Record<BulletType, BulletTypeConfig> = {
  normal: {
    type: 'normal',
    name: '普通弹',
    cooldown: 1.0,
    manaCost: 1.0,
    damage: 1.0,
    description: '标准子弹，无特殊效果',
    color: 0xffffff,
  },
  pierce: {
    type: 'pierce',
    name: '穿甲弹',
    cooldown: 1.2,
    manaCost: 1.3,
    damage: 0.8,
    description: '穿透一条线上最多5个目标',
    color: 0x00ffff,
  },
  shotgun: {
    type: 'shotgun',
    name: '散弹',
    cooldown: 1.5,
    manaCost: 1.5,
    damage: 0.4,
    description: '扇形发射5颗子弹',
    color: 0xffaa00,
  },
  splash: {
    type: 'splash',
    name: '溅射弹',
    cooldown: 1.3,
    manaCost: 1.4,
    damage: 0.6,
    description: '击中目标后裂变为2颗小弹追踪附近敌人',
    color: 0xff00ff,
  },
  cannon: {
    type: 'cannon',
    name: '火炮',
    cooldown: 2.0,
    manaCost: 2.0,
    damage: 1.5,
    description: '击中第一个目标后爆炸，80px范围AOE',
    color: 0xff3300,
  },
};

/**
 * 子弹类型切换顺序（TAB键循环）
 */
export const BULLET_TYPE_ORDER: BulletType[] = [
  'normal',
  'pierce',
  'shotgun',
  'splash',
  'cannon',
];

/**
 * 散弹参数
 */
export const SHOTGUN_CONFIG = {
  count: 5,            // 子弹数量
  spread: 0.3,         // 总扇形角度（弧度）
  angleStep: 0.15,     // 角度间隔（弧度）
};

/**
 * 穿甲弹参数
 */
export const PIERCE_CONFIG = {
  pierceCount: 5,      // 穿透目标数
};

/**
 * 溅射弹参数
 */
export const SPLASH_CONFIG = {
  splitCount: 2,       // 裂变小弹数量
  seekRange: 200,      // 追踪范围
  splitDamageFactor: 0.5, // 小弹伤害倍率
};

/**
 * 火炮参数
 */
export const CANNON_CONFIG = {
  explosionRadius: 80, // AOE爆炸半径
  aoeDamageFactor: 1.0, // AOE伤害倍率（相对子弹伤害）
};
