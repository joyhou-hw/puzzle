import * as Phaser from 'phaser';
import type { SpellConfig, ElementType } from '../types';
import { ELEMENTS } from '../config/elements';
import type { Enemy } from './Enemy';

/**
 * 法术弹道对象
 */
export class Projectile {
  scene: Phaser.Scene;
  sprite: Phaser.GameObjects.Image;
  config: SpellConfig;
  element: ElementType;
  damage: number;
  pierceRemaining: number;
  alive: boolean;
  private trail: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private hitSet: Set<Enemy> = new Set(); // 已命中的敌人（穿透用）

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.config = {} as SpellConfig;
    this.element = 'fire';
    this.damage = 0;
    this.pierceRemaining = 0;
    this.alive = false;

    this.sprite = scene.add.image(0, 0, 'projectile_fire');
    this.sprite.setVisible(false);
    this.sprite.setDepth(7);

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
    return this.config.projectileRadius || 10;
  }

  /** 发射弹道 */
  fire(
    x: number,
    y: number,
    angle: number,
    config: SpellConfig,
    damage: number,
    pierce: number,
  ): void {
    this.config = config;
    this.element = config.element;
    this.damage = damage;
    this.pierceRemaining = pierce;
    this.alive = true;
    this.hitSet.clear();

    this.sprite
      .setTexture(config.texture)
      .setPosition(x, y)
      .setVisible(true)
      .setActive(true)
      .setAngle(Phaser.Math.RadToDeg(angle))
      .setTint(ELEMENTS[config.element].color);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setCircle(this.radius, 0, 0);
    const vx = Math.cos(angle) * config.speed;
    const vy = Math.sin(angle) * config.speed;
    body.setVelocity(vx, vy);

    // 拖尾粒子
    if (config.speed > 0) {
      this.trail = this.scene.add.particles(this.sprite.x, this.sprite.y, config.texture, {
        speed: 20,
        lifespan: 200,
        scale: { start: 0.4, end: 0 },
        alpha: { start: 0.6, end: 0 },
        blendMode: 'ADD',
        tint: ELEMENTS[config.element].color,
        follow: this.sprite,
      });
      this.trail.setDepth(6);
    }
  }

  /** 检查是否已命中某敌人 */
  hasHit(enemy: Enemy): boolean {
    return this.hitSet.has(enemy);
  }

  /** 记录命中 */
  registerHit(enemy: Enemy): void {
    this.hitSet.add(enemy);
    this.pierceRemaining--;

    if (this.pierceRemaining < 0) {
      this.deactivate();
    }
  }

  /** 是否存活 */
  isAlive(): boolean {
    return this.alive;
  }

  /** 停用 */
  deactivate(): void {
    this.alive = false;
    this.sprite.setVisible(false).setActive(false);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setVelocity(0, 0);

    if (this.trail) {
      this.trail.destroy();
      this.trail = null;
    }
  }

  /** 更新 */
  update(delta: number, worldBounds: Phaser.Geom.Rectangle): void {
    if (!this.alive) return;

    // 超出世界边界
    if (
      this.sprite.x < worldBounds.x ||
      this.sprite.x > worldBounds.right ||
      this.sprite.y < worldBounds.y ||
      this.sprite.y > worldBounds.bottom
    ) {
      this.deactivate();
    }
  }

  /** 销毁 */
  destroy(): void {
    if (this.trail) {
      this.trail.destroy();
    }
    this.sprite.destroy();
  }
}
