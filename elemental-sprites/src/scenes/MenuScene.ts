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

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    this.add.rectangle(0, 0, width, height, THEME.bg).setOrigin(0);
    this.add
      .tileSprite(0, 0, width, height, 'bg_tile')
      .setOrigin(0)
      .setAlpha(0.12);

    this.stepContainer = this.add.container(0, 0);
    this.showStep('main');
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

  // ============================================================
  // 步骤1: 主菜单
  // ============================================================

  private buildMainMenu(): void {
    const { width, height } = this.scale;
    const cx = width / 2;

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

      this.tweens.add({
        targets: icon,
        y: iconY - 6,
        duration: 1500 + i * 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    const hasSave = SaveManager.loadGameProgress() !== null;

    const btnY = height * 0.52;
    const btnSpacing = 70;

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
        fontSize: '12px',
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

    // ── 顶部标题 ────────────────────────────
    this.add
      .text(cx, height * 0.06, '选择难度和地图', {
        fontSize: '32px',
        color: THEME.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // ── 难度选择区 (上半部分) ──────────────────
    this.add
      .text(cx, height * 0.13, '难度', {
        fontSize: '18px',
        color: THEME.textSecondary,
      })
      .setOrigin(0.5);

    // 4个难度卡片横排
    const dCardW = 140;
    const dCardH = 90;
    const dGap = 16;
    const dTotalW = DIFFICULTY_ORDER.length * dCardW + (DIFFICULTY_ORDER.length - 1) * dGap;
    const dStartX = cx - dTotalW / 2;
    const dCardY = height * 0.22;

    DIFFICULTY_ORDER.forEach((level, i) => {
      const config = DIFFICULTIES[level];
      const x = dStartX + i * (dCardW + dGap) + dCardW / 2;
      this.createDifficultyCard(x, dCardY, dCardW, dCardH, config, level);
    });

    // ── 地图选择区 (下半部分) ──────────────────
    this.add
      .text(cx, height * 0.38, '地图', {
        fontSize: '18px',
        color: THEME.textSecondary,
      })
      .setOrigin(0.5);

    // 7张地图卡片，2行(4+3)
    const mCardW = 130;
    const mCardH = 100;
    const mGapX = 14;
    const mGapY = 14;

    const row1Count = 4;
    const row1TotalW = row1Count * mCardW + (row1Count - 1) * mGapX;
    const row1StartX = cx - row1TotalW / 2;
    const row1Y = height * 0.46;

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

      this.createMapCard(x, y, mCardW, mCardH, config, mapId);
    });

    // ── 底部按钮 ──────────────────────────────
    const btnY = height * 0.9;

    this.createMenuButton(cx - 110, btnY, '返回', true, () => {
      this.showStep('main');
    });

    const startBtn = this.createMenuButton(cx + 110, btnY, '开始游戏', this.selectedDifficulty !== null && this.selectedMapId !== null, () => {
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
  // UI: 难度卡片 (精简版)
  // ============================================================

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
      .rectangle(x, y - h / 2 + 5, w - 12, 4, Phaser.Display.Color.HexStringToColor(config.color).color)
      .setOrigin(0.5);

    // 难度名称
    const nameText = this.add
      .text(x, y - 12, config.name, {
        fontSize: '24px',
        color: config.color,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // 简短描述 (一行)
    const shortDesc: Record<DifficultyLevel, string> = {
      easy: '自动升级 · 自动复活',
      normal: '自动升级 · 自动复活',
      hard: '手动升级 · 自动复活',
      expert: '手动升级 · 掉装备',
    };

    const descText = this.add
      .text(x, y + 18, shortDesc[level], {
        fontSize: '12px',
        color: THEME.textSecondary,
        align: 'center',
      })
      .setOrigin(0.5);

    // 选中标记
    const checkText = this.add
      .text(x, y + h / 2 - 14, isSelected ? '✓' : '', {
        fontSize: '16px',
        color: THEME.borderActiveText,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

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
  ): void {
    const isSelected = this.selectedMapId === mapId;

    // 卡片背景
    const bg = this.add
      .rectangle(x, y, w, h, THEME.card, 1)
      .setStrokeStyle(3, isSelected ? THEME.borderActive : THEME.border);

    // 粒子颜色标识
    const colorDot = this.add
      .circle(x, y - h / 2 + 16, 7, config.particleColor)
      .setStrokeStyle(2, 0xffffff);

    // 地图名称
    const nameText = this.add
      .text(x, y - 2, config.name, {
        fontSize: '16px',
        color: THEME.textPrimary,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    // 简短描述
    const descText = this.add
      .text(x, y + 18, config.description, {
        fontSize: '11px',
        color: THEME.textSecondary,
        align: 'center',
        wordWrap: { width: w - 14 },
      })
      .setOrigin(0.5, 0.5);

    // 选中标记
    const checkText = this.add
      .text(x, y + h / 2 - 12, isSelected ? '✓' : '', {
        fontSize: '14px',
        color: THEME.borderActiveText,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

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
}
