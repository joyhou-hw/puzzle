import type {
  CharacterSlot,
  MultiCharacterSave,
  GearSlot,
  GearItem,
  ElementType,
} from '../types';

// ============================================================
// 角色切换系统 - 多角色存档管理 / 经验升级 / 装备与技能维护
// ============================================================

/** 默认角色名称 */
export const DEFAULT_CHARACTER_NAMES: string[] = [
  '火系法师',
  '生命守护',
  '混沌术士',
];

export class CharacterSystem {
  private save: MultiCharacterSave;

  constructor() {
    this.save = {
      characters: [
        {
          name: '火系法师',
          element: 'fire',
          level: 1,
          skillTreeAllocated: {},
          gear: CharacterSystem.createEmptyGear(),
          abilities: [],
          hp: 100,
          mp: 100,
        },
        {
          name: '生命守护',
          element: 'life',
          level: 1,
          skillTreeAllocated: {},
          gear: CharacterSystem.createEmptyGear(),
          abilities: [],
          hp: 120,
          mp: 100,
        },
        {
          name: '混沌术士',
          element: 'chaos',
          level: 1,
          skillTreeAllocated: {},
          gear: CharacterSystem.createEmptyGear(),
          abilities: [],
          hp: 80,
          mp: 120,
        },
      ],
      activeSlot: 0,
      sharedLevel: 1,
      sharedExp: 0,
      sharedSkillPoints: 0,
    };
  }

  // ----------------------------------------------------------
  // 存档读写
  // ----------------------------------------------------------

  /** 返回当前存档 */
  getSave(): MultiCharacterSave {
    return this.save;
  }

  /** 加载存档 */
  setSave(save: MultiCharacterSave): void {
    this.save = save;
  }

  // ----------------------------------------------------------
  // 角色槽位管理
  // ----------------------------------------------------------

  /** 获取当前激活槽位 */
  getActiveSlot(): number {
    return this.save.activeSlot;
  }

  /** 切换角色 (0-2) */
  setActiveSlot(slot: number): void {
    if (slot < 0 || slot >= this.save.characters.length) {
      return;
    }
    this.save.activeSlot = slot;
  }

  /** 获取当前角色 */
  getActiveCharacter(): CharacterSlot {
    return this.save.characters[this.save.activeSlot];
  }

  /** 获取指定角色 */
  getCharacter(slot: number): CharacterSlot {
    return this.save.characters[slot];
  }

  /** 返回角色数量 */
  getCharacterCount(): number {
    return this.save.characters.length;
  }

  // ----------------------------------------------------------
  // 共享等级 / 经验 / 技能点
  // ----------------------------------------------------------

  /** 获取共享等级 */
  getSharedLevel(): number {
    return this.save.sharedLevel;
  }

  /** 获取共享经验 */
  getSharedExp(): number {
    return this.save.sharedExp;
  }

  /** 获取共享技能点 */
  getSharedSkillPoints(): number {
    return this.save.sharedSkillPoints;
  }

  /** 增加经验值，处理升级 */
  addExp(amount: number): void {
    this.save.sharedExp += amount;

    while (this.save.sharedExp >= this.getExpToNext()) {
      this.save.sharedExp -= this.getExpToNext();
      this.save.sharedLevel++;

      // 每级 +1 技能点，每 5 级额外 +1
      this.save.sharedSkillPoints += 1;
      if (this.save.sharedLevel % 5 === 0) {
        this.save.sharedSkillPoints += 1;
      }
    }
  }

  /** 计算升级所需经验: level * 100 */
  getExpToNext(): number {
    return this.save.sharedLevel * 100;
  }

  /** 消费技能点，返回是否成功 */
  spendSkillPoints(amount: number): boolean {
    if (this.save.sharedSkillPoints < amount) {
      return false;
    }
    this.save.sharedSkillPoints -= amount;
    return true;
  }

  /** 增加技能点 */
  addSkillPoints(amount: number): void {
    this.save.sharedSkillPoints += amount;
  }

  // ----------------------------------------------------------
  // 角色属性更新
  // ----------------------------------------------------------

  /** 更新当前角色的 HP/MP */
  updateCharacterHPMP(hp: number, mp: number): void {
    const char = this.getActiveCharacter();
    char.hp = hp;
    char.mp = mp;
  }

  /** 更新当前角色装备 */
  updateCharacterGear(gear: Record<GearSlot, GearItem | null>): void {
    const char = this.getActiveCharacter();
    char.gear = gear;
  }

  /** 更新当前角色能力列表 */
  updateCharacterAbilities(abilities: string[]): void {
    const char = this.getActiveCharacter();
    char.abilities = abilities;
  }

  /** 更新当前角色技能树分配 */
  updateCharacterSkillTree(allocated: Record<string, number>): void {
    const char = this.getActiveCharacter();
    char.skillTreeAllocated = allocated;
  }

  /** 设置指定槽位角色名称 */
  setCharacterName(slot: number, name: string): void {
    if (slot < 0 || slot >= this.save.characters.length) {
      return;
    }
    this.save.characters[slot].name = name;
  }

  /** 设置指定槽位角色元素 */
  setCharacterElement(slot: number, element: ElementType): void {
    if (slot < 0 || slot >= this.save.characters.length) {
      return;
    }
    this.save.characters[slot].element = element;
  }

  // ----------------------------------------------------------
  // 切换检测
  // ----------------------------------------------------------

  /** 非战斗状态可随时切换 */
  canSwitch(): boolean {
    return true;
  }

  // ----------------------------------------------------------
  // 静态工具方法
  // ----------------------------------------------------------

  /** 创建空装备6槽 */
  static createEmptyGear(): Record<GearSlot, GearItem | null> {
    return {
      weapon: null,
      robe: null,
      accessory1: null,
      accessory2: null,
      sigil: null,
      boots: null,
    };
  }
}
