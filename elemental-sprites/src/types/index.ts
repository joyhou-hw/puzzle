// 元素类型
export type ElementType = 'fire' | 'water' | 'wind' | 'lightning';

// 敌人行为类型
export type EnemyBehavior = 'chase' | 'fast_chase' | 'split' | 'ranged';

// 掉落类型
export type DropType =
  | 'mana_crystal'
  | 'element_rune'
  | 'life_essence'
  | 'magnet'
  | 'time_slow';

// 控制模式
export type ControlMode = 'auto' | 'tilt' | 'touch';

// 法术配置
export interface SpellConfig {
  id: string;
  element: ElementType;
  name: string;
  damage: number;
  cooldown: number; // ms
  manaCost: number;
  speed: number; // 弹道速度 px/s
  radius: number; // 爆炸/效果半径
  projectileCount: number;
  pierce: number; // 穿透次数
  chainCount: number; // 连锁次数
  special?: {
    burn?: { dps: number; duration: number };
    slow?: { factor: number; duration: number };
    knockback?: number;
    chainRange?: number;
  };
  color: number;
  texture: string;
  projectileRadius: number;
}

// 敌人配置
export interface EnemyConfig {
  id: string;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  exp: number;
  radius: number; // 碰撞半径
  color: number;
  behavior: EnemyBehavior;
  splitInto?: string;
  splitCount?: number;
  projectileType?: string;
  attackRange?: number;
  attackCooldown?: number;
}

// 波次配置
export interface WaveConfig {
  wave: number;
  duration: number; // ms
  spawnInterval: number; // ms
  enemyPool: string[];
  countMultiplier: number;
  eliteChance: number;
}

// 掉落配置
export interface DropConfig {
  id: string;
  type: DropType;
  name: string;
  dropChance: number;
  effect: {
    heal?: number;
    exp?: number;
    affinityBoost?: { element: ElementType; amount: number };
    magnetDuration?: number;
    timeSlowFactor?: number;
    timeSlowDuration?: number;
  };
  color: number;
  radius: number;
}

// 祝福配置
export interface BlessingConfig {
  id: string;
  name: string;
  description: string;
  icon: string;
  effect: {
    elementAffinity?: { element: ElementType; amount: number };
    pierceBonus?: number;
    chainBonus?: number;
    cooldownReduction?: number;
    manaRegenBonus?: number;
    moveSpeedBonus?: number;
    pickupRangeBonus?: number;
    reactionDamageBonus?: number;
  };
  stackable: boolean;
  maxStacks?: number;
}

// 元素反应配置
export interface ReactionEntry {
  name: string;
  damageMultiplier: number;
  effect:
    | 'spread_burn'
    | 'chain_stun'
    | 'clear_cold'
    | 'overload'
    | 'freeze'
    | 'shatter';
  radius?: number;
  chainCount?: number;
  duration?: number;
}

// 存档数据
export interface SaveData {
  version: number;
  settings: {
    bgmVolume: number;
    sfxVolume: number;
    controlMode: ControlMode;
    tiltSensitivity: number;
    tiltDeadzone: number;
    tiltYInvert: boolean;
    screenShake: boolean;
  };
  highScore: {
    maxWave: number;
    maxKills: number;
    totalGames: number;
  };
}

// 玩家状态
export interface PlayerStats {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  manaRegen: number; // per second
  moveSpeed: number;
  currentElement: ElementType;
  elementAffinity: Record<ElementType, number>;
  pickupRange: number;
  exp: number;
  level: number;
  expToNext: number;
  cooldownReduction: number; // 0-1
  pierceBonus: number;
  chainBonus: number;
  reactionDamageBonus: number;
}

// 敌人附着元素状态
export interface ElementStatus {
  element: ElementType;
  duration: number; // ms remaining
  dps?: number; // for burn
  slowFactor?: number; // for slow
}

// 移动向量
export interface MoveVector {
  x: number;
  y: number;
}
