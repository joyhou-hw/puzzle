import * as Phaser from 'phaser';
import type { SpellConfig, ElementType } from '../types';
import { ELEMENTS } from '../config/elements';
import type { Enemy } from './Enemy';
import { BULLET_TYPES } from '../config/bullet-types';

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
  bulletType?: string; // 子弹类型标记（normal/pierce/shotgun/splash/cannon）
  private trail: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private hitSet: Set<Enemy> = new Set(); // 已命中的敌人（穿透用）
  private bulletGfx: Phaser.GameObjects.Graphics | null = null; // 子弹类型视觉特效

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
    bulletType?: string,
  ): void {
    this.config = config;
    this.element = config.element;
    this.damage = damage;
    this.pierceRemaining = pierce;
    this.alive = true;
    this.hitSet.clear();
    this.bulletType = bulletType;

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

    // 子弹类型视觉特效
    this.createBulletVisual(x, y, bulletType);

    // 拖尾粒子 — 仅对非splash裂变弹创建，避免粒子发射器堆积
    if (config.speed > 0 && bulletType !== 'splash') {
      this.trail = this.scene.add.particles(this.sprite.x, this.sprite.y, config.texture, {
        speed: 20,
        lifespan: 200,
        scale: { start: 0.4, end: 0 },
        alpha: { start: 0.6, end: 0 },
        blendMode: 'ADD',
        tint: ELEMENTS[config.element].color,
        follow: this.sprite,
        quantity: 1,
        frequency: 50,
      });
      this.trail.setDepth(6);
    }
  }

  /** 检查是否已命中某敌人 */
  hasHit(enemy: Enemy): boolean {
    return this.hitSet.has(enemy);
  }

  /** 创建子弹类型视觉特效 */
  private createBulletVisual(x: number, y: number, bulletType?: string): void {
    // 清理旧特效
    if (this.bulletGfx) {
      this.bulletGfx.destroy();
      this.bulletGfx = null;
    }

    if (!bulletType || bulletType === 'normal') return;

    const config = BULLET_TYPES[bulletType as keyof typeof BULLET_TYPES];
    if (!config) return;

    const gfx = this.scene.add.graphics();
    gfx.setDepth(7.5);

    switch (bulletType) {
      case 'pierce': {
        // 穿甲弹: 青色菱形光环
        gfx.lineStyle(2, config.color, 0.8);
        gfx.strokeCircle(0, 0, this.radius + 4);
        gfx.fillStyle(config.color, 0.25);
        gfx.fillCircle(0, 0, this.radius + 2);
        break;
      }
      case 'shotgun': {
        // 散弹: 橙色三角光环
        gfx.lineStyle(2, config.color, 0.8);
        gfx.strokeCircle(0, 0, this.radius + 3);
        gfx.fillStyle(config.color, 0.3);
        gfx.fillCircle(0, 0, this.radius + 1);
        break;
      }
      case 'splash': {
        // 溅射弹: 紫色双环
        gfx.lineStyle(2, config.color, 0.7);
        gfx.strokeCircle(0, 0, this.radius + 5);
        gfx.lineStyle(1, config.color, 0.4);
        gfx.strokeCircle(0, 0, this.radius + 8);
        break;
      }
      case 'cannon': {
        // 火炮: 红色大光环（表示爆炸弹）
        gfx.lineStyle(3, config.color, 0.9);
        gfx.strokeCircle(0, 0, this.radius + 6);
        gfx.fillStyle(config.color, 0.2);
        gfx.fillCircle(0, 0, this.radius + 4);
        break;
      }
    }

    gfx.x = x;
    gfx.y = y;
    this.bulletGfx = gfx;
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

    if (this.bulletGfx) {
      this.bulletGfx.destroy();
      this.bulletGfx = null;
    }
  }

  /** 更新 */
  update(delta: number, worldBounds: Phaser.Geom.Rectangle): void {
    if (!this.alive) return;

    // 同步子弹视觉特效位置
    if (this.bulletGfx) {
      this.bulletGfx.x = this.sprite.x;
      this.bulletGfx.y = this.sprite.y;
    }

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
    if (this.bulletGfx) {
      this.bulletGfx.destroy();
    }
    this.sprite.destroy();
  }
}
