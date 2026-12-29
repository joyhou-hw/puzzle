import type {
  GearSlot,
  GearRarity,
  GearAffix,
  AffixStat,
  GearItem,
  PlayerStats,
  ElementType,
} from '../types';

// ============================================================
// 装备系统 - 稀有度配置 / 槽位名称 / 词缀池 / 生成与加成计算
// ============================================================

/** 稀有度配置 */
export const GEAR_RARITY_CONFIG: Record<
  GearRarity,
  { name: string; color: number; affixCount: number; dropWeight: number }
> = {
  normal: { name: '普通', color: 0xcccccc, affixCount: 1, dropWeight: 50 },
  magic: { name: '魔法', color: 0x4488ff, affixCount: 2, dropWeight: 30 },
  rare: { name: '稀有', color: 0xaa44ff, affixCount: 3, dropWeight: 15 },
  epic: { name: '史诗', color: 0xff8800, affixCount: 4, dropWeight: 4 },
  legendary: { name: '传说', color: 0xff2244, affixCount: 5, dropWeight: 1 },
};

/** 槽位名称 */
export const SLOT_NAMES: Record<GearSlot, string> = {
  weapon: '武器',
  robe: '法袍',
  accessory1: '饰品1',
  accessory2: '饰品2',
  sigil: '纹章',
  boots: '鞋靴',
};

/** 全部槽位（用于随机选取） */
const ALL_SLOTS: GearSlot[] = [
  'weapon',
  'robe',
  'accessory1',
  'accessory2',
  'sigil',
  'boots',
];

/** 全部元素类型（用于随机选取） */
const ALL_ELEMENTS: ElementType[] = [
  'fire',
  'water',
  'wind',
  'lightning',
  'ice',
  'light',
  'dark',
  'earth',
  'metal',
  'life',
  'chaos',
  'wither',
  'soul',
  'blood',
];

// ------------------------------------------------------------
// 词缀模板池
// ------------------------------------------------------------

interface AffixTemplate {
  id: string;
  name: string;
  stat: Omit<AffixStat, 'value'>;
  tier: string;
  min: number;
  max: number;
}

/** 前缀池（数值加成） */
export const PREFIX_AFFIX_POOL: AffixTemplate[] = [
  {
    id: 'damage_pct',
    name: '伤害',
    stat: { type: 'prefix', stat: 'damage_pct' },
    tier: 'T1',
    min: 0.1,
    max: 0.45,
  },
  {
    id: 'cooldown_pct',
    name: '冷却缩减',
    stat: { type: 'prefix', stat: 'cooldown_pct' },
    tier: 'T1',
    min: 0.05,
    max: 0.25,
  },
  {
    id: 'hp_flat',
    name: '生命',
    stat: { type: 'prefix', stat: 'hp_flat' },
    tier: 'T1',
    min: 20,
    max: 80,
  },
  {
    id: 'mp_flat',
    name: '魔力',
    stat: { type: 'prefix', stat: 'mp_flat' },
    tier: 'T1',
    min: 10,
    max: 50,
  },
  {
    id: 'speed_pct',
    name: '移速',
    stat: { type: 'prefix', stat: 'speed_pct' },
    tier: 'T2',
    min: 0.05,
    max: 0.25,
  },
  {
    id: 'element_damage',
    name: '元素伤害',
    stat: { type: 'prefix', element: 'fire', stat: 'element_damage' },
    tier: 'T2',
    min: 0.1,
    max: 0.6,
  },
];

/** 后缀池（特殊效果） */
export const SUFFIX_AFFIX_POOL: AffixTemplate[] = [
  {
    id: 'lifesteal_pct',
    name: '吸血',
    stat: { type: 'suffix', stat: 'lifesteal_pct' },
    tier: 'T1',
    min: 0.03,
    max: 0.12,
  },
  {
    id: 'pierce_flat',
    name: '穿透',
    stat: { type: 'suffix', stat: 'pierce_flat' },
    tier: 'T1',
    min: 1,
    max: 5,
  },
  {
    id: 'chain_flat',
    name: '连锁',
    stat: { type: 'suffix', stat: 'chain_flat' },
    tier: 'T2',
    min: 1,
    max: 3,
  },
  {
    id: 'crit_pct',
    name: '暴击',
    stat: { type: 'suffix', stat: 'crit_pct' },
    tier: 'T2',
    min: 0.05,
    max: 0.3,
  },
  {
    id: 'crit_damage',
    name: '暴伤',
    stat: { type: 'suffix', stat: 'crit_damage' },
    tier: 'T3',
    min: 0.1,
    max: 0.5,
  },
  {
    id: 'reaction_damage',
    name: '反应伤害',
    stat: { type: 'suffix', stat: 'reaction_damage' },
    tier: 'T2',
    min: 0.1,
    max: 0.4,
  },
  {
    id: 'mp_regen_pct',
    name: '魔力回复',
    stat: { type: 'suffix', stat: 'mp_regen_pct' },
    tier: 'T1',
    min: 0.1,
    max: 0.4,
  },
  {
    id: 'extra_projectile',
    name: '额外弹幕',
    stat: { type: 'suffix', stat: 'extra_projectile' },
    tier: 'T3',
    min: 1,
    max: 2,
  },
  {
    id: 'homing_pct',
    name: '追踪',
    stat: { type: 'suffix', stat: 'homing_pct' },
    tier: 'T3',
    min: 0.1,
    max: 0.5,
  },
];

/** 分解返回的元素粉尘数量 */
const DISMANTLE_DUST: Record<GearRarity, number> = {
  normal: 1,
  magic: 3,
  rare: 8,
  epic: 20,
  legendary: 0, // 传说不可分解
};

// ------------------------------------------------------------
// 工具函数
// ------------------------------------------------------------

/** 在 [min, max) 范围内随机取浮点数 */
function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** 从数组中随机取一个元素 */
function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** 从池中不重复地抽取 n 个模板 */
function pickDistinct(templates: AffixTemplate[], n: number): AffixTemplate[] {
  const pool = [...templates];
  const result: AffixTemplate[] = [];
  const count = Math.min(n, pool.length);
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    result.push(pool.splice(idx, 1)[0]);
  }
  return result;
}

/** 由模板实例化一个词缀（随机化数值与元素） */
function instantiateAffix(
  template: AffixTemplate,
  element?: ElementType,
): GearAffix {
  const value = randomRange(template.min, template.max);
  // 对 element_damage 词缀优先使用传入的 element
  let resolvedElement: ElementType | undefined;
  if (template.stat.element) {
    resolvedElement = element ?? template.stat.element;
  }
  const stat: AffixStat = {
    ...template.stat,
    element: resolvedElement,
    value,
  } as AffixStat;

  return {
    id: template.id,
    name: template.name,
    stat,
    tier: template.tier,
  };
}

/** 生成唯一ID */
let gearIdCounter = 0;
function generateGearId(): string {
  gearIdCounter += 1;
  return `gear_${Date.now()}_${gearIdCounter}`;
}

// ============================================================
// 装备系统
// ============================================================

/**
 * 装备系统 — 管理装备槽位、背包、生成、分解与加成计算
 */
export class GearSystem {
  /** 已装备的6个槽位 */
  private equipped: Record<GearSlot, GearItem | null> = {
    weapon: null,
    robe: null,
    accessory1: null,
    accessory2: null,
    sigil: null,
    boots: null,
  };

  /** 背包 */
  private inventory: GearItem[] = [];

  // ----------------------------------------------------------
  // 静态方法
  // ----------------------------------------------------------

  /**
   * 按稀有度权重随机生成一个稀有度
   */
  static generateRandomRarity(): GearRarity {
    const rarities = Object.keys(GEAR_RARITY_CONFIG) as GearRarity[];
    const totalWeight = rarities.reduce(
      (sum, r) => sum + GEAR_RARITY_CONFIG[r].dropWeight,
      0,
    );
    let roll = Math.random() * totalWeight;
    for (const r of rarities) {
      roll -= GEAR_RARITY_CONFIG[r].dropWeight;
      if (roll <= 0) return r;
    }
    return 'normal';
  }

  /**
   * 生成一件装备
   * @param rarity   稀有度
   * @param slot     槽位（不传则随机）
   * @param element  元素（不传则随机，用于元素伤害词缀）
   */
  static generateGear(
    rarity: GearRarity,
    slot?: GearSlot,
    element?: ElementType,
  ): GearItem {
    const resolvedSlot = slot ?? randomPick(ALL_SLOTS);
    const resolvedElement = element ?? randomPick(ALL_ELEMENTS);
    const config = GEAR_RARITY_CONFIG[rarity];
    const affixCount = config.affixCount;

    // 前缀与后缀分配：至少1个前缀，其余按概率分配
    const affixes: GearAffix[] = [];
    const prefixCount = Math.max(1, Math.ceil(affixCount / 2));
    const suffixCount = affixCount - prefixCount;

    const chosenPrefixes = pickDistinct(PREFIX_AFFIX_POOL, prefixCount);
    for (const tpl of chosenPrefixes) {
      affixes.push(instantiateAffix(tpl, resolvedElement));
    }

    if (suffixCount > 0) {
      const chosenSuffixes = pickDistinct(SUFFIX_AFFIX_POOL, suffixCount);
      for (const tpl of chosenSuffixes) {
        affixes.push(instantiateAffix(tpl, resolvedElement));
      }
    }

    const name = GearSystem.gearName(rarity, resolvedSlot, resolvedElement);

    return {
      id: generateGearId(),
      slot: resolvedSlot,
      rarity,
      name,
      affixes,
      element: resolvedElement,
    };
  }

  /**
   * 生成装备名称
   */
  static gearName(
    rarity: GearRarity,
    slot: GearSlot,
    element?: ElementType,
  ): string {
    const rarityName = GEAR_RARITY_CONFIG[rarity].name;
    const slotName = SLOT_NAMES[slot];
    if (element) {
      const elementLabel = ELEMENT_LABELS[element] ?? element;
      return `${rarityName}·${elementLabel}${slotName}`;
    }
    return `${rarityName}·${slotName}`;
  }

  /**
   * 计算所有已装备装备的加成汇总
   */
  static calculateBonus(
    equipped: Record<GearSlot, GearItem | null>,
  ): PlayerStats['gearBonus'] {
    const bonus: NonNullable<PlayerStats['gearBonus']> = {
      damageBonus: 0,
      hpBonus: 0,
      manaBonus: 0,
      speedBonus: 0,
      elementDamage: {},
    };

    const slots = Object.keys(equipped) as GearSlot[];
    for (const slot of slots) {
      const item = equipped[slot];
      if (!item) continue;
      for (const affix of item.affixes) {
        const statName = affix.stat.stat;
        const value = affix.stat.value;
        switch (statName) {
          case 'damage_pct':
            bonus.damageBonus = (bonus.damageBonus ?? 0) + value;
            break;
          case 'hp_flat':
            bonus.hpBonus = (bonus.hpBonus ?? 0) + value;
            break;
          case 'mp_flat':
            bonus.manaBonus = (bonus.manaBonus ?? 0) + value;
            break;
          case 'speed_pct':
            bonus.speedBonus = (bonus.speedBonus ?? 0) + value;
            break;
          case 'element_damage':
            if (affix.stat.element) {
              const el = affix.stat.element;
              bonus.elementDamage = bonus.elementDamage ?? {};
              bonus.elementDamage[el] = (bonus.elementDamage[el] ?? 0) + value;
            }
            break;
          default:
            break;
        }
      }
    }

    return bonus;
  }

  /**
   * 从词缀列表中获取指定属性的总值
   */
  static getAffixValue(stat: string, affixes: GearAffix[]): number {
    let total = 0;
    for (const affix of affixes) {
      if (affix.stat.stat === stat) {
        total += affix.stat.value;
      }
    }
    return total;
  }

  // ----------------------------------------------------------
  // 实例方法
  // ----------------------------------------------------------

  /**
   * 装备一件物品，返回被替换的旧装备（可能为null）
   */
  equip(item: GearItem): GearItem | null {
    const old = this.equipped[item.slot];
    this.equipped[item.slot] = item;
    // 从背包中移除
    this.removeFromInventory(item);
    // 如果有旧装备则放回背包
    if (old) {
      this.addToInventory(old);
    }
    return old;
  }

  /**
   * 卸下指定槽位的装备，返回被卸下的装备（可能为null）
   */
  unequip(slot: GearSlot): GearItem | null {
    const item = this.equipped[slot];
    if (!item) return null;
    this.equipped[slot] = null;
    this.addToInventory(item);
    return item;
  }

  /** 获取全部已装备槽位 */
  getEquipped(): Record<GearSlot, GearItem | null> {
    return { ...this.equipped };
  }

  /** 获取背包 */
  getInventory(): GearItem[] {
    return [...this.inventory];
  }

  /** 添加物品到背包 */
  addToInventory(item: GearItem): void {
    this.inventory.push(item);
  }

  /** 从背包移除物品 */
  removeFromInventory(item: GearItem): void {
    const idx = this.inventory.findIndex((g) => g.id === item.id);
    if (idx >= 0) {
      this.inventory.splice(idx, 1);
    }
  }

  /**
   * 分解装备，返回元素粉尘数量
   * 传说装备不可分解，返回0
   */
  dismantle(item: GearItem): number {
    if (item.rarity === 'legendary') return 0;
    const dust = DISMANTLE_DUST[item.rarity];
    // 从背包或装备槽中移除
    this.removeFromInventory(item);
    const equippedItem = this.equipped[item.slot];
    if (equippedItem && equippedItem.id === item.id) {
      this.equipped[item.slot] = null;
    }
    return dust;
  }
}

// ------------------------------------------------------------
// 元素名称标签（用于装备命名）
// ------------------------------------------------------------

const ELEMENT_LABELS: Record<ElementType, string> = {
  fire: '火焰',
  water: '流水',
  wind: '疾风',
  lightning: '雷霆',
  ice: '寒冰',
  light: '圣光',
  dark: '暗影',
  earth: '大地',
  metal: '金属',
  life: '生命',
  chaos: '混沌',
  wither: '凋零',
  soul: '灵魂',
  blood: '鲜血',
};
