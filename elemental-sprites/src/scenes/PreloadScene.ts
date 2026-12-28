import * as Phaser from 'phaser';
import { TextureGenerator } from '../utils/TextureGenerator';

/**
 * 预加载场景 — 生成所有纹理资源
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  create(): void {
    // 显示加载文本
    const { width, height } = this.scale;
    const loadingText = this.add
      .text(width / 2, height / 2, '加载中...', {
        fontSize: '24px',
        color: '#8a7cf0',
      })
      .setOrigin(0.5);

    // 生成所有纹理
    TextureGenerator.generateAll(this);

    loadingText.destroy();

    // 进入主菜单
    this.scene.start('MenuScene');
  }
}
