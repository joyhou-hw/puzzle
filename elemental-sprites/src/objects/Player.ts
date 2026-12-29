import * as Phaser from 'phaser';
import type { PlayerStats, ElementType } from '../types';
import { ELEMENTS } from '../config/elements';
import { MagicCircle } from './MagicCircle';
import {
  DEFAULT_CORE_SPHERE,
  DEFAULT_ENERGY_SHELL,
  DEFAULT_AURA,
} from '../config/visual-config';

/**
 * 玩家对象 — 元素精灵
 * 三层渲染: 核心球 + 能量壳层 + 外环光晕
 * 搭配魔法阵 + 卫星系统 (卫星由 GameScene 管理)
 */
export class Player {
  scene: Phaser.Scene;
  sprite: Phaser.GameObjects.Image;   // 保留以兼容外部引用 (GameScene, SpellSystem, EnemySystem)
  glow: Phaser.GameObjects.Image;     // 保留以兼容外部引用
  stats: PlayerStats;
  lastCastTime: Record<string, number> = {};

  // 视觉组件
  private container: Phaser.GameObjects.Container;
  private coreSphere: Phaser.GameObjects.Graphics;
  private energyShell: Phaser.GameObjects.Graphics;
  private aura: Phaser.GameObjects.Graphics;
  private magicCircle: MagicCircle;

  // 动画参数
  private floatBase = 0;
  private rotationAngle = 0;
  private shellPulse = 0;
  private auraBreathe = 0;
  private currentElementColor: number = 0x8a7cf0;

  // 无敌帧 — 防止连续碰撞时每帧受伤导致 tween 风暴
  private invulnerableTimer = 0;
  private invulnerableDuration = 500; // ms

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;

    // 创建容器
    this.container = scene.add.container(x, y);
    this.container.setDepth(10);

    // 外环光晕 (最底层)
    this.aura = scene.add.graphics();
    this.aura.setDepth(8);
    this.drawAura(DEFAULT_AURA.color, DEFAULT_AURA.alpha);

    // 能量壳层
    this.energyShell = scene.add.graphics();
    this.energyShell.setDepth(9);
    this.drawEnergyShell(DEFAULT_ENERGY_SHELL.color, DEFAULT_ENERGY_SHELL.alpha);

    // 核心球 (最顶层)
    this.coreSphere = scene.add.graphics();
    this.coreSphere.setDepth(10);
    this.drawCoreSphere(
      DEFAULT_CORE_SPHERE.innerColor,
      DEFAULT_CORE_SPHERE.outerColor,
      DEFAULT_CORE_SPHERE.highlightColor,
    );

    // 魔法阵
    this.magicCircle = new MagicCircle(scene, x, y);

    // 兼容性 sprite — 用一个不可见的 Image 作为物理体载体
    this.sprite = scene.add.image(x, y, 'player');
    this.sprite.setVisible(false);
    this.sprite.setDepth(10);

    // 兼容性 glow
    this.glow = scene.add.image(x, y, 'player');
    this.glow.setVisible(false);
    this.glow.setAlpha(0.4);
    this.glow.setDepth(1);

    // 物理体
    scene.physics.add.existing(this.sprite);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(14, 18, 18);
    body.setCollideWorldBounds(true);

    // 初始属性 (小朋友友好难度: 高血量)
    this.stats = {
      hp: 200,
      maxHp: 200,
      mana: 100,
      maxMana: 100,
      manaRegen: 15,
      moveSpeed: 220,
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
      pickupRange: 100,
      exp: 0,
      level: 1,
      expToNext: 50,
      cooldownReduction: 0,
      pierceBonus: 0,
      chainBonus: 0,
      reactionDamageBonus: 0,
      unlockedElements: ['fire'],
    };

    this.floatBase = y;
    this.currentElementColor = ELEMENTS.fire.color;
  }

  // ---------------------------------------------------------
  // 视觉绘制 — Graphics 占位实现 (贴图就绪后可替换为 texture)
  // ---------------------------------------------------------

  /** 绘制核心球: 内核 + 外层 + 高光 */
  private drawCoreSphere(innerColor: number, outerColor: number, highlightColor: number): void {
    this.coreSphere.clear();
    const r = DEFAULT_CORE_SPHERE.radius;
    const cx = 0;
    const cy = 0;

    // 外层光晕
    this.coreSphere.fillStyle(outerColor, 0.3);
    this.coreSphere.fillCircle(cx, cy, r * 1.3);

    // 外层球体
    this.coreSphere.fillStyle(outerColor, 1);
    this.coreSphere.fillCircle(cx, cy, r);

    // 内核
    this.coreSphere.fillStyle(innerColor, 1);
    this.coreSphere.fillCircle(cx, cy, r * 0.55);

    // 高光
    this.coreSphere.fillStyle(highlightColor, 0.6);
    this.coreSphere.fillCircle(cx - r * 0.3, cy - r * 0.3, r * 0.3);

    // 元素核心纹路 (旋转线)
    this.coreSphere.lineStyle(1, innerColor, 0.4);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI;
      this.coreSphere.beginPath();
      this.coreSphere.moveTo(
        cx + Math.cos(angle) * r * 0.8,
        cy + Math.sin(angle) * r * 0.8,
      );
      this.coreSphere.lineTo(
        cx - Math.cos(angle) * r * 0.8,
        cy - Math.sin(angle) * r * 0.8,
      );
      this.coreSphere.strokePath();
    }
  }

  /** 绘制能量壳层: 旋转环 */
  private drawEnergyShell(color: number, alpha: number): void {
    this.energyShell.clear();
    const r = DEFAULT_ENERGY_SHELL.radius;

    // 主环
    this.energyShell.lineStyle(DEFAULT_ENERGY_SHELL.ringWidth, color, alpha);
    this.energyShell.beginPath();
    this.energyShell.arc(0, 0, r, 0, Math.PI * 2);
    this.energyShell.strokePath();

    // 环上4个能量节点
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      this.energyShell.fillStyle(color, alpha * 1.5);
      this.energyShell.fillCircle(px, py, 2);
    }
  }

  /** 绘制外环光晕: 呼吸式光圈 */
  private drawAura(color: number, alpha: number): void {
    this.aura.clear();
    const r = DEFAULT_AURA.radius;

    // 多层渐变光圈
    for (let i = 0; i < 3; i++) {
      const ratio = 1 - i / 3;
      this.aura.fillStyle(color, alpha * ratio * 0.3);
      this.aura.fillCircle(0, 0, r * (1 - i * 0.2));
    }
  }

  // ---------------------------------------------------------
  // 公共接口
  // ---------------------------------------------------------

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  get radius(): number {
    return 14;
  }

  /** 获取魔法阵 */
  getMagicCircle(): MagicCircle {
    return this.magicCircle;
  }

  /**
   * 获取内部视觉组件引用 — 供 SpriteStateController 使用
   * 通过此方法暴露内部 Graphics 引用，避免直接访问私有属性
   */
  getVisualRefs(): {
    container: Phaser.GameObjects.Container;
    coreSphere: Phaser.GameObjects.Graphics;
    energyShell: Phaser.GameObjects.Graphics;
    aura: Phaser.GameObjects.Graphics;
  } {
    return {
      container: this.container,
      coreSphere: this.coreSphere,
      energyShell: this.energyShell,
      aura: this.aura,
    };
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

  /** 更新视觉 — 元素变色 */
  updateVisual(): void {
    const el = ELEMENTS[this.stats.currentElement];
    this.currentElementColor = el.color;

    // 重绘各层
    this.drawCoreSphere(el.secondaryColor, el.color, 0xffffff);
    this.drawEnergyShell(el.color, DEFAULT_ENERGY_SHELL.alpha);
    this.drawAura(el.color, DEFAULT_AURA.alpha);

    // 魔法阵变色
    this.magicCircle.setElement(this.stats.currentElement);

    // 切换闪烁
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  /** 受到伤害 */
  takeDamage(amount: number): boolean {
    // 无敌帧检查 — 防止连续碰撞每帧受伤
    if (this.invulnerableTimer > 0) return false;

    this.stats.hp = Math.max(0, this.stats.hp - amount);
    this.invulnerableTimer = this.invulnerableDuration;

    // 受伤闪烁
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0.3,
      duration: 80,
      yoyo: true,
      repeat: 2,
    });

    // 魔法阵受击联动
    this.magicCircle.triggerHit();

    return this.stats.hp <= 0;
  }

  /** 恢复生命 */
  heal(amount: number): void {
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + amount);
  }

  /** 复活 — 恢复满血满蓝，短暂无敌 */
  revive(): void {
    this.stats.hp = this.stats.maxHp;
    this.stats.mana = this.stats.maxMana;
    this.invulnerableTimer = 3000; // 3秒无敌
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

  /** 触发施法视觉联动 */
  triggerCastVisual(): void {
    this.magicCircle.triggerCast(this.stats.currentElement);

    // 核心球加速旋转
    this.scene.tweens.add({
      targets: this,
      rotationAngle: this.rotationAngle + Math.PI * 2,
      duration: 300,
      ease: 'Quad.easeOut',
    });
  }

  /** 触发升级视觉联动 */
  triggerLevelUpVisual(): void {
    this.magicCircle.triggerLevelUp();

    // 核心球膨胀
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 300,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }

  /** 更新 */
  update(delta: number): void {
    const dt = delta / 1000;

    // 无敌帧倒计时
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= delta;
    }

    // 魔力回复
    this.stats.mana = Math.min(
      this.stats.maxMana,
      this.stats.mana + (this.stats.manaRegen * delta) / 1000,
    );

    // 核心球自转
    this.rotationAngle += DEFAULT_CORE_SPHERE.rotationSpeed * dt;
    this.coreSphere.setRotation(this.rotationAngle);

    // 浮动效果 (上下浮动)
    const floatY = Math.sin(this.scene.time.now / 500 * DEFAULT_CORE_SPHERE.floatSpeed) * DEFAULT_CORE_SPHERE.floatAmplitude;

    // 能量壳层脉冲
    this.shellPulse += DEFAULT_ENERGY_SHELL.pulseSpeed * dt;
    const shellScale = 1 + Math.sin(this.shellPulse) * DEFAULT_ENERGY_SHELL.pulseAmplitude;
    this.energyShell.setScale(shellScale);
    this.energyShell.setRotation(-this.rotationAngle * 0.5);

    // 光晕呼吸
    this.auraBreathe += DEFAULT_AURA.breatheSpeed * dt;
    const auraScale = 1 + Math.sin(this.auraBreathe) * DEFAULT_AURA.breatheAmplitude;
    this.aura.setScale(auraScale);

    // 同步容器位置
    this.container.setPosition(this.sprite.x, this.sprite.y + floatY);

    // 魔法阵跟随
    this.magicCircle.setPosition(this.sprite.x, this.sprite.y);
    this.magicCircle.update(delta);

    // 兼容性 glow 跟随
    this.glow.setPosition(this.sprite.x, this.sprite.y);
  }

  /** 销毁 */
  destroy(): void {
    this.coreSphere.destroy();
    this.energyShell.destroy();
    this.aura.destroy();
    this.magicCircle.destroy();
    this.container.destroy();
    this.sprite.destroy();
    this.glow.destroy();
  }
}
