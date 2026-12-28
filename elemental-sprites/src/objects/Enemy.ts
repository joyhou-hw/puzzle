import * as Phaser from 'phaser';
import type { EnemyConfig, ElementStatus, ElementType } from '../types';

/**
 * 敌人对象
 */
export class Enemy {
  scene: Phaser.Scene;
  sprite: Phaser.GameObjects.Image;
  config: EnemyConfig;
  hp: number;
  maxHp: number;
  alive: boolean;
  elementStatus: ElementStatus | null = null;
  slowTimer = 0;
  slowFactor = 1;
  stunTimer = 0;
  attackTimer = 0;
  hpBar: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number, config: EnemyConfig) {
    this.scene = scene;
    this.config = config;
    this.hp = config.hp;
    this.maxHp = config.hp;
    this.alive = true;

    // 敌人精灵
    this.sprite = scene.add.image(x, y, `enemy_${config.id}`);
    this.sprite.setDepth(5);

    // 物理体
    scene.physics.add.existing(this.sprite);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(config.radius, 0, 0);
    body.setCollideWorldBounds(false);

    // 血条
    this.hpBar = scene.add.graphics();
    this.hpBar.setDepth(6);
    this.updateHpBar();
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  get radius(): number {
    return this.config.radius;
  }

  /** 是否存活 */
  isAlive(): boolean {
    return this.alive;
  }

  /** 受到伤害 */
  takeDamage(amount: number): boolean {
    if (!this.alive) return false;
    this.hp -= amount;
    this.updateHpBar();

    // 受伤闪烁
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.3,
      duration: 50,
      yoyo: true,
    });

    if (this.hp <= 0) {
      this.alive = false;
      return true; // 死亡
    }
    return false;
  }

  /** 附着元素 */
  attachElement(element: ElementType, duration: number): void {
    this.elementStatus = { element, duration };
  }

  /** 获取附着元素 */
  getAttachedElement(): ElementStatus | null {
    return this.elementStatus;
  }

  /** 消耗附着元素 */
  consumeAttachedElement(): void {
    this.elementStatus = null;
  }

  /** 应用减速 */
  applySlow(factor: number, duration: number): void {
    this.slowFactor = Math.min(this.slowFactor, factor);
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  /** 应用眩晕 */
  applyStun(duration: number): void {
    this.stunTimer = Math.max(this.stunTimer, duration);
  }

  /** 更新 AI */
  update(delta: number, playerX: number, playerY: number): void {
    if (!this.alive) return;

    // 更新状态计时器
    if (this.slowTimer > 0) {
      this.slowTimer -= delta;
      if (this.slowTimer <= 0) {
        this.slowFactor = 1;
      }
    }

    if (this.stunTimer > 0) {
      this.stunTimer -= delta;
      // 眩晕时不动
      const body = this.sprite.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, 0);
      this.updateHpBar();
      return;
    }

    // 更新附着元素
    if (this.elementStatus) {
      this.elementStatus.duration -= delta;
      if (this.elementStatus.duration <= 0) {
        this.elementStatus = null;
      }
    }

    const dx = playerX - this.sprite.x;
    const dy = playerY - this.sprite.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const effectiveSpeed = this.config.speed * this.slowFactor;

    switch (this.config.behavior) {
      case 'chase':
      case 'split': {
        if (dist > 0) {
          body.setVelocity(
            (dx / dist) * effectiveSpeed,
            (dy / dist) * effectiveSpeed,
          );
        }
        break;
      }
      case 'fast_chase': {
        // 蛇形移动
        if (dist > 0) {
          const perpX = -dy / dist;
          const perpY = dx / dist;
          const wobble = Math.sin(this.scene.time.now / 200) * 0.3;
          body.setVelocity(
            ((dx / dist) + perpX * wobble) * effectiveSpeed,
            ((dy / dist) + perpY * wobble) * effectiveSpeed,
          );
        }
        break;
      }
      case 'ranged': {
        // 保持距离，到 attackRange 时射击
        const range = this.config.attackRange || 300;
        if (dist < range * 0.7) {
          // 太近，后退
          if (dist > 0) {
            body.setVelocity(
              -(dx / dist) * effectiveSpeed,
              -(dy / dist) * effectiveSpeed,
            );
          }
        } else if (dist > range) {
          // 太远，接近
          if (dist > 0) {
            body.setVelocity(
              (dx / dist) * effectiveSpeed,
              (dy / dist) * effectiveSpeed,
            );
          }
        } else {
          // 在射程内，停止并射击
          body.setVelocity(0, 0);
          this.attackTimer -= delta;
          if (this.attackTimer <= 0) {
            this.attackTimer = this.config.attackCooldown || 2000;
            // 发射弹幕事件
            this.sprite.emit('attack', this.sprite.x, this.sprite.y, playerX, playerY);
          }
        }
        break;
      }
    }

    this.updateHpBar();
  }

  /** 更新血条 */
  private updateHpBar(): void {
    this.hpBar.clear();
    if (!this.alive || this.hp >= this.maxHp) return;

    const barWidth = this.config.radius * 2;
    const barHeight = 4;
    const barY = this.sprite.y - this.config.radius - 10;
    const barX = this.sprite.x - barWidth / 2;

    // 背景
    this.hpBar.fillStyle(0x000000, 0.6);
    this.hpBar.fillRect(barX - 1, barY - 1, barWidth + 2, barHeight + 2);

    // 血条
    const ratio = Math.max(0, this.hp / this.maxHp);
    const color = ratio > 0.5 ? 0x44ff44 : ratio > 0.25 ? 0xffaa44 : 0xff4444;
    this.hpBar.fillStyle(color, 1);
    this.hpBar.fillRect(barX, barY, barWidth * ratio, barHeight);
  }

  /** 重置（对象池复用） */
  reset(x: number, y: number, config: EnemyConfig): void {
    this.config = config;
    this.hp = config.hp;
    this.maxHp = config.hp;
    this.alive = true;
    this.elementStatus = null;
    this.slowTimer = 0;
    this.slowFactor = 1;
    this.stunTimer = 0;
    this.attackTimer = 0;

    this.sprite
      .setTexture(`enemy_${config.id}`)
      .setPosition(x, y)
      .setActive(true)
      .setVisible(true)
      .setAlpha(1);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.reset(x, y);
    body.setVelocity(0, 0);

    this.updateHpBar();
  }

  /** 停用（对象池） */
  deactivate(): void {
    this.alive = false;
    this.sprite.setActive(false).setVisible(false);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.hpBar.clear();
  }

  /** 销毁 */
  destroy(): void {
    this.sprite.destroy();
    this.hpBar.destroy();
  }
}
