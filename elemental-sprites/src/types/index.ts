// ============================================================
// 元素精灵 - 类型定义 (14元素体系)
// ============================================================

// ------------------------------------------------------------
// 1. 基础枚举类型
// ------------------------------------------------------------

/**
 * 元素类型 - 14种元素
 * 基础元素: fire / water / wind / lightning
 * 进阶元素: ice / light / dark / earth / metal
 * 稀有元素: life / chaos / wither / soul / blood
 */
export type ElementType =
  | 'fire'
  | 'water'
  | 'wind'
  | 'lightning'
  | 'ice'
  | 'light'
  | 'dark'
  | 'earth'
  | 'metal'
  | 'life'
  | 'chaos'
  | 'wither'
  | 'soul'
  | 'blood';

/**
 * 元素分类
 * basic   - 基础元素 (初始可选)
 * advanced - 进阶元素 (需解锁)
 * rare    - 稀有元素 (需特殊条件解锁)
 */
export type ElementCategory = 'basic' | 'advanced' | 'rare';

/**
 * 敌人行为类型
 */
export type EnemyBehavior =
  | 'chase'
  | 'fast_chase'
  | 'split'
  | 'ranged'
  | 'teleport'
  | 'summoner'
  | 'shielder';

/**
 * 掉落类型
 */
export type DropType =
  | 'mana_crystal'
  | 'element_rune'
  | 'life_essence'
  | 'magnet'
  | 'time_slow'
  | 'gear'
  | 'ability_core'
  | 'element_dust'
  | 'powerup';

/**
 * 控制模式
 */
export type ControlMode = 'auto' | 'tilt' | 'touch';

/**
 * 难度等级
 */
export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'expert';

/**
 * 技能树路径
 */
export type SkillTreePath = 'element' | 'combat' | 'survival';

/**
 * 装备槽位
 */
export type GearSlot =
  | 'weapon'
  | 'robe'
  | 'accessory1'
  | 'accessory2'
  | 'sigil'
  | 'boots';

/**
 * 装备稀有度
 */
export type GearRarity = 'normal' | 'magic' | 'rare' | 'epic' | 'legendary';

// ------------------------------------------------------------
// 2. 元素定义
// ------------------------------------------------------------

/**
 * 元素定义 - 描述单个元素的完整属性
 */
export interface ElementDef {
  id: ElementType;
  name: string;
  color: number;
  secondaryColor: number;
  icon: string;
  category: ElementCategory;
  rarity: number; // 1-5
  coreTrait: string; // 核心特性描述
  spellId: string; // 关联法术ID
  statusEffect?: string; // 附着状态效果ID
  unlockWave?: number; // 解锁波次
}

// ------------------------------------------------------------
// 3. 法术配置
// ------------------------------------------------------------

/**
 * 法术特殊效果配置
 */
export interface SpellSpecial {
  // 基础效果
  burn?: { dps: number; duration: number };
  slow?: { factor: number; duration: number };
  knockback?: number;
  chainRange?: number;
  // 扩展效果
  freeze?: { duration: number };
  poison?: { dps: number; duration: number };
  stun?: { duration: number };
  heal?: { amount: number; target?: 'self' | 'ally' };
  lifesteal?: { pct: number; factor?: number }; // 伤害比例转化为生命
  shield?: { amount: number; duration: number };
  pierce?: { bonus: number };
  homing?: { strength: number };
  splitOnHit?: { count: number; damageFactor: number };
  explodeOnDeath?: { radius: number; damage: number };
  areaDenial?: { radius: number; duration: number; dps: number };
  buffAura?: { radius: number; stat: string; amount: number; duration: number };
  debuffAura?: { radius: number; stat: string; amount: number; duration: number };
  purge?: { count: number }; // 驱散敌方增益
  convert?: { element: ElementType; chance: number }; // 转换附着元素
  // V2 新增效果
  curse?: { armorReduction: number; duration: number };
  multiShot?: { count: number };
  armorBreak?: { duration: number };
  regen?: { hps: number; duration: number };
  purify?: boolean;
  randomEffect?: boolean;
  maxHpPct?: { pct: number; duration: number };
  soulDrain?: { healOnKill: number };
  hpCost?: { amount: number };
  damageDouble?: { belowHpPct: number };
}

/**
 * 法术配置
 */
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
  special?: SpellSpecial;
  color: number;
  texture: string;
  projectileRadius: number;
}

// ------------------------------------------------------------
// 4. 敌人系统
// ------------------------------------------------------------

/**
 * 敌人能力 - union type
 */
export type EnemyAbility =
  | { type: 'shield'; hp: number; regenDelay: number }
  | { type: 'teleport'; cooldown: number }
  | { type: 'heal'; hps: number; radius?: number }
  | { type: 'buff_aura'; stat: string; value: number; radius: number }
  | { type: 'split_on_death'; count: number; into: string }
  | { type: 'enrage'; trigger: { hp_below: number }; buff: { speed: number; damage: number } }
  | { type: 'element_attack'; element: ElementType; cooldown: number }
  | { type: 'summon'; enemy: string; count: number; cooldown: number }
  | { type: 'dodge'; chance: number }
  | { type: 'reflect'; chance: number; damagePct: number }
  | { type: 'invisible'; duration: number; cooldown: number }
  | { type: 'frenzy'; onKill: { attackSpeed: number; duration: number } }
  | { type: 'leech'; pct: number }
  | { type: 'regen'; hps: number };

/**
 * 敌人配置 (基础)
 */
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

/**
 * 敌人定义 - 扩展 EnemyConfig
 */
export interface EnemyDef extends EnemyConfig {
  element?: ElementType;
  resistances?: Partial<Record<ElementType, number>>; // 抗性 0-1, 1=完全免疫
  weaknesses?: Partial<Record<ElementType, number>>; // 弱点倍率 >1
  abilities?: EnemyAbility[];
  inheritableAbilities?: string[];
  abilityDropChance?: number; // 0-1 掉落可继承能力的概率
  tier: number; // 1=普通, 2=精英, 3=Boss
  variant?: string; // 变体名称
}

// ------------------------------------------------------------
// 5. 可继承能力系统
// ------------------------------------------------------------

/**
 * 能力触发效果 - union type
 */
export type AbilityEffect =
  | { kind: 'damage'; amount: number; element?: ElementType; radius?: number }
  | { kind: 'heal'; amount: number; target: 'self' | 'ally' }
  | { kind: 'buff'; stat: string; amount: number; duration: number; target: 'self' | 'ally' }
  | { kind: 'debuff'; stat: string; amount: number; duration: number; target: 'enemy' }
  | { kind: 'shield'; amount: number; duration: number; target: 'self' | 'ally' }
  | { kind: 'summon'; enemyId: string; count: number }
  | { kind: 'teleport'; distance: number }
  | { kind: 'transform'; element: ElementType; duration: number }
  | { kind: 'purge'; count: number; target: 'self' | 'enemy' }
  | { kind: 'lifesteal'; factor: number }
  | { kind: 'aura'; radius: number; effect: AbilityEffect };

/**
 * 可继承能力定义
 */
export interface InheritableAbility {
  id: string;
  name: string;
  source: ElementType | 'universal'; // 来源元素或通用
  description: string;
  type: 'active' | 'passive' | 'toggle';
  cooldown?: number; // ms
  manaCost?: number;
  stat?: { stat: string; amount: number };
  trigger?: AbilityEffect;
}

// ------------------------------------------------------------
// 6. 装备系统
// ------------------------------------------------------------

/**
 * 词缀属性 - 前缀和后缀的 union type
 */
export type AffixStat =
  // 前缀属性
  | { type: 'prefix'; value: number; element?: ElementType; stat: string }
  // 后缀属性
  | { type: 'suffix'; value: number; element?: ElementType; stat: string };

/**
 * 装备词缀
 */
export interface GearAffix {
  id: string;
  name: string;
  stat: AffixStat;
  tier: string; // e.g. 'T1', 'T2', 'T3'
}

/**
 * 装备物品
 */
export interface GearItem {
  id: string;
  slot: GearSlot;
  rarity: GearRarity;
  name: string;
  affixes: GearAffix[];
  element?: ElementType;
  specialEffect?: string; // 特殊效果描述ID
}

// ------------------------------------------------------------
// 7. 技能树系统
// ------------------------------------------------------------

/**
 * 技能节点
 */
export interface SkillNode {
  id: string;
  path: SkillTreePath;
  tier: number;
  name: string;
  description: string;
  cost: number;
  prerequisites: string[]; // 前置技能ID
  effect: Partial<PlayerStats>;
}

/**
 * 技能树 - 以节点ID为键
 */
export type SkillTree = Record<string, SkillNode>;

// ------------------------------------------------------------
// 8. 波次配置
// ------------------------------------------------------------

/**
 * 波次配置
 */
export interface WaveConfig {
  wave: number;
  duration: number; // ms
  spawnInterval: number; // ms
  enemyPool: string[];
  countMultiplier: number;
  eliteChance: number;
}

// ------------------------------------------------------------
// 9. 掉落配置
// ------------------------------------------------------------

/**
 * 掉落配置
 */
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
    manaRestore?: number;
    gearRarity?: GearRarity; // 装备掉落时的稀有度
    gearSlots?: GearSlot[]; // 可掉落的装备槽位
    abilityId?: string; // ability_core 掉落时关联的能力ID
    dustAmount?: number; // element_dust 数量
    dustElement?: ElementType; // element_dust 元素类型
    powerupType?: string; // powerup 道具类型
  };
  color: number;
  radius: number;
}

// ------------------------------------------------------------
// 10. 祝福配置
// ------------------------------------------------------------

/**
 * 祝福配置
 */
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

// ------------------------------------------------------------
// 11. 元素反应系统
// ------------------------------------------------------------

/**
 * 元素反应效果类型
 */
export type ReactionEffectType =
  // 基础反应
  | 'spread_burn'
  | 'chain_stun'
  | 'clear_cold'
  | 'overload'
  | 'freeze'
  | 'shatter'
  | 'vaporize'
  | 'superconduct'
  | 'melt'
  | 'electro_swirl'
  | 'crystallize'
  | 'corrode'
  | 'purify'
  | 'deflagration'
  | 'decay'
  | 'bloodbond'
  | 'soulburn'
  | 'chaos_rift'
  | 'petrify'
  // 14元素体系扩展反应
  | 'melt_freeze'
  | 'lava_burn'
  | 'armor_break'
  | 'holy_burn'
  | 'hellfire'
  | 'deep_freeze'
  | 'poison'
  | 'super_conduct'
  | 'earthquake'
  | 'magnetic_storm'
  | 'blizzard'
  | 'ice_wall'
  | 'annihilation'
  | 'corruption'
  | 'soul_harvest'
  | 'blood_sacrifice'
  | 'revival'
  | 'root'
  | 'chaos_resonance'
  | 'twilight'
  | 'life_cycle'
  | 'ascension'
  | 'soul_return'
  | 'iron_blood'
  | 'sharp_blood';

/**
 * 元素反应配置
 */
export interface ReactionEntry {
  name: string;
  damageMultiplier: number;
  effect: ReactionEffectType;
  radius?: number;
  chainCount?: number;
  duration?: number;
}

// ------------------------------------------------------------
// 12. 玩家状态
// ------------------------------------------------------------

/**
 * 玩家状态
 */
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
  // 技能树相关
  skillPoints?: number;
  skillTreeAllocated?: Record<string, number>; // nodeId -> 点数
  // 装备相关
  equippedGear?: Record<GearSlot, GearItem | null>;
  gearBonus?: {
    damageBonus?: number;
    hpBonus?: number;
    manaBonus?: number;
    speedBonus?: number;
    elementDamage?: Partial<Record<ElementType, number>>;
  };
  // 能力相关
  abilities?: InheritableAbility[];
  activeAbilities?: string[]; // 已激活的能力ID列表
  // 元素解锁
  unlockedElements?: ElementType[];
}

// ------------------------------------------------------------
// 13. 元素状态
// ------------------------------------------------------------

/**
 * 敌人附着元素状态
 */
export interface ElementStatus {
  element: ElementType;
  duration: number; // ms remaining
  dps?: number; // for burn/poison
  slowFactor?: number; // for slow/freeze
}

// ------------------------------------------------------------
// 14. 多角色存档系统
// ------------------------------------------------------------

/**
 * 角色槽位
 */
export interface CharacterSlot {
  name: string;
  element: ElementType;
  level: number;
  skillTreeAllocated: Record<string, number>;
  gear: Record<GearSlot, GearItem | null>;
  abilities: string[]; // 能力ID列表
  hp: number;
  mp: number;
}

/**
 * 多角色存档
 */
export interface MultiCharacterSave {
  characters: CharacterSlot[];
  activeSlot: number;
  sharedLevel: number;
  sharedExp: number;
  sharedSkillPoints: number;
}

/**
 * 存档数据 (扩展多角色支持)
 */
export interface SaveData {
  version: number;
  settings: {
    bgmVolume: number;
    sfxVolume: number;
    bgmEnabled: boolean;
    sfxEnabled: boolean;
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
  // 多角色存档
  characters?: MultiCharacterSave;
  // 已解锁元素
  unlockedElements?: ElementType[];
  // 已获得装备 (背包)
  inventory?: GearItem[];
  // 已获得可继承能力
  acquiredAbilities?: string[];
  // 已激活(装备)的能力
  activeAbilities?: string[];
  // 技能树分配记录
  skillTreeAllocated?: Record<string, number>;
  // 已解锁的元素定义
  discoveredElements?: ElementType[];
  // 当前难度和地图（用于继续存档）
  currentDifficulty?: DifficultyLevel;
  currentMapId?: string;
}

// ------------------------------------------------------------
// 15. 移动向量
// ------------------------------------------------------------

/**
 * 移动向量
 */
export interface MoveVector {
  x: number;
  y: number;
}
