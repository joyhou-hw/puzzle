import * as Phaser from 'phaser';

/**
 * 飘字对象 — 显示伤害/治疗/经验数字
 */
export class FloatingText {
  scene: Phaser.Scene;
  text: Phaser.GameObjects.Text;
  alive: boolean;
  private vy: number;
  private life: number;
  private maxLife: number;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.alive = false;
    this.vy = -50;
    this.life = 0;
    this.maxLife = 800;

    this.text = scene.add.text(0, 0, '', {
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold',
    });
    this.text.setOrigin(0.5);
    this.text.setVisible(false);
    this.text.setDepth(20);
  }

  /** 显示飘字 */
  show(x: number, y: number, content: string, color = '#ffffff'): void {
    this.alive = true;
    this.life = 0;
    this.vy = -60;
    this.text
      .setText(content)
      .setPosition(x, y)
      .setColor(color)
      .setVisible(true)
      .setAlpha(1);
  }

  /** 更新 */
  update(delta: number): void {
    if (!this.alive) return;

    this.life += delta;
    if (this.life >= this.maxLife) {
      this.deactivate();
      return;
    }

    // 上浮
    this.text.y += (this.vy * delta) / 1000;
    this.vy *= 0.95;

    // 渐隐
    const alpha = 1 - this.life / this.maxLife;
    this.text.setAlpha(alpha);
  }

  /** 停用 */
  deactivate(): void {
    this.alive = false;
    this.text.setVisible(false);
  }

  /** 销毁 */
  destroy(): void {
    this.text.destroy();
  }
}
