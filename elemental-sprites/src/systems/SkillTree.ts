import type { SkillTree, SkillNode, SkillTreePath, PlayerStats } from '../types';

// ============================================================
// 技能树数据 - 3条路线(element/combat/survival), 每条5层, 共15个节点
// ============================================================

export const SKILL_TREE_DATA: SkillTree = {
  // === 元素路线 (element) ===
  elem_1: {
    id: 'elem_1',
    path: 'element',
    tier: 1,
    name: '元素亲和',
    description: '提升元素反应伤害10%',
    cost: 1,
    prerequisites: [],
    effect: { reactionDamageBonus: 0.1 },
  },
  elem_2: {
    id: 'elem_2',
    path: 'element',
    tier: 2,
    name: '元素精通',
    description: '降低法术冷却时间5%',
    cost: 2,
    prerequisites: ['elem_1'],
    effect: { cooldownReduction: 0.05 },
  },
  elem_3: {
    id: 'elem_3',
    path: 'element',
    tier: 3,
    name: '反应强化',
    description: '大幅提升元素反应伤害30%',
    cost: 2,
    prerequisites: ['elem_2'],
    effect: { reactionDamageBonus: 0.3 },
  },
  elem_4: {
    id: 'elem_4',
    path: 'element',
    tier: 4,
    name: '元素融合',
    description: '法术获得额外2次穿透',
    cost: 3,
    prerequisites: ['elem_3'],
    effect: { pierceBonus: 2 },
  },
  elem_5: {
    id: 'elem_5',
    path: 'element',
    tier: 5,
    name: '元素共鸣',
    description: '反应伤害+50%, 连锁+1',
    cost: 3,
    prerequisites: ['elem_4'],
    effect: { reactionDamageBonus: 0.5, chainBonus: 1 },
  },

  // === 战斗路线 (combat) ===
  combat_1: {
    id: 'combat_1',
    path: 'combat',
    tier: 1,
    name: '施法加速',
    description: '降低法术冷却时间15%',
    cost: 1,
    prerequisites: [],
    effect: { cooldownReduction: 0.15 },
  },
  combat_2: {
    id: 'combat_2',
    path: 'combat',
    tier: 2,
    name: '连锁大师',
    description: '法术连锁次数+2',
    cost: 2,
    prerequisites: ['combat_1'],
    effect: { chainBonus: 2 },
  },
  combat_3: {
    id: 'combat_3',
    path: 'combat',
    tier: 3,
    name: '穿透突破',
    description: '法术穿透+2',
    cost: 2,
    prerequisites: ['combat_2'],
    effect: { pierceBonus: 2 },
  },
  combat_4: {
    id: 'combat_4',
    path: 'combat',
    tier: 4,
    name: '双重施法',
    description: '进一步降低冷却时间15%',
    cost: 3,
    prerequisites: ['combat_3'],
    effect: { cooldownReduction: 0.15 },
  },
  combat_5: {
    id: 'combat_5',
    path: 'combat',
    tier: 5,
    name: '全能法术',
    description: '穿透+3, 连锁+1',
    cost: 3,
    prerequisites: ['combat_4'],
    effect: { pierceBonus: 3, chainBonus: 1 },
  },

  // === 生存路线 (survival) ===
  surv_1: {
    id: 'surv_1',
    path: 'survival',
    tier: 1,
    name: '体质强化',
    description: '最大生命值+30',
    cost: 1,
    prerequisites: [],
    effect: { maxHp: 30, hp: 30 },
  },
  surv_2: {
    id: 'surv_2',
    path: 'survival',
    tier: 2,
    name: '魔力涌动',
    description: '魔力恢复+5, 最大魔力+20',
    cost: 2,
    prerequisites: ['surv_1'],
    effect: { manaRegen: 5, maxMana: 20, mana: 20 },
  },
  surv_3: {
    id: 'surv_3',
    path: 'survival',
    tier: 3,
    name: '吸血结界',
    description: '最大生命值+20',
    cost: 2,
    prerequisites: ['surv_2'],
    effect: { maxHp: 20, hp: 20 },
  },
  surv_4: {
    id: 'surv_4',
    path: 'survival',
    tier: 4,
    name: '神圣护盾',
    description: '最大生命值+40, 最大魔力+30',
    cost: 3,
    prerequisites: ['surv_3'],
    effect: { maxHp: 40, hp: 40, maxMana: 30, mana: 30 },
  },
  surv_5: {
    id: 'surv_5',
    path: 'survival',
    tier: 5,
    name: '不朽之魂',
    description: '最大生命值+80, 最大魔力+50',
    cost: 3,
    prerequisites: ['surv_4'],
    effect: { maxHp: 80, hp: 80, maxMana: 50, mana: 50 },
  },
};

// 需要叠加的数值字段列表
const NUMERIC_EFFECT_KEYS: (keyof PlayerStats)[] = [
  'hp',
  'maxHp',
  'mana',
  'maxMana',
  'manaRegen',
  'moveSpeed',
  'cooldownReduction',
  'pierceBonus',
  'chainBonus',
  'reactionDamageBonus',
];

/**
 * 技能树管理器 — 管理技能点分配、退回与效果叠加
 */
export class SkillTreeManager {
  /** 已分配节点ID -> 点数 */
  private allocated: Record<string, number> = {};

  /** 当前可用技能点 */
  private skillPoints: number = 0;

  /** 设置已分配记录 (用于从存档恢复) */
  setAllocated(allocated: Record<string, number>): void {
    this.allocated = { ...allocated };
  }

  /** 获取已分配记录 */
  getAllocated(): Record<string, number> {
    return { ...this.allocated };
  }

  /** 设置可用技能点 */
  setSkillPoints(points: number): void {
    this.skillPoints = points;
  }

  /** 获取可用技能点 */
  getSkillPoints(): number {
    return this.skillPoints;
  }

  /**
   * 检查节点是否可分配
   * 条件: 节点存在 && 技能点>=cost && 前置节点已分配 && 当前分配数<cost(不能重复分配同一节点超过cost次)
   */
  canAllocate(nodeId: string): boolean {
    const node = SKILL_TREE_DATA[nodeId];
    if (!node) {
      return false;
    }

    // 当前已分配次数
    const currentAllocated = this.allocated[nodeId] ?? 0;

    // 不能重复分配超过 cost 次
    if (currentAllocated >= node.cost) {
      return false;
    }

    // 技能点是否足够
    if (this.skillPoints < node.cost) {
      return false;
    }

    // 前置节点是否已分配
    for (const prereqId of node.prerequisites) {
      if (!this.isAllocated(prereqId)) {
        return false;
      }
    }

    return true;
  }

  /**
   * 分配技能点
   * 返回是否成功
   */
  allocate(nodeId: string): boolean {
    if (!this.canAllocate(nodeId)) {
      return false;
    }

    const node = SKILL_TREE_DATA[nodeId];
    this.allocated[nodeId] = (this.allocated[nodeId] ?? 0) + node.cost;
    this.skillPoints -= node.cost;

    return true;
  }

  /**
   * 退回技能点
   * 只允许退回顶层节点(即没有其他已分配节点依赖它的节点)
   * 返回是否成功
   */
  deallocate(nodeId: string): boolean {
    const node = SKILL_TREE_DATA[nodeId];
    if (!node) {
      return false;
    }

    const currentAllocated = this.allocated[nodeId] ?? 0;
    if (currentAllocated <= 0) {
      return false;
    }

    // 检查是否有其他已分配节点依赖此节点(如果有则不能退回)
    for (const otherId of Object.keys(this.allocated)) {
      if (otherId === nodeId) {
        continue;
      }
      if ((this.allocated[otherId] ?? 0) <= 0) {
        continue;
      }
      const otherNode = SKILL_TREE_DATA[otherId];
      if (otherNode && otherNode.prerequisites.includes(nodeId)) {
        // 有依赖此节点的已分配节点, 不允许退回
        return false;
      }
    }

    // 退回技能点
    this.skillPoints += node.cost;
    this.allocated[nodeId] = 0;

    return true;
  }

  /**
   * 将所有已分配节点的 effect 叠加到 stats 上
   * 克隆 stats 后叠加, 不修改原对象
   */
  getAppliedEffects(stats: PlayerStats): PlayerStats {
    // 深拷贝 stats (elementAffinity 是 Record, 需要单独拷贝)
    const result: PlayerStats = {
      ...stats,
      elementAffinity: { ...stats.elementAffinity },
      equippedGear: stats.equippedGear ? { ...stats.equippedGear } : undefined,
      gearBonus: stats.gearBonus ? { ...stats.gearBonus } : undefined,
      skillTreeAllocated: stats.skillTreeAllocated
        ? { ...stats.skillTreeAllocated }
        : undefined,
      abilities: stats.abilities ? [...stats.abilities] : undefined,
      activeAbilities: stats.activeAbilities ? [...stats.activeAbilities] : undefined,
      unlockedElements: stats.unlockedElements ? [...stats.unlockedElements] : undefined,
    };

    // 遍历所有已分配节点, 叠加 effect
    for (const [nodeId, count] of Object.entries(this.allocated)) {
      if (count <= 0) {
        continue;
      }

      const node = SKILL_TREE_DATA[nodeId];
      if (!node || !node.effect) {
        continue;
      }

      // effect 是 Partial<PlayerStats>, 只处理数值字段
      // 每个已分配节点只叠加一次 effect (不管分配了几次, effect 只生效一次)
      for (const key of NUMERIC_EFFECT_KEYS) {
        const value = node.effect[key];
        if (typeof value === 'number') {
          (result[key] as number) += value;
        }
      }
    }

    return result;
  }

  /** 获取某条路线的所有节点 (按 tier 排序) */
  getNodesByPath(path: SkillTreePath): SkillNode[] {
    return Object.values(SKILL_TREE_DATA)
      .filter((node) => node.path === path)
      .sort((a, b) => a.tier - b.tier);
  }

  /** 获取单个节点 */
  getNode(nodeId: string): SkillNode | undefined {
    return SKILL_TREE_DATA[nodeId];
  }

  /** 判断节点是否已分配 */
  isAllocated(nodeId: string): boolean {
    return (this.allocated[nodeId] ?? 0) > 0;
  }

  /** 获取节点的已分配次数 */
  getAllocatedCount(nodeId: string): number {
    return this.allocated[nodeId] ?? 0;
  }
}
