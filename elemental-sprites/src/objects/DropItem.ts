import * as Phaser from 'phaser';
import type { DropConfig } from '../types';

/**
 * 掉落物对象
 */
export class DropItem {
  scene: Phaser.Scene;
  sprite: Phaser.GameObjects.Image;
  config: DropConfig;
  alive: boolean;
  collected: boolean;
  private floatTween: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.config = {} as DropConfig;
    this.alive = false;
    this.collected = false;

    this.sprite = scene.add.image(0, 0, 'drop_mana_crystal');
    this.sprite.setVisible(false);
    this.sprite.setDepth(4);

    scene.physics.add.existing(this.sprite);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  get radius(): number {
    return this.config.radius || 8;
  }

  /** 生成掉落物 */
  spawn(x: number, y: number, config: DropConfig): void {
    this.config = config;
    this.alive = true;
    this.collected = false;

    // 清除旧的浮动 tween，防止对象池复用时多个 tween 叠加导致满屏飞动
    this.killFloatTween();

    const textureKey = `drop_${config.id}`;
    this.sprite
      .setTexture(textureKey)
      .setPosition(x, y)
      .setVisible(true)
      .setActive(true)
      .setAlpha(1);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setCircle(this.radius, 0, 0);
    body.setVelocity(0, 0);

    // 浮动动画 — 保存引用以便停用时清除
    this.floatTween = this.scene.tweens.add({
      targets: this.sprite,
      y: y - 5,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** 被吸引 */
  attractTo(targetX: number, targetY: number, speed: number): void {
    const dx = targetX - this.sprite.x;
    const dy = targetY - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 0) {
      const body = this.sprite.body as Phaser.Physics.Arcade.Body;
      body.setVelocity((dx / dist) * speed, (dy / dist) * speed);
    }
  }

  /** 停用 */
  deactivate(): void {
    this.alive = false;
    this.killFloatTween();
    this.sprite.setVisible(false).setActive(false);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setVelocity(0, 0);
    this.sprite.clearTint();
  }

  /** 销毁 */
  destroy(): void {
    this.killFloatTween();
    this.sprite.destroy();
  }

  /** 清除浮动 tween */
  private killFloatTween(): void {
    if (this.floatTween) {
      this.floatTween.stop();
      this.floatTween.remove();
      this.floatTween = null;
    }
  }
}
