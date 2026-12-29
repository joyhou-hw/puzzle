import * as Phaser from 'phaser';
import type { Player } from '../objects/Player';
import { ELEMENTS, ELEMENT_ORDER } from '../config/elements';
import type { BulletTypeConfig } from '../config/bullet-types';

/**
 * HUD 管理器 — 紧凑型左上角面板
 * 合并显示: 生命/魔力/等级/波次/击杀/元素/子弹类型/护盾
 * 底部保留元素切换图标
 */
export class HUDManager {
  private scene: Phaser.Scene;
  private player: Player;

  // 左上角紧凑面板容器
  private panel!: Phaser.GameObjects.Graphics;
  private hpBar!: Phaser.GameObjects.Graphics;
  private manaBar!: Phaser.GameObjects.Graphics;
  private expBar!: Phaser.GameObjects.Graphics;
  private shieldBar!: Phaser.GameObjects.Graphics;

  // 文本
  private levelText!: Phaser.GameObjects.Text;
  private waveKillText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private elementText!: Phaser.GameObjects.Text;
  private bulletTypeText!: Phaser.GameObjects.Text;
  private shieldText!: Phaser.GameObjects.Text;

  // 元素图标
  private elementIcons: Phaser.GameObjects.Image[] = [];

  // 当前状态
  private currentBulletType: BulletTypeConfig | null = null;
  private hasShield = false;

  constructor(scene: Phaser.Scene, player: Player) {
    this.scene = scene;
    this.player = player;
    this.createHUD();
  }

  private createHUD(): void {
    const { width, height } = this.scene.scale;

    // 左上角面板背景
    this.panel = this.scene.add.graphics().setDepth(30);
    this.panel.setScrollFactor(0);

    // 状态条
    this.hpBar = this.scene.add.graphics().setDepth(31).setScrollFactor(0);
    this.manaBar = this.scene.add.graphics().setDepth(31).setScrollFactor(0);
    this.expBar = this.scene.add.graphics().setDepth(31).setScrollFactor(0);
    this.shieldBar = this.scene.add.graphics().setDepth(31).setScrollFactor(0);

    // 等级 + 元素
    this.levelText = this.scene.add
      .text(12, 4, 'Lv.1', {
        fontSize: '13px',
        color: '#ddccff',
        fontStyle: 'bold',
      })
      .setDepth(32)
      .setScrollFactor(0);

    this.elementText = this.scene.add
      .text(60, 4, '火', {
        fontSize: '13px',
        color: '#ff6b3d',
        fontStyle: 'bold',
      })
      .setDepth(32)
      .setScrollFactor(0);

    // 波次/击杀
    this.waveKillText = this.scene.add
      .text(12, 68, '波次 1  击杀 0', {
        fontSize: '11px',
        color: '#aaaaaa',
      })
      .setDepth(32)
      .setScrollFactor(0);

    // 计时器
    this.timerText = this.scene.add
      .text(12, 82, '', {
        fontSize: '11px',
        color: '#888888',
      })
      .setDepth(32)
      .setScrollFactor(0);

    // 子弹类型
    this.bulletTypeText = this.scene.add
      .text(12, 96, '子弹: 普通', {
        fontSize: '11px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setDepth(32)
      .setScrollFactor(0);

    // 护盾
    this.shieldText = this.scene.add
      .text(12, 110, '', {
        fontSize: '11px',
        color: '#44ddff',
        fontStyle: 'bold',
      })
      .setDepth(32)
      .setScrollFactor(0);

    // 底部元素切换图标
    this.createElementIcons(width, height);

    // 绘制面板背景
    this.drawPanel();
  }

  /** 绘制左上角面板背景 */
  private drawPanel(): void {
    this.panel.clear();
    const panelW = 180;
    const panelH = 126;
    this.panel.fillStyle(0x000000, 0.5);
    this.panel.fillRoundedRect(4, 0, panelW, panelH, 6);
    this.panel.lineStyle(1, 0x6a5acd, 0.3);
    this.panel.strokeRoundedRect(4, 0, panelW, panelH, 6);
  }

  /** 创建底部元素图标 */
  private createElementIcons(width: number, height: number): void {
    const iconY = height - 24;
    const iconSpacing = 36;
    const iconStartX = width / 2 - ((ELEMENT_ORDER.length - 1) * iconSpacing) / 2;

    ELEMENT_ORDER.forEach((elementKey, i) => {
      const el = ELEMENTS[elementKey];
      const icon = this.scene.add
        .image(iconStartX + i * iconSpacing, iconY, `projectile_${elementKey}`)
        .setScale(0.7)
        .setDepth(31)
        .setScrollFactor(0)
        .setAlpha(0.4);
      icon.setTint(el.color);
      this.elementIcons.push(icon);

      this.scene.add
        .text(iconStartX + i * iconSpacing, iconY + 16, `${i + 1}`, {
          fontSize: '9px',
          color: '#666666',
        })
        .setOrigin(0.5)
        .setDepth(31)
        .setScrollFactor(0);
    });
  }

  /** 更新 HUD */
  update(
    wave: number,
    kills: number,
    remainingTime: number,
    bulletType?: BulletTypeConfig,
    shieldAmount?: number,
    shieldMax?: number,
  ): void {
    const stats = this.player.stats;

    // 生命条
    this.hpBar.clear();
    const hpRatio = stats.hp / stats.maxHp;
    this.hpBar.fillStyle(0x000000, 0.5);
    this.hpBar.fillRoundedRect(11, 19, 168, 12, 3);
    this.hpBar.fillStyle(0xff4466, 1);
    this.hpBar.fillRoundedRect(12, 20, 166 * hpRatio, 10, 2);
    this.hpBar.fillStyle(0xffffff, 0.3);
    this.hpBar.fillRoundedRect(12, 20, 166 * hpRatio, 4, 2);

    // 魔力条
    this.manaBar.clear();
    const manaRatio = stats.mana / stats.maxMana;
    this.manaBar.fillStyle(0x000000, 0.5);
    this.manaBar.fillRoundedRect(11, 33, 168, 8, 2);
    this.manaBar.fillStyle(0x4488ff, 1);
    this.manaBar.fillRoundedRect(12, 34, 166 * manaRatio, 6, 2);

    // 经验条
    this.expBar.clear();
    const expRatio = stats.exp / stats.expToNext;
    this.expBar.fillStyle(0x000000, 0.3);
    this.expBar.fillRoundedRect(11, 44, 168, 4, 2);
    this.expBar.fillStyle(0x8a7cf0, 1);
    this.expBar.fillRoundedRect(12, 45, 166 * expRatio, 2, 1);

    // 护盾条
    this.shieldBar.clear();
    if (shieldAmount && shieldAmount > 0 && shieldMax && shieldMax > 0) {
      this.hasShield = true;
      const shieldRatio = shieldAmount / shieldMax;
      this.shieldBar.fillStyle(0x000000, 0.3);
      this.shieldBar.fillRoundedRect(11, 52, 168, 4, 2);
      this.shieldBar.fillStyle(0x44ddff, 0.9);
      this.shieldBar.fillRoundedRect(12, 53, 166 * shieldRatio, 2, 1);
    } else {
      this.hasShield = false;
    }

    // 文本更新
    const elementName = ELEMENTS[stats.currentElement].name;
    const elementColor = '#' + ELEMENTS[stats.currentElement].color.toString(16).padStart(6, '0');
    this.elementText.setText(elementName);
    this.elementText.setColor(elementColor);
    this.levelText.setText(`Lv.${stats.level}`);
    this.waveKillText.setText(`波次 ${wave}  击杀 ${kills}`);

    const seconds = Math.ceil(remainingTime / 1000);
    this.timerText.setText(seconds > 0 ? `下波 ${seconds}s` : '');

    // 子弹类型
    if (bulletType) {
      const bulletColor = '#' + bulletType.color.toString(16).padStart(6, '0');
      this.bulletTypeText.setText(`子弹: ${bulletType.name}`);
      this.bulletTypeText.setColor(bulletColor);
      this.currentBulletType = bulletType;
    }

    // 护盾文本
    if (this.hasShield && shieldAmount && shieldMax) {
      this.shieldText.setText(`护盾 ${Math.ceil(shieldAmount)}/${Math.ceil(shieldMax)}`);
      this.shieldText.setAlpha(1);
    } else {
      this.shieldText.setAlpha(0);
    }

    // 高亮当前元素
    this.elementIcons.forEach((icon, i) => {
      const isActive = ELEMENT_ORDER[i] === stats.currentElement;
      icon.setAlpha(isActive ? 1 : 0.4);
      icon.setScale(isActive ? 1.0 : 0.7);
    });
  }

  /** 重置HUD尺寸（屏幕变化时） */
  resize(): void {
    const { width, height } = this.scene.scale;
    // 重新创建元素图标
    this.elementIcons.forEach((icon) => icon.destroy());
    this.elementIcons = [];
    this.createElementIcons(width, height);
    this.drawPanel();
  }

  /** 销毁 */
  destroy(): void {
    this.panel.destroy();
    this.hpBar.destroy();
    this.manaBar.destroy();
    this.expBar.destroy();
    this.shieldBar.destroy();
    this.levelText.destroy();
    this.waveKillText.destroy();
    this.timerText.destroy();
    this.elementText.destroy();
    this.bulletTypeText.destroy();
    this.shieldText.destroy();
    this.elementIcons.forEach((icon) => icon.destroy());
  }
}
