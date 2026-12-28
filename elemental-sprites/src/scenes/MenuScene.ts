import * as Phaser from 'phaser';
import { ELEMENTS, ELEMENT_ORDER } from '../config/elements';

/**
 * 主菜单场景
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // 背景图块
    this.add.tileSprite(0, 0, width, height, 'bg_tile').setOrigin(0).setAlpha(0.5);

    // 标题
    const title = this.add
      .text(width / 2, height * 0.25, '元素精灵', {
        fontSize: '48px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.25 + 50, '魔法射击', {
        fontSize: '28px',
        color: '#aa9aff',
      })
      .setOrigin(0.5);

    // 元素图标预览
    const iconY = height * 0.42;
    const iconSpacing = 60;
    const iconStartX = width / 2 - ((ELEMENT_ORDER.length - 1) * iconSpacing) / 2;

    ELEMENT_ORDER.forEach((elementKey, i) => {
      const el = ELEMENTS[elementKey];
      const icon = this.add.image(
        iconStartX + i * iconSpacing,
        iconY,
        'projectile_fire', // 使用已有纹理
      );
      icon.setTint(el.color);
      icon.setScale(0.8);

      this.add
        .text(iconStartX + i * iconSpacing, iconY + 35, el.name, {
          fontSize: '14px',
          color: '#cccccc',
        })
          .setOrigin(0.5);

      // 浮动动画
      this.tweens.add({
        targets: icon,
        y: iconY - 8,
        duration: 1500 + i * 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    // 开始按钮
    const startBtn = this.add
      .text(width / 2, height * 0.6, '开始游戏', {
        fontSize: '32px',
        color: '#ffffff',
        backgroundColor: '#6a5acd',
        padding: { x: 30, y: 12 },
      })
      .setOrigin(0.5);

    startBtn.setInteractive({ useHandCursor: true });
    startBtn.on('pointerover', () => {
      startBtn.setStyle({ backgroundColor: '#7a6add' });
    });
    startBtn.on('pointerout', () => {
      startBtn.setStyle({ backgroundColor: '#6a5acd' });
    });
    startBtn.on('pointerdown', () => {
      this.scene.start('GameScene');
    });

    // 设置按钮
    const settingsBtn = this.add
      .text(width / 2, height * 0.72, '设置', {
        fontSize: '20px',
        color: '#888888',
      })
      .setOrigin(0.5);

    settingsBtn.setInteractive({ useHandCursor: true });
    settingsBtn.on('pointerover', () => {
      settingsBtn.setStyle({ color: '#aaaaaa' });
    });
    settingsBtn.on('pointerout', () => {
      settingsBtn.setStyle({ color: '#888888' });
    });
    settingsBtn.on('pointerdown', () => {
      this.scene.start('SettingsScene');
    });

    // 版权声明
    this.add
      .text(width / 2, height - 30, '原创作品 · 仅供学习交流', {
        fontSize: '12px',
        color: '#555555',
      })
      .setOrigin(0.5);

    // 标题闪烁动画
    this.tweens.add({
      targets: title,
      alpha: 0.7,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
