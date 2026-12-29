import type { InheritableAbility, AbilityEffect, PlayerStats } from '../types';

// ============================================================
// 可继承能力数据库 - 16种能力
// ============================================================

export const ABILITY_DATABASE: Record<string, InheritableAbility> = {
  // ---- 暗影系 ----
  shadow_stealth: {
    id: 'shadow_stealth',
    name: '暗影潜行',
    source: 'dark',
    description: '隐身3秒',
    type: 'active',
    cooldown: 15000,
    manaCost: 15,
    trigger: { kind: 'buff', stat: 'invisible', amount: 1, duration: 3000, target: 'self' },
  },
  shadow_barrage: {
    id: 'shadow_barrage',
    name: '暗影弹幕',
    source: 'dark',
    description: '对周围敌人造成20点暗影伤害',
    type: 'active',
    cooldown: 8000,
    manaCost: 15,
    trigger: { kind: 'damage', amount: 20, element: 'dark', radius: 200 },
  },

  // ---- 风系 ----
  wind_dodge: {
    id: 'wind_dodge',
    name: '风之闪避',
    source: 'wind',
    description: '增加25%闪避率',
    type: 'passive',
    stat: { stat: 'dodge', amount: 0.25 },
  },
  blink: {
    id: 'blink',
    name: '闪烁',
    source: 'wind',
    description: '瞬间传送150像素',
    type: 'active',
    cooldown: 5000,
    manaCost: 5,
    trigger: { kind: 'teleport', distance: 150 },
  },

  // ---- 生命系 ----
  regeneration: {
    id: 'regeneration',
    name: '再生',
    source: 'life',
    description: '每秒恢复2点生命',
    type: 'passive',
    stat: { stat: 'hpRegen', amount: 2 },
  },
  life_regen: {
    id: 'life_regen',
    name: '生命再生',
    source: 'life',
    description: '每秒恢复8点生命',
    type: 'passive',
    stat: { stat: 'hpRegen', amount: 8 },
  },
  holy_heal: {
    id: 'holy_heal',
    name: '圣光治愈',
    source: 'light',
    description: '立即恢复50点生命',
    type: 'active',
    cooldown: 25000,
    manaCost: 20,
    trigger: { kind: 'heal', amount: 50, target: 'self' },
  },

  // ---- 冰系 ----
  frost_shield: {
    id: 'frost_shield',
    name: '霜甲',
    source: 'ice',
    description: '获得100点护盾，持续5秒',
    type: 'active',
    cooldown: 20000,
    manaCost: 10,
    trigger: { kind: 'shield', amount: 100, duration: 5000, target: 'self' },
  },

  // ---- 血液系 ----
  lifesteal_aura: {
    id: 'lifesteal_aura',
    name: '吸血光环',
    source: 'blood',
    description: '攻击造成10%吸血',
    type: 'passive',
    stat: { stat: 'lifesteal', amount: 0.1 },
  },
  blood_sacrifice: {
    id: 'blood_sacrifice',
    name: '鲜血献祭',
    source: 'blood',
    description: '对周围敌人造成80点鲜血伤害',
    type: 'active',
    cooldown: 10000,
    manaCost: 0,
    trigger: { kind: 'damage', amount: 80, element: 'blood', radius: 150 },
  },
  frenzy: {
    id: 'frenzy',
    name: '狂暴',
    source: 'blood',
    description: 'HP低于30%时伤害x2',
    type: 'passive',
    stat: { stat: 'enrage', amount: 2 },
  },

  // ---- 灵魂系 ----
  soul_harvest: {
    id: 'soul_harvest',
    name: '灵魂收割',
    source: 'soul',
    description: '击杀敌人时恢复20点生命',
    type: 'passive',
    stat: { stat: 'healOnKill', amount: 20 },
  },

  // ---- 混沌系 ----
  chaos_power: {
    id: 'chaos_power',
    name: '混沌之力',
    source: 'chaos',
    description: '10%概率触发随机元素反应',
    type: 'passive',
    stat: { stat: 'randomReaction', amount: 0.1 },
  },

  // ---- 金属系 ----
  iron_wall: {
    id: 'iron_wall',
    name: '铁壁',
    source: 'metal',
    description: '减少25%受到的伤害',
    type: 'passive',
    stat: { stat: 'damageReduction', amount: 0.25 },
  },

  // ---- 土系 ----
  thorn_armor: {
    id: 'thorn_armor',
    name: '荆棘甲',
    source: 'earth',
    description: '反弹20%受到的伤害',
    type: 'passive',
    stat: { stat: 'reflect', amount: 0.2 },
  },

  // ---- 雷系 ----
  ricochet: {
    id: 'ricochet',
    name: '弹射',
    source: 'lightning',
    description: '攻击弹射2次',
    type: 'passive',
    stat: { stat: 'bounce', amount: 2 },
  },
};

// ============================================================
// 能力系统 - 管理能力的获取、装备、激活与使用
// ============================================================

export class AbilitySystem {
  /** 已获得的能力ID列表 */
  private acquiredAbilities: string[] = [];
  /** 已激活(装备)的能力ID列表 */
  private activeAbilities: string[] = [];
  /** 初始能力槽位数 */
  private maxSlots: number = 2;
  /** 能力ID -> 剩余冷却ms */
  private cooldowns: Map<string, number> = new Map();

  // ----------------------------------------------------------
  // 已获得能力管理
  // ----------------------------------------------------------

  /** 设置已获得的能力ID列表 */
  setAcquired(ids: string[]): void {
    this.acquiredAbilities = [...ids];
  }

  /** 获取已获得的能力ID列表 */
  getAcquired(): string[] {
    return [...this.acquiredAbilities];
  }

  /**
   * 获得能力
   * @returns 是否成功(不能重复获得)
   */
  acquireAbility(id: string): boolean {
    if (this.acquiredAbilities.includes(id)) {
      return false;
    }
    if (!ABILITY_DATABASE[id]) {
      return false;
    }
    this.acquiredAbilities.push(id);
    return true;
  }

  // ----------------------------------------------------------
  // 已激活(装备)能力管理
  // ----------------------------------------------------------

  /** 设置已激活的能力ID列表 */
  setActive(ids: string[]): void {
    this.activeAbilities = [...ids];
  }

  /** 获取已激活的能力ID列表 */
  getActive(): string[] {
    return [...this.activeAbilities];
  }

  /**
   * 激活能力(装备到槽位)
   * @returns 是否成功(检查槽位数)
   */
  activateAbility(id: string): boolean {
    if (!this.acquiredAbilities.includes(id)) {
      return false;
    }
    if (this.activeAbilities.includes(id)) {
      return false;
    }
    if (this.activeAbilities.length >= this.maxSlots) {
      return false;
    }
    this.activeAbilities.push(id);
    return true;
  }

  /** 取消激活能力 */
  deactivateAbility(id: string): void {
    this.activeAbilities = this.activeAbilities.filter((a) => a !== id);
    this.cooldowns.delete(id);
  }

  /** 检查能力是否存在+槽位足够 */
  canActivate(id: string): boolean {
    if (!this.acquiredAbilities.includes(id)) {
      return false;
    }
    if (this.activeAbilities.includes(id)) {
      return false;
    }
    return this.activeAbilities.length < this.maxSlots;
  }

  /** 检查能力是否已激活 */
  isActive(id: string): boolean {
    return this.activeAbilities.includes(id);
  }

  // ----------------------------------------------------------
  // 槽位管理
  // ----------------------------------------------------------

  /** 设置最大能力槽位数 */
  setMaxSlots(n: number): void {
    this.maxSlots = n;
  }

  /** 获取最大能力槽位数 */
  getMaxSlots(): number {
    return this.maxSlots;
  }

  // ----------------------------------------------------------
  // 冷却管理
  // ----------------------------------------------------------

  /** 每帧更新冷却 */
  updateCooldowns(delta: number): void {
    for (const [id, remaining] of this.cooldowns) {
      const newRemaining = remaining - delta;
      if (newRemaining <= 0) {
        this.cooldowns.delete(id);
      } else {
        this.cooldowns.set(id, newRemaining);
      }
    }
  }

  /** 检查能力是否在冷却中 */
  isOnCooldown(id: string): boolean {
    return this.cooldowns.has(id);
  }

  /** 获取剩余冷却时间(ms) */
  getCooldownRemaining(id: string): number {
    return this.cooldowns.get(id) ?? 0;
  }

  // ----------------------------------------------------------
  // 能力查询
  // ----------------------------------------------------------

  /** 从ABILITY_DATABASE获取能力定义 */
  getAbility(id: string): InheritableAbility | undefined {
    return ABILITY_DATABASE[id];
  }

  /** 获取所有已激活的能力对象 */
  getActiveAbilities(): InheritableAbility[] {
    return this.activeAbilities
      .map((id) => ABILITY_DATABASE[id])
      .filter((a): a is InheritableAbility => a !== undefined);
  }

  /** 获取所有已获得的能力对象列表 */
  getAbilityList(): InheritableAbility[] {
    return this.acquiredAbilities
      .map((id) => ABILITY_DATABASE[id])
      .filter((a): a is InheritableAbility => a !== undefined);
  }

  // ----------------------------------------------------------
  // 被动属性汇总
  // ----------------------------------------------------------

  /**
   * 获取所有被动能力的属性加成汇总
   * @returns {statName: totalAmount} 格式
   */
  getPassiveStats(): Record<string, number> {
    const result: Record<string, number> = {};
    for (const ability of this.getActiveAbilities()) {
      if (ability.type === 'passive' && ability.stat) {
        const statName = ability.stat.stat;
        result[statName] = (result[statName] ?? 0) + ability.stat.amount;
      }
    }
    return result;
  }

  // ----------------------------------------------------------
  // 主动能力使用
  // ----------------------------------------------------------

  /**
   * 使用主动能力
   * 检查: 能力存在 && 已激活 && 冷却完毕 && 蓝量足够
   * 扣除蓝量(通过修改stats.mana), 设置冷却, 返回trigger效果
   * @returns AbilityEffect | null
   */
  useActiveAbility(id: string, stats: PlayerStats): AbilityEffect | null {
    const ability = ABILITY_DATABASE[id];
    if (!ability) {
      return null;
    }

    if (!this.activeAbilities.includes(id)) {
      return null;
    }

    if (ability.type !== 'active' || !ability.trigger) {
      return null;
    }

    if (this.cooldowns.has(id)) {
      return null;
    }

    const manaCost = ability.manaCost ?? 0;
    if (stats.mana < manaCost) {
      return null;
    }

    // 扣除蓝量
    stats.mana -= manaCost;

    // 设置冷却
    if (ability.cooldown) {
      this.cooldowns.set(id, ability.cooldown);
    }

    return ability.trigger;
  }

  // ----------------------------------------------------------
  // 静态方法
  // ----------------------------------------------------------

  /** 获取完整能力数据库 */
  static getDatabase(): Record<string, InheritableAbility> {
    return ABILITY_DATABASE;
  }
}
