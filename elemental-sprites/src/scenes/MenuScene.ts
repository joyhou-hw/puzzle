import * as Phaser from 'phaser';
import { ELEMENTS, ELEMENT_ORDER } from '../config/elements';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../config/difficulty';
import { MAPS, MAP_ORDER } from '../config/maps';
import { SaveManager } from '../systems/SaveManager';
import type { DifficultyLevel } from '../types';

// ============================================================
// 主菜单场景 — 多步骤选择界面
// 步骤1: 主菜单 (新游戏 / 继续存档 / 设置)
// 步骤2: 难度选择 (4个难度卡片)
// 步骤3: 地图选择 (7张地图, 2行布局)
// 步骤4: 开始游戏
// ============================================================

/** 暗紫色主题色 */
const THEME = {
  bg: 0x0d0e1a,
  card: 0x1a1b2e,
  border: 0x6a5acd,
  borderActive: 0x9d8cff,
  borderActiveText: '#9d8cff',
  textPrimary: '#ffffff',
  textSecondary: '#aaaacc',
  textMuted: '#666688',
  btnBg: '#6a5acd',
  btnBgHover: '#8270e8',
  btnDisabled: '#3a3b4e',
  accent: '#8a7cf0',
};

/** 菜单步骤 */
type MenuStep = 'main' | 'difficulty' | 'map';

export class MenuScene extends Phaser.Scene {
  /** 当前所在步骤 */
  private currentStep: MenuStep = 'main';
  /** 选中的难度 */
  private selectedDifficulty: DifficultyLevel | null = null;
  /** 选中的地图ID */
  private selectedMapId: string | null = null;
  /** 所有步骤的UI容器，切换步骤时整体销毁重建 */
  private stepContainer!: Phaser.GameObjects.Container;
  /** 标题文字引用 (用于动画) */
  private titleText?: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // 暗紫色背景
    this.add.rectangle(0, 0, width, height, THEME.bg).setOrigin(0);

    // 背景图块叠加
    this.add
      .tileSprite(0, 0, width, height, 'bg_tile')
      .setOrigin(0)
      .setAlpha(0.12);

    // 步骤容器
    this.stepContainer = this.add.container(0, 0);

    // 进入主菜单
    this.showStep('main');
  }

  // ============================================================
  // 步骤切换
  // ============================================================

  /**
   * 切换到指定步骤，清空容器并重新构建
   */
  private showStep(step: MenuStep): void {
    this.currentStep = step;
    this.stepContainer.removeAll(true);
    this.titleText = undefined;

    switch (step) {
      case 'main':
        this.buildMainMenu();
        break;
      case 'difficulty':
        this.buildDifficultySelect();
        break;
      case 'map':
        this.buildMapSelect();
        break;
    }
  }

  // ============================================================
  // 步骤1: 主菜单
  // ============================================================

  private buildMainMenu(): void {
    const { width, height } = this.scale;
    const cx = width / 2;

    // ── 标题 ──────────────────────────────────────────
    this.titleText = this.add
      .text(cx, height * 0.18, '元素精灵', {
        fontSize: '52px',
        color: THEME.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, height * 0.18 + 55, '魔法射击', {
        fontSize: '30px',
        color: '#aa9aff',
      })
      .setOrigin(0.5);

    // 标题闪烁动画
    if (this.titleText) {
      this.tweens.add({
        targets: this.titleText,
        alpha: 0.7,
        duration: 2000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // ── 元素图标预览 ──────────────────────────────────
    const iconY = height * 0.35;
    const iconSpacing = 55;
    const iconStartX = cx - ((ELEMENT_ORDER.length - 1) * iconSpacing) / 2;

    ELEMENT_ORDER.forEach((elementKey, i) => {
      const el = ELEMENTS[elementKey];
      const icon = this.add.image(iconStartX + i * iconSpacing, iconY, 'projectile_fire');
      icon.setTint(el.color).setScale(0.7);

      this.add
        .text(iconStartX + i * iconSpacing, iconY + 30, el.name, {
          fontSize: '12px',
          color: THEME.textMuted,
        })
        .setOrigin(0.5);

      // 浮动动画
      this.tweens.add({
        targets: icon,
        y: iconY - 6,
        duration: 1500 + i * 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    // ── 检查是否有存档 ────────────────────────────────
    const hasSave = SaveManager.loadGameProgress() !== null;

    // ── 按钮区域 ──────────────────────────────────────
    const btnY = height * 0.52;
    const btnSpacing = 70;

    // 新游戏按钮
    this.createMenuButton(cx, btnY, '新游戏', true, () => {
      this.selectedDifficulty = null;
      this.selectedMapId = null;
      this.showStep('difficulty');
    });

    // 继续存档按钮
    this.createMenuButton(cx, btnY + btnSpacing, '继续存档', hasSave, () => {
      this.continueSave();
    });

    // 设置按钮
    this.createMenuButton(cx, btnY + btnSpacing * 2, '设置', true, () => {
      this.scene.start('SettingsScene');
    });

    // ── 底部版权 ──────────────────────────────────────
    this.add
      .text(cx, height - 30, '原创作品 · 仅供学习交流', {
        fontSize: '12px',
        color: THEME.textMuted,
      })
      .setOrigin(0.5);
  }

  // ============================================================
  // 步骤2: 难度选择
  // ============================================================

  private buildDifficultySelect(): void {
    const { width, height } = this.scale;
    const cx = width / 2;

    // ── 标题 ──────────────────────────────────────────
    this.add
      .text(cx, height * 0.12, '选择难度', {
        fontSize: '38px',
        color: THEME.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, height * 0.12 + 40, '选择适合你的挑战等级', {
        fontSize: '16px',
        color: THEME.textSecondary,
      })
      .setOrigin(0.5);

    // ── 难度卡片 ──────────────────────────────────────
    const cardW = 160;
    const cardH = 200;
    const gap = 20;
    const totalW = DIFFICULTY_ORDER.length * cardW + (DIFFICULTY_ORDER.length - 1) * gap;
    const startX = cx - totalW / 2;
    const cardY = height * 0.32;

    DIFFICULTY_ORDER.forEach((level, i) => {
      const config = DIFFICULTIES[level];
      const x = startX + i * (cardW + gap) + cardW / 2;

      this.createDifficultyCard(x, cardY, cardW, cardH, config, level);
    });

    // ── 底部按钮 ──────────────────────────────────────
    const btnY = height * 0.82;

    // 返回按钮
    this.createMenuButton(cx - 110, btnY, '返回', true, () => {
      this.showStep('main');
    });

    // 下一步按钮 (选中难度后可用)
    const nextBtn = this.createMenuButton(cx + 110, btnY, '下一步', this.selectedDifficulty !== null, () => {
      if (this.selectedDifficulty) {
        this.showStep('map');
      }
    });
    // 动态启用/禁用下一步按钮
    if (this.selectedDifficulty === null) {
      nextBtn.setStyle({ color: THEME.textMuted });
    }
  }

  // ============================================================
  // 步骤3: 地图选择
  // ============================================================

  private buildMapSelect(): void {
    const { width, height } = this.scale;
    const cx = width / 2;

    // ── 标题 ──────────────────────────────────────────
    this.add
      .text(cx, height * 0.1, '选择地图', {
        fontSize: '38px',
        color: THEME.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, height * 0.1 + 40, '挑选你想要冒险的战场', {
        fontSize: '16px',
        color: THEME.textSecondary,
      })
      .setOrigin(0.5);

    // ── 地图卡片 (2行布局: 4 + 3) ─────────────────────
    const cardW = 150;
    const cardH = 130;
    const gapX = 18;
    const gapY = 18;

    // 第一行4张
    const row1Count = 4;
    const row1TotalW = row1Count * cardW + (row1Count - 1) * gapX;
    const row1StartX = cx - row1TotalW / 2;
    const row1Y = height * 0.26;

    // 第二行3张 (居中)
    const row2Count = 3;
    const row2TotalW = row2Count * cardW + (row2Count - 1) * gapX;
    const row2StartX = cx - row2TotalW / 2;
    const row2Y = row1Y + cardH + gapY;

    MAP_ORDER.forEach((mapId, i) => {
      const config = MAPS[mapId];
      let x: number;
      let y: number;

      if (i < row1Count) {
        x = row1StartX + i * (cardW + gapX) + cardW / 2;
        y = row1Y;
      } else {
        const idx = i - row1Count;
        x = row2StartX + idx * (cardW + gapX) + cardW / 2;
        y = row2Y;
      }

      this.createMapCard(x, y, cardW, cardH, config, mapId);
    });

    // ── 底部按钮 ──────────────────────────────────────
    const btnY = height * 0.82;

    // 返回按钮
    this.createMenuButton(cx - 110, btnY, '返回', true, () => {
      this.showStep('difficulty');
    });

    // 开始游戏按钮 (选中地图后可用)
    const startBtn = this.createMenuButton(cx + 110, btnY, '开始游戏', this.selectedMapId !== null, () => {
      this.startNewGame();
    });
    if (this.selectedMapId === null) {
      startBtn.setStyle({ color: THEME.textMuted });
    }
  }

  // ============================================================
  // UI 组件: 菜单按钮
  // ============================================================

  /**
   * 创建一个菜单按钮 (文字+背景)，带 hover 效果
   * @returns 创建的 Text 对象 (可用于后续样式修改)
   */
  private createMenuButton(
    x: number,
    y: number,
    label: string,
    enabled: boolean,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const fontSize = label.length > 4 ? '24px' : '26px';

    const btn = this.add
      .text(x, y, label, {
        fontSize,
        color: enabled ? THEME.textPrimary : THEME.textMuted,
        backgroundColor: enabled ? THEME.btnBg : THEME.btnDisabled,
        padding: { x: 28, y: 12 },
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    if (enabled) {
      btn.setInteractive({ useHandCursor: true });

      btn.on('pointerover', () => {
        btn.setStyle({ backgroundColor: THEME.btnBgHover });
        btn.setScale(1.06);
      });

      btn.on('pointerout', () => {
        btn.setStyle({ backgroundColor: THEME.btnBg });
        btn.setScale(1.0);
      });

      btn.on('pointerdown', () => {
        btn.setScale(0.95);
      });

      btn.on('pointerup', () => {
        btn.setScale(1.06);
        onClick();
      });
    }

    return btn;
  }

  // ============================================================
  // UI 组件: 难度卡片
  // ============================================================

  /**
   * 创建一个难度选择卡片
   */
  private createDifficultyCard(
    x: number,
    y: number,
    w: number,
    h: number,
    config: (typeof DIFFICULTIES)[DifficultyLevel],
    level: DifficultyLevel,
  ): void {
    const isSelected = this.selectedDifficulty === level;

    // 卡片背景
    const bg = this.add
      .rectangle(x, y, w, h, THEME.card, 1)
      .setStrokeStyle(3, isSelected ? THEME.borderActive : THEME.border);

    // 顶部颜色条
    const colorBar = this.add
      .rectangle(x, y - h / 2 + 6, w - 10, 6, Phaser.Display.Color.HexStringToColor(config.color).color)
      .setOrigin(0.5);

    // 难度名称
    const nameText = this.add
      .text(x, y - h / 2 + 35, config.name, {
        fontSize: '28px',
        color: config.color,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // 难度描述 (自动换行)
    const descText = this.add
      .text(x, y + 5, config.description, {
        fontSize: '14px',
        color: THEME.textSecondary,
        align: 'center',
        wordWrap: { width: w - 20 },
      })
      .setOrigin(0.5, 0.5);

    // 选中标记
    const checkText = this.add
      .text(x, y + h / 2 - 22, isSelected ? '✓ 已选择' : '点击选择', {
        fontSize: '14px',
        color: isSelected ? THEME.borderActiveText : THEME.textMuted,
        fontStyle: isSelected ? 'bold' : 'normal',
      })
      .setOrigin(0.5);

    // 交互
    bg.setInteractive({ useHandCursor: true });

    const hoverScale = () => {
      this.tweens.add({
        targets: [bg, colorBar, nameText, descText, checkText],
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 150,
        ease: 'Power1',
      });
    };

    const outScale = (selected: boolean) => {
      this.tweens.add({
        targets: [bg, colorBar, nameText, descText, checkText],
        scaleX: selected ? 1.05 : 1.0,
        scaleY: selected ? 1.05 : 1.0,
        duration: 150,
        ease: 'Power1',
      });
    };

    if (isSelected) {
      bg.setScale(1.05);
      colorBar.setScale(1.05);
      nameText.setScale(1.05);
      descText.setScale(1.05);
      checkText.setScale(1.05);
    }

    bg.on('pointerover', () => {
      hoverScale();
      bg.setStrokeStyle(3, THEME.borderActive);
    });

    bg.on('pointerout', () => {
      outScale(this.selectedDifficulty === level);
      bg.setStrokeStyle(3, this.selectedDifficulty === level ? THEME.borderActive : THEME.border);
    });

    bg.on('pointerup', () => {
      this.selectedDifficulty = level;
      // 重建难度选择界面以更新高亮
      this.showStep('difficulty');
    });
  }

  // ============================================================
  // UI 组件: 地图卡片
  // ============================================================

  /**
   * 创建一个地图选择卡片
   */
  private createMapCard(
    x: number,
    y: number,
    w: number,
    h: number,
    config: (typeof MAPS)[string],
    mapId: string,
  ): void {
    const isSelected = this.selectedMapId === mapId;

    // 卡片背景
    const bg = this.add
      .rectangle(x, y, w, h, THEME.card, 1)
      .setStrokeStyle(3, isSelected ? THEME.borderActive : THEME.border);

    // 粒子颜色标识
    const colorDot = this.add
      .circle(x, y - h / 2 + 18, 8, config.particleColor)
      .setStrokeStyle(2, 0xffffff);

    // 地图名称
    const nameText = this.add
      .text(x, y - h / 2 + 40, config.name, {
        fontSize: '20px',
        color: THEME.textPrimary,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // 地图描述 (自动换行)
    const descText = this.add
      .text(x, y + 10, config.description, {
        fontSize: '12px',
        color: THEME.textSecondary,
        align: 'center',
        wordWrap: { width: w - 16 },
      })
      .setOrigin(0.5, 0.5);

    // 解锁波次信息
    const waveText = this.add
      .text(x, y + h / 2 - 16, `解锁波次: ${config.unlockWave}`, {
        fontSize: '11px',
        color: THEME.textMuted,
      })
      .setOrigin(0.5);

    // 交互
    bg.setInteractive({ useHandCursor: true });

    const objects = [bg, colorDot, nameText, descText, waveText];

    const hoverScale = () => {
      this.tweens.add({
        targets: objects,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 150,
        ease: 'Power1',
      });
    };

    const outScale = (selected: boolean) => {
      this.tweens.add({
        targets: objects,
        scaleX: selected ? 1.05 : 1.0,
        scaleY: selected ? 1.05 : 1.0,
        duration: 150,
        ease: 'Power1',
      });
    };

    if (isSelected) {
      objects.forEach((obj) => obj.setScale(1.05));
    }

    bg.on('pointerover', () => {
      hoverScale();
      bg.setStrokeStyle(3, THEME.borderActive);
    });

    bg.on('pointerout', () => {
      outScale(this.selectedMapId === mapId);
      bg.setStrokeStyle(3, this.selectedMapId === mapId ? THEME.borderActive : THEME.border);
    });

    bg.on('pointerup', () => {
      this.selectedMapId = mapId;
      // 重建地图选择界面以更新高亮
      this.showStep('map');
    });
  }

  // ============================================================
  // 游戏启动
  // ============================================================

  /**
   * 开始新游戏 — 使用选中的难度和地图
   */
  private startNewGame(): void {
    const difficulty = this.selectedDifficulty ?? 'normal';
    const mapId = this.selectedMapId ?? 'crystal_grassland';

    this.scene.start('GameScene', {
      difficulty,
      mapId,
      loadSave: false,
    });
  }

  /**
   * 继续存档 — 读取存档中的难度和地图，无则用默认值
   */
  private continueSave(): void {
    const saveData = SaveManager.loadGameProgress();

    // 从存档获取难度和地图，无则使用默认值
    const difficulty = saveData?.currentDifficulty ?? 'normal';
    const mapId = saveData?.currentMapId ?? 'crystal_grassland';

    this.scene.start('GameScene', {
      difficulty,
      mapId,
      loadSave: true,
    });
  }
}
