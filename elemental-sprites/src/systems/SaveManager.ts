import type {
  SaveData,
  ElementType,
  GearItem,
  GearSlot,
  MultiCharacterSave,
  DifficultyLevel,
} from '../types';

// ============================================================
// 存档管理器 - 设置 / 高分 / 角色存档 / 装备 / 能力 / 技能树 / 元素解锁
// ============================================================

const STORAGE_KEY = 'elemental_sprites_save';
const SAVE_VERSION = 1;

/**
 * 游戏进度数据 — 用于一次性保存/加载全部游戏进度
 */
export interface GameProgressData {
  unlockedElements: ElementType[];
  inventory: GearItem[];
  acquiredAbilities: string[];
  activeAbilities: string[];
  skillTreeAllocated: Record<string, number>;
  characters?: MultiCharacterSave;
  currentDifficulty?: DifficultyLevel;
  currentMapId?: string;
}

/** 全部合法的元素类型，用于数据完整性校验 */
const VALID_ELEMENTS: ReadonlySet<string> = new Set<ElementType>([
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
]);

/** 全部合法的装备槽位，用于数据完整性校验 */
const VALID_GEAR_SLOTS: ReadonlySet<string> = new Set<GearSlot>([
  'weapon',
  'robe',
  'accessory1',
  'accessory2',
  'sigil',
  'boots',
]);

/** 全部合法的装备稀有度 */
const VALID_RARITIES: ReadonlySet<string> = new Set([
  'normal',
  'magic',
  'rare',
  'epic',
  'legendary',
]);

/**
 * 校验一个值是否为合法的 ElementType
 */
function isValidElement(value: unknown): value is ElementType {
  return typeof value === 'string' && VALID_ELEMENTS.has(value);
}

/**
 * 校验一个数组中的元素是否均为合法 ElementType
 */
function isValidElementArray(value: unknown): value is ElementType[] {
  return Array.isArray(value) && value.every(isValidElement);
}

/**
 * 校验一个值是否为合法的 GearItem
 */
function isValidGearItem(value: unknown): value is GearItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.slot === 'string' &&
    VALID_GEAR_SLOTS.has(item.slot) &&
    typeof item.rarity === 'string' &&
    VALID_RARITIES.has(item.rarity) &&
    typeof item.name === 'string' &&
    Array.isArray(item.affixes)
  );
}

/**
 * 校验一个数组中的元素是否均为合法 GearItem
 */
function isValidGearItemArray(value: unknown): value is GearItem[] {
  return Array.isArray(value) && value.every(isValidGearItem);
}

/**
 * 校验技能树分配记录
 */
function isValidSkillTreeAllocated(
  value: unknown,
): value is Record<string, number> {
  if (typeof value !== 'object' || value === null) return false;
  for (const v of Object.values(value as Record<string, unknown>)) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return false;
  }
  return true;
}

/**
 * 校验多角色存档
 */
function isValidMultiCharacterSave(
  value: unknown,
): value is MultiCharacterSave {
  if (typeof value !== 'object' || value === null) return false;
  const save = value as Record<string, unknown>;
  return (
    Array.isArray(save.characters) &&
    typeof save.activeSlot === 'number' &&
    typeof save.sharedLevel === 'number' &&
    typeof save.sharedExp === 'number' &&
    typeof save.sharedSkillPoints === 'number'
  );
}

/**
 * 安全地提取字符串数组
 */
function safeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string');
}

/**
 * 安全地提取 ElementType 数组
 */
function safeElementArray(value: unknown): ElementType[] {
  if (!isValidElementArray(value)) return [];
  return value;
}

/**
 * 安全地提取 GearItem 数组
 */
function safeGearItemArray(value: unknown): GearItem[] {
  if (!isValidGearItemArray(value)) return [];
  return value;
}

export class SaveManager {
  private static data: SaveData = {
    version: SAVE_VERSION,
    settings: {
      bgmVolume: 0.5,
      sfxVolume: 0.7,
      bgmEnabled: true,
      sfxEnabled: true,
      controlMode: 'auto',
      tiltSensitivity: 1.0,
      tiltDeadzone: 5,
      tiltYInvert: false,
      screenShake: true,
    },
    highScore: {
      maxWave: 0,
      maxKills: 0,
      totalGames: 0,
    },
  };

  // ----------------------------------------------------------
  // 基础存档读写 (保持不变)
  // ----------------------------------------------------------

  static load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SaveData;
        if (parsed.version === SAVE_VERSION) {
          this.data = { ...this.data, ...parsed };
        }
      }
    } catch {
      // 加载失败使用默认值
    }
    return this.data;
  }

  static save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // 存储失败忽略
    }
  }

  // ----------------------------------------------------------
  // 设置 (保持不变)
  // ----------------------------------------------------------

  static getSettings(): SaveData['settings'] {
    return this.data.settings;
  }

  static updateSettings(settings: Partial<SaveData['settings']>): void {
    this.data.settings = { ...this.data.settings, ...settings };
    this.save();
  }

  // ----------------------------------------------------------
  // 高分记录 (保持不变)
  // ----------------------------------------------------------

  static getHighScore(): SaveData['highScore'] {
    return this.data.highScore;
  }

  static updateHighScore(wave: number, kills: number): void {
    this.data.highScore.maxWave = Math.max(this.data.highScore.maxWave, wave);
    this.data.highScore.maxKills = Math.max(this.data.highScore.maxKills, kills);
    this.data.highScore.totalGames++;
    this.save();
  }

  static getData(): SaveData {
    return this.data;
  }

  // ============================================================
  // 游戏进度 — 一次性保存/加载全部进度
  // ============================================================

  /**
   * 保存游戏进度 (元素解锁 / 背包 / 能力 / 技能树 / 角色)
   * @param gameState 游戏进度数据
   * @param difficulty 当前难度（可选，保存到存档供"继续存档"使用）
   * @param mapId 当前地图ID（可选，保存到存档供"继续存档"使用）
   */
  static saveGameProgress(
    gameState: GameProgressData,
    difficulty?: DifficultyLevel,
    mapId?: string,
  ): void {
    this.data.unlockedElements = [...gameState.unlockedElements];
    this.data.inventory = gameState.inventory.map((item) => ({
      ...item,
      affixes: item.affixes.map((a) => ({ ...a })),
    }));
    this.data.acquiredAbilities = [...gameState.acquiredAbilities];
    this.data.activeAbilities = [...gameState.activeAbilities];
    this.data.skillTreeAllocated = { ...gameState.skillTreeAllocated };
    if (gameState.characters) {
      this.data.characters = gameState.characters;
    }
    if (difficulty !== undefined) {
      this.data.currentDifficulty = difficulty;
    }
    if (mapId !== undefined) {
      this.data.currentMapId = mapId;
    }
    this.save();
  }

  /**
   * 加载游戏进度，返回完整 GameProgressData；不存在则返回 null
   */
  static loadGameProgress(): GameProgressData | null {
    const unlockedElements = this.data.unlockedElements;
    const inventory = this.data.inventory;
    const acquiredAbilities = this.data.acquiredAbilities;
    const activeAbilities = this.data.activeAbilities;
    const skillTreeAllocated = this.data.skillTreeAllocated;

    // 如果所有核心字段都不存在，表示没有存档
    if (
      unlockedElements === undefined &&
      inventory === undefined &&
      acquiredAbilities === undefined &&
      activeAbilities === undefined &&
      skillTreeAllocated === undefined &&
      this.data.characters === undefined
    ) {
      return null;
    }

    return {
      unlockedElements: safeElementArray(unlockedElements),
      inventory: safeGearItemArray(inventory),
      acquiredAbilities: safeStringArray(acquiredAbilities),
      activeAbilities: safeStringArray(activeAbilities),
      skillTreeAllocated: isValidSkillTreeAllocated(skillTreeAllocated)
        ? { ...skillTreeAllocated }
        : {},
      characters: isValidMultiCharacterSave(this.data.characters)
        ? this.data.characters
        : undefined,
      currentDifficulty: this.data.currentDifficulty,
      currentMapId: this.data.currentMapId,
    };
  }

  // ============================================================
  // 多角色存档
  // ============================================================

  /**
   * 保存多角色数据
   */
  static saveCharacters(characters: MultiCharacterSave): void {
    this.data.characters = characters;
    this.save();
  }

  /**
   * 加载多角色数据；不存在或格式错误返回 null
   */
  static loadCharacters(): MultiCharacterSave | null {
    if (!this.data.characters) return null;
    if (!isValidMultiCharacterSave(this.data.characters)) return null;
    return this.data.characters;
  }

  // ============================================================
  // 已解锁元素
  // ============================================================

  /**
   * 保存已解锁元素列表
   */
  static saveUnlockedElements(elements: ElementType[]): void {
    this.data.unlockedElements = [...elements];
    this.save();
  }

  /**
   * 加载已解锁元素列表；不存在返回空数组
   */
  static loadUnlockedElements(): ElementType[] {
    return safeElementArray(this.data.unlockedElements);
  }

  // ============================================================
  // 背包 (装备库存)
  // ============================================================

  /**
   * 保存背包
   */
  static saveInventory(inventory: GearItem[]): void {
    this.data.inventory = inventory.map((item) => ({
      ...item,
      affixes: item.affixes.map((a) => ({ ...a })),
    }));
    this.save();
  }

  /**
   * 加载背包；不存在返回空数组
   */
  static loadInventory(): GearItem[] {
    return safeGearItemArray(this.data.inventory);
  }

  // ============================================================
  // 能力 (已获得 + 已激活)
  // ============================================================

  /**
   * 保存能力数据 (已获得 + 已激活)
   */
  static saveAbilities(acquired: string[], active: string[]): void {
    this.data.acquiredAbilities = [...acquired];
    this.data.activeAbilities = [...active];
    this.save();
  }

  /**
   * 加载能力数据
   * @returns { acquired: string[], active: string[] }
   */
  static loadAbilities(): { acquired: string[]; active: string[] } {
    return {
      acquired: safeStringArray(this.data.acquiredAbilities),
      active: safeStringArray(this.data.activeAbilities),
    };
  }

  // ============================================================
  // 技能树分配
  // ============================================================

  /**
   * 保存技能树分配记录
   */
  static saveSkillTree(allocated: Record<string, number>): void {
    this.data.skillTreeAllocated = { ...allocated };
    this.save();
  }

  /**
   * 加载技能树分配记录；不存在返回空对象
   */
  static loadSkillTree(): Record<string, number> {
    return isValidSkillTreeAllocated(this.data.skillTreeAllocated)
      ? { ...this.data.skillTreeAllocated }
      : {};
  }

  // ============================================================
  // 当前难度和地图 (用于"继续存档"功能)
  // ============================================================

  /**
   * 获取存档中保存的当前难度；不存在返回 null
   */
  static getCurrentDifficulty(): DifficultyLevel | null {
    return this.data.currentDifficulty ?? null;
  }

  /**
   * 获取存档中保存的当前地图ID；不存在返回 null
   */
  static getCurrentMapId(): string | null {
    return this.data.currentMapId ?? null;
  }
}
