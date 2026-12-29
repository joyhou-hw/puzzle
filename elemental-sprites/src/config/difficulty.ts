import type { DifficultyLevel } from '../types';

// ============================================================
// 难度配置表
// - 4个难度等级: easy / normal / hard / expert
// - 控制敌人参数、道具参数、经验参数、玩家参数、自动选择、死亡惩罚、复活
// ============================================================

export interface DifficultyConfig {
  level: DifficultyLevel;
  name: string;
  description: string;
  color: string;           // 显示颜色
  // 敌人参数
  enemyHpMultiplier: number;     // 敌人血量倍率
  enemyDamageMultiplier: number;  // 敌人伤害倍率
  enemySpeedMultiplier: number;   // 敌人速度倍率
  spawnIntervalMultiplier: number; // 生成间隔倍率（越大越慢）
  // 道具参数
  dropRateMultiplier: number;     // 道具掉率倍率
  // 经验参数
  expMultiplier: number;          // 经验获取倍率
  // 玩家参数
  playerHpBonus: number;          // 玩家血量加成
  playerManaRegenBonus: number;   // 玩家魔力恢复加成
  // 自动选择
  autoSelectUpgrades: boolean;     // 自动选择升级能力
  autoSelectBullets: boolean;      // 自动切换子弹类型
  autoSelectGear: boolean;         // 自动装备
  // 死亡惩罚
  dropItemsOnDeath: boolean;       // 死亡掉落道具
  // 复活
  autoRevive: boolean;             // 自动复活
  reviveCountdown: number;         // 复活倒计时(ms)
}

export const DIFFICULTIES: Record<DifficultyLevel, DifficultyConfig> = {
  // ── 简单 ──────────────────────────────────────────────────
  easy: {
    level: 'easy',
    name: '简单',
    description: '适合新手玩家，敌人弱小，自动选择所有升级，死亡后自动复活',
    color: '#44ff44',
    enemyHpMultiplier: 0.5,
    enemyDamageMultiplier: 0.3,
    enemySpeedMultiplier: 0.7,
    spawnIntervalMultiplier: 1.8,
    dropRateMultiplier: 2.0,
    expMultiplier: 2.5,
    playerHpBonus: 100,
    playerManaRegenBonus: 10,
    autoSelectUpgrades: true,
    autoSelectBullets: true,
    autoSelectGear: true,
    dropItemsOnDeath: false,
    autoRevive: true,
    reviveCountdown: 5000,
  },

  // ── 一般 ──────────────────────────────────────────────────
  normal: {
    level: 'normal',
    name: '一般',
    description: '平衡的游戏体验，敌人略弱，自动选择所有升级，死亡后自动复活',
    color: '#44aaff',
    enemyHpMultiplier: 0.7,
    enemyDamageMultiplier: 0.5,
    enemySpeedMultiplier: 0.85,
    spawnIntervalMultiplier: 1.3,
    dropRateMultiplier: 1.5,
    expMultiplier: 1.5,
    playerHpBonus: 50,
    playerManaRegenBonus: 5,
    autoSelectUpgrades: true,
    autoSelectBullets: true,
    autoSelectGear: true,
    dropItemsOnDeath: false,
    autoRevive: true,
    reviveCountdown: 8000,
  },

  // ── 困难 ──────────────────────────────────────────────────
  hard: {
    level: 'hard',
    name: '困难',
    description: '敌人较强，需手动选择升级能力，死亡后自动复活但倒计时更长',
    color: '#ffaa44',
    enemyHpMultiplier: 0.85,
    enemyDamageMultiplier: 0.75,
    enemySpeedMultiplier: 0.95,
    spawnIntervalMultiplier: 1.1,
    dropRateMultiplier: 1.2,
    expMultiplier: 1.2,
    playerHpBonus: 0,
    playerManaRegenBonus: 0,
    autoSelectUpgrades: false,
    autoSelectBullets: false,
    autoSelectGear: false,
    dropItemsOnDeath: false,
    autoRevive: true,
    reviveCountdown: 10000,
  },

  // ── 专家 ──────────────────────────────────────────────────
  expert: {
    level: 'expert',
    name: '专家',
    description: '极限挑战，敌人全属性满值，需手动选择所有升级，死亡掉落道具，不自动复活',
    color: '#ff4444',
    enemyHpMultiplier: 1.0,
    enemyDamageMultiplier: 1.0,
    enemySpeedMultiplier: 1.0,
    spawnIntervalMultiplier: 1.0,
    dropRateMultiplier: 1.0,
    expMultiplier: 1.0,
    playerHpBonus: 0,
    playerManaRegenBonus: 0,
    autoSelectUpgrades: false,
    autoSelectBullets: false,
    autoSelectGear: false,
    dropItemsOnDeath: true,
    autoRevive: false,
    reviveCountdown: 0,
  },
};

/** 难度等级列表（按从易到难排序） */
export const DIFFICULTY_ORDER: DifficultyLevel[] = ['easy', 'normal', 'hard', 'expert'];

/** 根据难度等级获取配置 */
export function getDifficultyConfig(level: DifficultyLevel): DifficultyConfig {
  return DIFFICULTIES[level];
}

/** 获取所有难度配置（按从易到难排序） */
export function getAllDifficulties(): DifficultyConfig[] {
  return DIFFICULTY_ORDER.map((level) => DIFFICULTIES[level]);
}
