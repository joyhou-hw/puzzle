import * as Phaser from 'phaser';
import { ELEMENTS, ELEMENT_ORDER } from '../config/elements';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../config/difficulty';
import { MAPS, MAP_ORDER } from '../config/maps';
import { SaveManager } from '../systems/SaveManager';
import type { DifficultyLevel } from '../types';

// ============================================================
// 主菜单场景 — 简化两步选择
// 步骤1: 主菜单 (新游戏 / 继续存档 / 设置)
// 步骤2: 难度+地图合一选择
// 全屏自适应缩放，适配手机/折叠屏
// ============================================================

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

type MenuStep = 'main' | 'select';

export class MenuScene extends Phaser.Scene {
  private currentStep: MenuStep = 'main';
  private selectedDifficulty: DifficultyLevel | null = null;
  private selectedMapId: string | null = null;
  private stepContainer!: Phaser.GameObjects.Container;
  private titleText?: Phaser.GameObjects.Text;
  private scaleHandler!: () => void;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    this.add.rectangle(0, 0, width, height, THEME.bg).setOrigin(0).setDepth(-10);
    this.add
      .tileSprite(0, 0, width, height, 'bg_tile')
      .setOrigin(0)
      .setAlpha(0.12)
      .setDepth(-9);

    this.stepContainer = this.add.container(0, 0);
    this.showStep('main');

    // 监听屏幕大小变化，自动重建UI
    this.scaleHandler = () => this.refreshLayout();
    this.scale.on('resize', this.scaleHandler);
  }

  /** 屏幕大小变化时刷新布局 */
  private refreshLayout(): void {
    const { width, height } = this.scale;

    // 清除所有旧内容（包括背景和步骤容器中的内容）
    this.stepContainer.removeAll(true);

    // 清除旧的背景矩形和tileSprite
    this.children.list
      .filter((c) => c instanceof Phaser.GameObjects.Rectangle || c instanceof Phaser.GameObjects.TileSprite)
      .forEach((c) => {
        if (c.depth < 0) c.destroy();
      });

    // 重建背景
    this.add.rectangle(0, 0, width, height, THEME.bg).setOrigin(0).setDepth(-10);
    this.add
      .tileSprite(0, 0, width, height, 'bg_tile')
      .setOrigin(0)
      .setAlpha(0.12)
      .setDepth(-9);

    // 重新构建当前步骤
    this.showStep(this.currentStep);
  }

  private showStep(step: MenuStep): void {
    this.currentStep = step;
    this.stepContainer.removeAll(true);
    this.titleText = undefined;

    switch (step) {
      case 'main':
        this.buildMainMenu();
        break;
      case 'select':
        this.buildSelectPage();
        break;
    }
  }

  /** 计算自适应缩放因子 */
  private getScaleFactor(): number {
    const { width, height } = this.scale;
    const minDim = Math.min(width, height);
    // 基准: 400px => 1.0, 800px => 1.0, 1200px => 1.2
    if (minDim < 360) return 0.7;
    if (minDim < 480) return 0.8;
    if (minDim < 720) return 0.9;
    return 1.0;
  }

  // ============================================================
  // 步骤1: 主菜单
  // ============================================================

  private buildMainMenu(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const sf = this.getScaleFactor();

    this.titleText = this.add
      .text(cx, height * 0.18, '元素精灵', {
        fontSize: `${Math.round(52 * sf)}px`,
        color: THEME.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(this.titleText);

    const subtitle = this.add
      .text(cx, height * 0.18 + 55 * sf, '魔法射击', {
        fontSize: `${Math.round(30 * sf)}px`,
        color: '#aa9aff',
      })
      .setOrigin(0.5);
    this.stepContainer.add(subtitle);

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

    const iconY = height * 0.35;
    const iconSpacing = Math.round(55 * sf);
    const iconStartX = cx - ((ELEMENT_ORDER.length - 1) * iconSpacing) / 2;

    ELEMENT_ORDER.forEach((elementKey, i) => {
      const el = ELEMENTS[elementKey];
      const icon = this.add.image(iconStartX + i * iconSpacing, iconY, 'projectile_fire');
      icon.setTint(el.color).setScale(0.7 * sf);
      this.stepContainer.add(icon);

      const label = this.add
        .text(iconStartX + i * iconSpacing, iconY + 30 * sf, el.name, {
          fontSize: `${Math.round(12 * sf)}px`,
          color: THEME.textMuted,
        })
        .setOrigin(0.5);
      this.stepContainer.add(label);

      this.tweens.add({
        targets: icon,
        y: iconY - 6 * sf,
        duration: 1500 + i * 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    const hasSave = SaveManager.loadGameProgress() !== null;

    const btnY = height * 0.52;
    const btnSpacing = Math.round(70 * sf);

    this.createMenuButton(cx, btnY, '新游戏', true, () => {
      this.selectedDifficulty = null;
      this.selectedMapId = null;
      this.showStep('select');
    });

    this.createMenuButton(cx, btnY + btnSpacing, '继续存档', hasSave, () => {
      this.continueSave();
    });

    this.createMenuButton(cx, btnY + btnSpacing * 2, '设置', true, () => {
      this.scene.start('SettingsScene');
    });

    this.add
      .text(cx, height - 30, '原创作品 · 仅供学习交流', {
        fontSize: `${Math.round(12 * sf)}px`,
        color: THEME.textMuted,
      })
      .setOrigin(0.5);
  }

  // ============================================================
  // 步骤2: 难度+地图合一选择页
  // ============================================================

  private buildSelectPage(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const sf = this.getScaleFactor();

    // ── 顶部标题 ────────────────────────────
    const title = this.add
      .text(cx, height * 0.05, '选择难度和地图', {
        fontSize: `${Math.round(28 * sf)}px`,
        color: THEME.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(title);

    // ── 难度选择区 (上半部分) ──────────────────
    const diffLabel = this.add.text(cx, height * 0.12, '难度', {
      fontSize: `${Math.round(16 * sf)}px`,
      color: THEME.textSecondary,
    }).setOrigin(0.5);
    this.stepContainer.add(diffLabel);

    // 4个难度卡片横排 — 自适应宽度
    const dCardW = Math.min(140, (width - 40) / 4 - 8) * sf;
    const dCardH = 90 * sf;
    const dGap = 10 * sf;
    const dTotalW = DIFFICULTY_ORDER.length * dCardW + (DIFFICULTY_ORDER.length - 1) * dGap;
    const dStartX = cx - dTotalW / 2;
    const dCardY = height * 0.22;

    DIFFICULTY_ORDER.forEach((level, i) => {
      const config = DIFFICULTIES[level];
      const x = dStartX + i * (dCardW + dGap) + dCardW / 2;
      this.createDifficultyCard(x, dCardY, dCardW, dCardH, config, level, sf);
    });

    // ── 地图选择区 (下半部分) ──────────────────
    const mapLabel = this.add.text(cx, height * 0.36, '地图', {
      fontSize: `${Math.round(16 * sf)}px`,
      color: THEME.textSecondary,
    }).setOrigin(0.5);
    this.stepContainer.add(mapLabel);

    // 7张地图卡片 — 2行(4+3)，自适应宽度
    const mCardW = Math.min(130, (width - 30) / 4 - 8) * sf;
    const mCardH = 95 * sf;
    const mGapX = 10 * sf;
    const mGapY = 10 * sf;

    const row1Count = 4;
    const row1TotalW = row1Count * mCardW + (row1Count - 1) * mGapX;
    const row1StartX = cx - row1TotalW / 2;
    const row1Y = height * 0.44;

    const row2Count = 3;
    const row2TotalW = row2Count * mCardW + (row2Count - 1) * mGapX;
    const row2StartX = cx - row2TotalW / 2;
    const row2Y = row1Y + mCardH + mGapY;

    MAP_ORDER.forEach((mapId, i) => {
      const config = MAPS[mapId];
      let x: number;
      let y: number;

      if (i < row1Count) {
        x = row1StartX + i * (mCardW + mGapX) + mCardW / 2;
        y = row1Y;
      } else {
        const idx = i - row1Count;
        x = row2StartX + idx * (mCardW + mGapX) + mCardW / 2;
        y = row2Y;
      }

      this.createMapCard(x, y, mCardW, mCardH, config, mapId, sf);
    });

    // ── 底部按钮 ──────────────────────────────
    const btnY = height * 0.92;

    this.createMenuButton(cx - 100 * sf, btnY, '返回', true, () => {
      this.showStep('main');
    });

    const startBtn = this.createMenuButton(cx + 100 * sf, btnY, '开始游戏', this.selectedDifficulty !== null && this.selectedMapId !== null, () => {
      this.startNewGame();
    });
    if (this.selectedDifficulty === null || this.selectedMapId === null) {
      startBtn.setStyle({ color: THEME.textMuted });
    }
  }

  // ============================================================
  // UI: 菜单按钮
  // ============================================================

  private createMenuButton(
    x: number,
    y: number,
    label: string,
    enabled: boolean,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const sf = this.getScaleFactor();
    const fontSize = label.length > 4 ? `${Math.round(22 * sf)}px` : `${Math.round(24 * sf)}px`;

    const btn = this.add
      .text(x, y, label, {
        fontSize,
        color: enabled ? THEME.textPrimary : THEME.textMuted,
        backgroundColor: enabled ? THEME.btnBg : THEME.btnDisabled,
        padding: { x: Math.round(24 * sf), y: Math.round(10 * sf) },
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(btn);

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
  // UI: 难度卡片 (精简版)
  // ============================================================

  private createDifficultyCard(
    x: number,
    y: number,
    w: number,
    h: number,
    config: (typeof DIFFICULTIES)[DifficultyLevel],
    level: DifficultyLevel,
    sf: number,
  ): void {
    const isSelected = this.selectedDifficulty === level;

    const bg = this.add
      .rectangle(x, y, w, h, THEME.card, 1)
      .setStrokeStyle(3, isSelected ? THEME.borderActive : THEME.border);
    this.stepContainer.add(bg);

    const colorBar = this.add
      .rectangle(x, y - h / 2 + 5 * sf, w - 12 * sf, 4 * sf, Phaser.Display.Color.HexStringToColor(config.color).color)
      .setOrigin(0.5);
    this.stepContainer.add(colorBar);

    const nameText = this.add
      .text(x, y - 12 * sf, config.name, {
        fontSize: `${Math.round(20 * sf)}px`,
        color: config.color,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(nameText);

    const shortDesc: Record<DifficultyLevel, string> = {
      easy: '自动升级\n自动复活',
      normal: '自动升级\n自动复活',
      hard: '手动升级\n自动复活',
      expert: '手动升级\n掉装备',
    };

    const descText = this.add
      .text(x, y + 12 * sf, shortDesc[level], {
        fontSize: `${Math.round(10 * sf)}px`,
        color: THEME.textSecondary,
        align: 'center',
      })
      .setOrigin(0.5);
    this.stepContainer.add(descText);

    const checkText = this.add
      .text(x, y + h / 2 - 12 * sf, isSelected ? '✓' : '', {
        fontSize: `${Math.round(14 * sf)}px`,
        color: THEME.borderActiveText,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(checkText);

    const objects = [bg, colorBar, nameText, descText, checkText];

    bg.setInteractive({ useHandCursor: true });

    const applyScale = (scale: number) => {
      objects.forEach((obj) => obj.setScale(scale));
    };

    if (isSelected) applyScale(1.05);

    bg.on('pointerover', () => {
      if (!isSelected) applyScale(1.05);
      bg.setStrokeStyle(3, THEME.borderActive);
    });

    bg.on('pointerout', () => {
      if (!isSelected) applyScale(1.0);
      bg.setStrokeStyle(3, isSelected ? THEME.borderActive : THEME.border);
    });

    bg.on('pointerup', () => {
      this.selectedDifficulty = level;
      this.showStep('select');
    });
  }

  // ============================================================
  // UI: 地图卡片 (精简版)
  // ============================================================

  private createMapCard(
    x: number,
    y: number,
    w: number,
    h: number,
    config: (typeof MAPS)[string],
    mapId: string,
    sf: number,
  ): void {
    const isSelected = this.selectedMapId === mapId;

    const bg = this.add
      .rectangle(x, y, w, h, THEME.card, 1)
      .setStrokeStyle(3, isSelected ? THEME.borderActive : THEME.border);
    this.stepContainer.add(bg);

    const colorDot = this.add
      .circle(x, y - h / 2 + 16 * sf, 6 * sf, config.particleColor)
      .setStrokeStyle(2, 0xffffff);
    this.stepContainer.add(colorDot);

    const nameText = this.add
      .text(x, y - 2 * sf, config.name, {
        fontSize: `${Math.round(14 * sf)}px`,
        color: THEME.textPrimary,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(nameText);

    const descText = this.add
      .text(x, y + 14 * sf, config.description, {
        fontSize: `${Math.round(10 * sf)}px`,
        color: THEME.textSecondary,
        align: 'center',
        wordWrap: { width: w - 14 * sf },
      })
      .setOrigin(0.5, 0.5);
    this.stepContainer.add(descText);

    const checkText = this.add
      .text(x, y + h / 2 - 12 * sf, isSelected ? '✓' : '', {
        fontSize: `${Math.round(12 * sf)}px`,
        color: THEME.borderActiveText,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(checkText);

    const objects = [bg, colorDot, nameText, descText, checkText];

    bg.setInteractive({ useHandCursor: true });

    const applyScale = (scale: number) => {
      objects.forEach((obj) => obj.setScale(scale));
    };

    if (isSelected) applyScale(1.05);

    bg.on('pointerover', () => {
      if (!isSelected) applyScale(1.05);
      bg.setStrokeStyle(3, THEME.borderActive);
    });

    bg.on('pointerout', () => {
      if (!isSelected) applyScale(1.0);
      bg.setStrokeStyle(3, isSelected ? THEME.borderActive : THEME.border);
    });

    bg.on('pointerup', () => {
      this.selectedMapId = mapId;
      this.showStep('select');
    });
  }

  // ============================================================
  // 游戏启动
  // ============================================================

  private startNewGame(): void {
    const difficulty = this.selectedDifficulty ?? 'normal';
    const mapId = this.selectedMapId ?? 'crystal_grassland';

    this.scene.start('GameScene', {
      difficulty,
      mapId,
      loadSave: false,
    });
  }

  private continueSave(): void {
    const saveData = SaveManager.loadGameProgress();

    const difficulty = saveData?.currentDifficulty ?? 'normal';
    const mapId = saveData?.currentMapId ?? 'crystal_grassland';

    this.scene.start('GameScene', {
      difficulty,
      mapId,
      loadSave: true,
    });
  }

  shutdown(): void {
    if (this.scaleHandler) {
      this.scale.off('resize', this.scaleHandler);
    }
  }
}
