import * as Phaser from 'phaser';
import { ELEMENTS, ELEMENT_ORDER } from '../config/elements';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../config/difficulty';
import { SaveManager } from '../systems/SaveManager';
import { AudioManager } from '../systems/AudioManager';
import type { DifficultyLevel } from '../types';

// ============================================================
// 主菜单场景 — 简化选择
// 步骤1: 主菜单 (新游戏 / 继续存档 / 设置)
// 步骤2: 难度选择（地图随机分配，游戏内每N波随机切换）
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
  private stepContainer!: Phaser.GameObjects.Container;
  private titleText?: Phaser.GameObjects.Text;
  private scaleHandler!: () => void;
  private audioManager!: AudioManager;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // 音频管理器 — 播放菜单 BGM
    this.audioManager = new AudioManager(this);
    this.audioManager.playBGM('bgm_menu');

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

    // 清除所有旧内容
    this.stepContainer.removeAll(true);

    // 清除旧的背景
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
    if (minDim < 360) return 0.7;
    if (minDim < 480) return 0.8;
    if (minDim < 720) return 0.9;
    return 1.0;
  }

  /**
   * 获取安全底部 Y 坐标 — 考虑移动端浏览器地址栏/工具栏遮挡
   * 使用短边的比例作为安全边距，确保按钮不被浏览器UI遮挡
   */
  private getSafeBottom(): number {
    const { width, height } = this.scale;
    const shortSide = Math.min(width, height);
    // 安全底部边距 = 短边的12%（覆盖大多数浏览器工具栏高度+状态栏）
    const safeMargin = Math.round(shortSide * 0.12);
    return height - safeMargin;
  }

  /**
   * 计算主菜单的垂直布局参数 — 根据屏幕高度自适应
   * 确保所有元素（标题、图标、按钮、版权文字）都在屏幕内
   */
  private getMainLayout(): {
    titleY: number; subtitleY: number; iconY: number;
    btnStartY: number; btnSpacing: number; footerY: number;
  } {
    const { height } = this.scale;
    const sf = this.getScaleFactor();

    // 按钮区域高度（3个按钮 + 间距）
    const btnHeight = Math.round(46 * sf); // 单个按钮高度（含padding）
    const btnGap = Math.round(18 * sf);   // 按钮间距
    const btnTotalH = btnHeight * 3 + btnGap * 2;
    const footerH = Math.round(24 * sf);   // 底部版权区域

    // 自上而下分配空间
    const titleY = Math.round(height * 0.10);
    const subtitleY = titleY + Math.round(45 * sf);
    const iconY = Math.round(height * 0.26);

    // 按钮区域：从图标下方开始，确保按钮区域在安全底部之上
    const safeBottom = this.getSafeBottom();
    const btnStartDefault = iconY + Math.round(55 * sf);

    // 如果按钮区域超出安全底部，向上压缩起始位置
    let btnStartY = btnStartDefault;
    if (btnStartY + btnTotalH > safeBottom - Math.round(10 * sf)) {
      btnStartY = safeBottom - btnTotalH - Math.round(10 * sf);
    }

    // 确保不会和图标重叠
    const minStartY = iconY + Math.round(40 * sf);
    if (btnStartY < minStartY) btnStartY = minStartY;

    return {
      titleY,
      subtitleY,
      iconY,
      btnStartY,
      btnSpacing: btnHeight + btnGap,
      footerY: safeBottom - Math.round(4 * sf),
    };
  }

  // ============================================================
  // 步骤1: 主菜单
  // ============================================================

  private buildMainMenu(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const sf = this.getScaleFactor();
    const layout = this.getMainLayout();

    this.titleText = this.add
      .text(cx, layout.titleY, '元素精灵', {
        fontSize: `${Math.round(52 * sf)}px`,
        color: THEME.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(this.titleText);

    const subtitle = this.add
      .text(cx, layout.subtitleY, '魔法射击', {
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

    const iconY = layout.iconY;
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

    const btnY = layout.btnStartY;
    const btnSpacing = layout.btnSpacing;

    this.createMenuButton(cx, btnY, '新游戏', true, () => {
      this.selectedDifficulty = null;
      this.showStep('select');
    });

    this.createMenuButton(cx, btnY + btnSpacing, '继续存档', hasSave, () => {
      this.continueSave();
    });

    this.createMenuButton(cx, btnY + btnSpacing * 2, '设置', true, () => {
      this.scene.start('SettingsScene');
    });

    this.add
      .text(cx, layout.footerY, '原创作品 · 仅供学习交流', {
        fontSize: `${Math.round(12 * sf)}px`,
        color: THEME.textMuted,
      })
      .setOrigin(0.5);
  }

  // ============================================================
  // 步骤2: 难度选择页
  // ============================================================

  private buildSelectPage(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const sf = this.getScaleFactor();

    // ── 顶部标题 ────────────────────────────
    const titleY = Math.max(height * 0.08, 30);
    const title = this.add
      .text(cx, titleY, '选择难度', {
        fontSize: `${Math.round(28 * sf)}px`,
        color: THEME.accent,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.stepContainer.add(title);

    const hint = this.add
      .text(cx, titleY + Math.round(32 * sf), '地图将随机分配，游戏中每数波随机切换', {
        fontSize: `${Math.round(13 * sf)}px`,
        color: THEME.textSecondary,
      })
      .setOrigin(0.5);
    this.stepContainer.add(hint);

    // ── 难度卡片 (2x2网格) ──────────────────
    const dCardW = Math.min(160, (width - 40) / 2 - 10) * sf;
    const dCardH = 100 * sf;
    const dGap = 12 * sf;
    // 卡片网格区域：从标题下方到按钮上方
    const gridStartY = titleY + Math.round(58 * sf);
    const gridEndY = this.getSafeBottom() - Math.round(160 * sf); // 底部两个按钮+间距+缓冲留空间
    const gridH = gridEndY - gridStartY;
    // 2行卡片 + 1间距
    const rowH = (gridH - dGap) / 2;
    // 如果计算出的卡片高度太小，压缩间距
    const actualCardH = Math.min(dCardH, rowH);

    DIFFICULTY_ORDER.forEach((level, i) => {
      const config = DIFFICULTIES[level];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = cx + (col === 0 ? -(dCardW / 2 + dGap / 2) : dCardW / 2 + dGap / 2);
      const y = gridStartY + row * (actualCardH + dGap) + actualCardH / 2;
      this.createDifficultyCard(x, y, dCardW, actualCardH, config, level, sf);
    });

    // ── 底部按钮 — 垂直排列，避免被浏览器工具栏遮挡 ───
    const btnHeight = Math.round(46 * sf); // 按钮高度（含padding）
    const btnGap = Math.round(12 * sf);
    // 从安全底部往上排列：返回在最下，开始游戏在上方
    const safeBottom = this.getSafeBottom();
    const btnReturnY = safeBottom - Math.round(btnHeight / 2);
    const btnStartY = btnReturnY - btnHeight - btnGap;

    this.createMenuButton(cx, btnReturnY, '返回', true, () => {
      this.showStep('main');
    });

    const startBtn = this.createMenuButton(
      cx,
      btnStartY,
      '开始游戏',
      this.selectedDifficulty !== null,
      () => {
        this.startNewGame();
      },
    );
    if (this.selectedDifficulty === null) {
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
        this.audioManager.playClick();
        onClick();
      });
    }

    return btn;
  }

  // ============================================================
  // UI: 难度卡片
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
      this.audioManager.playClick();
      this.showStep('select');
    });
  }

  // ============================================================
  // 游戏启动
  // ============================================================

  private startNewGame(): void {
    const difficulty = this.selectedDifficulty ?? 'normal';

    this.scene.start('GameScene', {
      difficulty,
      mapId: null, // null = 随机选择
      loadSave: false,
    });
  }

  private continueSave(): void {
    const saveData = SaveManager.loadGameProgress();

    const difficulty = saveData?.currentDifficulty ?? 'normal';

    this.scene.start('GameScene', {
      difficulty,
      mapId: null, // 随机选择
      loadSave: true,
    });
  }

  shutdown(): void {
    if (this.scaleHandler) {
      this.scale.off('resize', this.scaleHandler);
    }
    if (this.audioManager) {
      this.audioManager.destroy();
    }
  }
}
