import * as Phaser from 'phaser';
import type { Player } from '../objects/Player';
import { ELEMENTS, ELEMENT_ORDER } from '../config/elements';

/**
 * HUD 管理器 — 显示生命/魔力/元素/波次/经验等
 */
export class HUDManager {
  private scene: Phaser.Scene;
  private player: Player;

  // HUD 元素
  private hpBar!: Phaser.GameObjects.Graphics;
  private manaBar!: Phaser.GameObjects.Graphics;
  private expBar!: Phaser.GameObjects.Graphics;
  private elementIcons: Phaser.GameObjects.Image[] = [];
  private elementIndicator!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private killText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, player: Player) {
    this.scene = scene;
    this.player = player;
    this.createHUD();
  }

  private createHUD(): void {
    const { width, height } = this.scene.scale;

    // 生命条
    this.hpBar = this.scene.add.graphics().setDepth(30);
    this.hpBar.setScrollFactor(0);

    // 魔力条
    this.manaBar = this.scene.add.graphics().setDepth(30);
    this.manaBar.setScrollFactor(0);

    // 经验条
    this.expBar = this.scene.add.graphics().setDepth(30);
    this.expBar.setScrollFactor(0);

    // 元素指示器
    this.elementIndicator = this.scene.add
      .text(width / 2, 25, '火', {
        fontSize: '20px',
        color: '#ff6b3d',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(31)
      .setScrollFactor(0);

    // 波次显示
    this.waveText = this.scene.add
      .text(width - 10, 10, '波次 1', {
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(1, 0)
      .setDepth(31)
      .setScrollFactor(0);

    // 击杀数
    this.killText = this.scene.add
      .text(width - 10, 35, '击杀 0', {
        fontSize: '14px',
        color: '#aaaaaa',
      })
      .setOrigin(1, 0)
      .setDepth(31)
      .setScrollFactor(0);

    // 计时器
    this.timerText = this.scene.add
      .text(width - 10, 55, '', {
        fontSize: '14px',
        color: '#888888',
      })
      .setOrigin(1, 0)
      .setDepth(31)
      .setScrollFactor(0);

    // 等级
    this.levelText = this.scene.add
      .text(10, 50, 'Lv.1', {
        fontSize: '14px',
        color: '#ddccff',
      })
      .setDepth(31)
      .setScrollFactor(0);

    // 元素切换图标
    const iconY = height - 30;
    const iconSpacing = 40;
    const iconStartX = width / 2 - ((ELEMENT_ORDER.length - 1) * iconSpacing) / 2;

    ELEMENT_ORDER.forEach((elementKey, i) => {
      const el = ELEMENTS[elementKey];
      const icon = this.scene.add
        .image(iconStartX + i * iconSpacing, iconY, `projectile_${elementKey}`)
        .setScale(0.8)
        .setDepth(31)
        .setScrollFactor(0)
        .setAlpha(0.4);
      icon.setTint(el.color);
      this.elementIcons.push(icon);

      // 数字键提示
      this.scene.add
        .text(iconStartX + i * iconSpacing, iconY + 18, `${i + 1}`, {
          fontSize: '10px',
          color: '#666666',
        })
        .setOrigin(0.5)
        .setDepth(31)
        .setScrollFactor(0);
    });
  }

  /** 更新 HUD */
  update(wave: number, kills: number, remainingTime: number): void {
    const { width } = this.scene.scale;
    const stats = this.player.stats;

    // 生命条
    this.hpBar.clear();
    const hpRatio = stats.hp / stats.maxHp;
    this.hpBar.fillStyle(0x000000, 0.5);
    this.hpBar.fillRoundedRect(9, 9, 202, 17, 4);
    this.hpBar.fillStyle(0xff4466, 1);
    this.hpBar.fillRoundedRect(10, 10, 200 * hpRatio, 15, 3);
    this.hpBar.fillStyle(0xffffff, 0.3);
    this.hpBar.fillRoundedRect(10, 10, 200 * hpRatio, 6, 3);

    // 魔力条
    this.manaBar.clear();
    const manaRatio = stats.mana / stats.maxMana;
    this.manaBar.fillStyle(0x000000, 0.5);
    this.manaBar.fillRoundedRect(9, 29, 202, 12, 3);
    this.manaBar.fillStyle(0x4488ff, 1);
    this.manaBar.fillRoundedRect(10, 30, 200 * manaRatio, 10, 2);

    // 经验条
    this.expBar.clear();
    const expRatio = stats.exp / stats.expToNext;
    this.expBar.fillStyle(0x000000, 0.3);
    this.expBar.fillRect(0, 0, width, 3);
    this.expBar.fillStyle(0x8a7cf0, 1);
    this.expBar.fillRect(0, 0, width * expRatio, 3);

    // 文本
    this.elementIndicator.setText(ELEMENTS[stats.currentElement].name);
    this.elementIndicator.setColor('#' + ELEMENTS[stats.currentElement].color.toString(16).padStart(6, '0'));
    this.waveText.setText(`波次 ${wave}`);
    this.killText.setText(`击杀 ${kills}`);
    this.levelText.setText(`Lv.${stats.level}`);

    const seconds = Math.ceil(remainingTime / 1000);
    this.timerText.setText(seconds > 0 ? `${seconds}s` : '');

    // 高亮当前元素
    this.elementIcons.forEach((icon, i) => {
      const isActive = ELEMENT_ORDER[i] === stats.currentElement;
      icon.setAlpha(isActive ? 1 : 0.4);
      icon.setScale(isActive ? 1.1 : 0.8);
    });
  }

  /** 销毁 */
  destroy(): void {
    this.hpBar.destroy();
    this.manaBar.destroy();
    this.expBar.destroy();
    this.elementIndicator.destroy();
    this.waveText.destroy();
    this.killText.destroy();
    this.levelText.destroy();
    this.timerText.destroy();
    this.elementIcons.forEach((icon) => icon.destroy());
  }
}
