import * as Phaser from 'phaser';
import type { PlayerStats, ElementType } from '../types';
import { ELEMENTS } from '../config/elements';

/**
 * 玩家对象 — 元素精灵
 */
export class Player {
  scene: Phaser.Scene;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  stats: PlayerStats;
  lastCastTime: Record<string, number> = {};

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;

    // 外发光
    this.glow = scene.add.image(x, y, 'player');
    this.glow.setAlpha(0.4);
    this.glow.setScale(2);
    this.glow.setDepth(1);

    // 玩家主体
    this.sprite = scene.add.image(x, y, 'player');
    this.sprite.setDepth(10);

    // 物理体
    scene.physics.add.existing(this.sprite);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(14, 18, 18);
    body.setCollideWorldBounds(true);

    // 初始属性
    this.stats = {
      hp: 100,
      maxHp: 100,
      mana: 100,
      maxMana: 100,
      manaRegen: 10,
      moveSpeed: 200,
      currentElement: 'fire',
      elementAffinity: {
        fire: 1.0,
        water: 1.0,
        wind: 1.0,
        lightning: 1.0,
        ice: 1.0,
        light: 1.0,
        dark: 1.0,
        earth: 1.0,
        metal: 1.0,
        life: 1.0,
        chaos: 1.0,
        wither: 1.0,
        soul: 1.0,
        blood: 1.0,
      },
      pickupRange: 80,
      exp: 0,
      level: 1,
      expToNext: 50,
      cooldownReduction: 0,
      pierceBonus: 0,
      chainBonus: 0,
      reactionDamageBonus: 0,
    };
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  get radius(): number {
    return 14;
  }

  /** 设置移动速度（归一化向量） */
  setVelocity(vx: number, vy: number): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(vx, vy);
  }

  /** 切换元素 */
  switchElement(element: ElementType): void {
    this.stats.currentElement = element;
    this.updateVisual();
  }

  /** 更新视觉 */
  updateVisual(): void {
    const el = ELEMENTS[this.stats.currentElement];
    this.sprite.setTint(el.color);
    this.glow.setTint(el.color);
  }

  /** 受到伤害 */
  takeDamage(amount: number): boolean {
    this.stats.hp = Math.max(0, this.stats.hp - amount);
    // 受伤闪烁
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.3,
      duration: 80,
      yoyo: true,
      repeat: 2,
    });
    return this.stats.hp <= 0;
  }

  /** 恢复生命 */
  heal(amount: number): void {
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + amount);
  }

  /** 消耗魔力 */
  spendMana(amount: number): boolean {
    if (this.stats.mana < amount) return false;
    this.stats.mana -= amount;
    return true;
  }

  /** 获得经验 */
  addExp(amount: number): boolean {
    this.stats.exp += amount;
    if (this.stats.exp >= this.stats.expToNext) {
      this.stats.exp -= this.stats.expToNext;
      this.stats.level++;
      this.stats.expToNext = Math.floor(this.stats.expToNext * 1.3);
      return true; // 升级
    }
    return false;
  }

  /** 更新 */
  update(delta: number): void {
    // 魔力回复
    this.stats.mana = Math.min(
      this.stats.maxMana,
      this.stats.mana + (this.stats.manaRegen * delta) / 1000,
    );

    // 光晕跟随
    this.glow.setPosition(this.sprite.x, this.sprite.y);

    // 光晕脉动
    const pulse = 1 + Math.sin(this.scene.time.now / 300) * 0.1;
    this.glow.setScale(2 * pulse);
  }

  /** 销毁 */
  destroy(): void {
    this.sprite.destroy();
    this.glow.destroy();
  }
}
