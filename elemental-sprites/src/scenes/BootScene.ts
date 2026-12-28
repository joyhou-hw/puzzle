import * as Phaser from 'phaser';

/**
 * 启动场景 — 初始化基础配置
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // 设置缩放
    this.scale.scaleMode = Phaser.Scale.RESIZE;
    this.scale.autoCenter = Phaser.Scale.CENTER_BOTH;
  }

  create(): void {
    // 程序生成纹理在此场景完成
    this.scene.start('PreloadScene');
  }
}
