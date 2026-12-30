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
 * 视觉组件联合类型 — Image (贴图) 或 Graphics (回退)
 */
type VisualObject = Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;

/**
 * 玩家对象 — 元素精灵
 * 三层渲染: 核心球 + 能量壳层 + 外环光晕
 * 搭配魔法阵 + 卫星系统 (卫星由 GameScene 管理)
 *
 * 贴图优先: 若 PreloadScene 已加载对应贴图则使用 Image 渲染，
 * 否则回退到 Graphics 占位绘制。
 */
export class Player {
  scene: Phaser.Scene;
  sprite: Phaser.GameObjects.Image;   // 保留以兼容外部引用 (GameScene, SpellSystem, EnemySystem)
  glow: Phaser.GameObjects.Image;     // 保留以兼容外部引用
  stats: PlayerStats;
  lastCastTime: Record<string, number> = {};

  // 视觉组件 — Image 或 Graphics
  private container: Phaser.GameObjects.Container;
  private coreSphere: VisualObject;
  private energyShell: VisualObject;
  private aura: VisualObject;
  private magicCircle: MagicCircle;

  // 标记是否使用贴图模式
  private useTextureCore: boolean;
  private useTextureShell: boolean;
  private useTextureAura: boolean;

  // 视觉缩放因子 — 与构造函数中一致
  // 核心球 visualScale=0.35, 魔法阵 radius=52, 两者比例清晰
  private readonly visualScale = 0.35;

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

    // 检测贴图是否可用
    this.useTextureCore = scene.textures.exists('core_fire');
    this.useTextureShell = scene.textures.exists('particle_ring');
    this.useTextureAura = scene.textures.exists('particle_soft');

    // 视觉缩放因子 — 缩小角色核心球体, 避免遮挡魔法阵
    // visualScale 已在类属性中定义

    // 外环光晕 (最底层)
    if (this.useTextureAura) {
      this.aura = scene.add.image(0, 0, 'particle_soft');
      this.aura.setAlpha(DEFAULT_AURA.alpha * 2);
      this.aura.setBlendMode(Phaser.BlendModes.ADD);
      this.aura.setScale(this.visualScale);
    } else {
      this.aura = scene.add.graphics();
      this.aura.setScale(this.visualScale);
      this.drawAura(DEFAULT_AURA.color, DEFAULT_AURA.alpha);
    }
    this.aura.setDepth(8);

    // 能量壳层
    if (this.useTextureShell) {
      this.energyShell = scene.add.image(0, 0, 'particle_ring');
      this.energyShell.setAlpha(DEFAULT_ENERGY_SHELL.alpha * 2);
      this.energyShell.setBlendMode(Phaser.BlendModes.ADD);
      this.energyShell.setScale(this.visualScale);
    } else {
      this.energyShell = scene.add.graphics();
      this.energyShell.setScale(this.visualScale);
      this.drawEnergyShell(DEFAULT_ENERGY_SHELL.color, DEFAULT_ENERGY_SHELL.alpha);
    }
    this.energyShell.setDepth(9);

    // 核心球 (最顶层)
    if (this.useTextureCore) {
      this.coreSphere = scene.add.image(0, 0, 'core_fire');
      this.coreSphere.setScale(this.visualScale);
    } else {
      this.coreSphere = scene.add.graphics();
      this.drawCoreSphere(
        DEFAULT_CORE_SPHERE.innerColor,
        DEFAULT_CORE_SPHERE.outerColor,
        DEFAULT_CORE_SPHERE.highlightColor,
      );
    }
    this.coreSphere.setDepth(10);

    // 加入容器: aura + energyShell + coreSphere
    this.container.add([this.aura, this.energyShell, this.coreSphere]);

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
  // 视觉绘制 — Graphics 回退实现 (贴图不可用时使用)
  // ---------------------------------------------------------

  /** 绘制核心球: 内核 + 外层 + 高光 */
  private drawCoreSphere(innerColor: number, outerColor: number, highlightColor: number): void {
    const g = this.coreSphere as Phaser.GameObjects.Graphics;
    g.clear();
    const r = DEFAULT_CORE_SPHERE.radius;
    const cx = 0;
    const cy = 0;

    // 外层光晕
    g.fillStyle(outerColor, 0.3);
    g.fillCircle(cx, cy, r * 1.3);

    // 外层球体
    g.fillStyle(outerColor, 1);
    g.fillCircle(cx, cy, r);

    // 内核
    g.fillStyle(innerColor, 1);
    g.fillCircle(cx, cy, r * 0.55);

    // 高光
    g.fillStyle(highlightColor, 0.6);
    g.fillCircle(cx - r * 0.3, cy - r * 0.3, r * 0.3);

    // 元素核心纹路 (旋转线)
    g.lineStyle(1, innerColor, 0.4);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI;
      g.beginPath();
      g.moveTo(
        cx + Math.cos(angle) * r * 0.8,
        cy + Math.sin(angle) * r * 0.8,
      );
      g.lineTo(
        cx - Math.cos(angle) * r * 0.8,
        cy - Math.sin(angle) * r * 0.8,
      );
      g.strokePath();
    }
  }

  /** 绘制能量壳层: 旋转环 */
  private drawEnergyShell(color: number, alpha: number): void {
    const g = this.energyShell as Phaser.GameObjects.Graphics;
    g.clear();
    const r = DEFAULT_ENERGY_SHELL.radius;

    // 主环
    g.lineStyle(DEFAULT_ENERGY_SHELL.ringWidth, color, alpha);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.strokePath();

    // 环上4个能量节点
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      g.fillStyle(color, alpha * 1.5);
      g.fillCircle(px, py, 2);
    }
  }

  /** 绘制外环光晕: 呼吸式光圈 */
  private drawAura(color: number, alpha: number): void {
    const g = this.aura as Phaser.GameObjects.Graphics;
    g.clear();
    const r = DEFAULT_AURA.radius;

    // 多层渐变光圈
    for (let i = 0; i < 3; i++) {
      const ratio = 1 - i / 3;
      g.fillStyle(color, alpha * ratio * 0.3);
      g.fillCircle(0, 0, r * (1 - i * 0.2));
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
   * 通过此方法暴露内部视觉引用，避免直接访问私有属性
   * 返回类型为 Image | Graphics 联合类型
   */
  getVisualRefs(): {
    container: Phaser.GameObjects.Container;
    coreSphere: VisualObject;
    energyShell: VisualObject;
    aura: VisualObject;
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

  /** 更新视觉 — 元素变色 / 切换贴图 */
  updateVisual(): void {
    const el = ELEMENTS[this.stats.currentElement];
    this.currentElementColor = el.color;

    if (this.useTextureCore) {
      // 贴图模式: 优先尝试切换到对应元素的核心球贴图
      const textureKey = `core_${this.stats.currentElement}`;
      if (this.scene.textures.exists(textureKey)) {
        const img = this.coreSphere as Phaser.GameObjects.Image;
        img.setTexture(textureKey);
        // 清除可能残留的 tint
        img.clearTint();
      } else {
        // 无对应元素贴图，用 tint 变色
        const img = this.coreSphere as Phaser.GameObjects.Image;
        img.setTint(el.color);
      }
    } else {
      // Graphics 回退: 重绘核心球
      this.drawCoreSphere(el.secondaryColor, el.color, 0xffffff);
    }

    if (this.useTextureShell) {
      // 贴图模式: 用 tint 变色
      const img = this.energyShell as Phaser.GameObjects.Image;
      img.setTint(el.color);
    } else {
      this.drawEnergyShell(el.color, DEFAULT_ENERGY_SHELL.alpha);
    }

    if (this.useTextureAura) {
      // 贴图模式: 用 tint 变色
      const img = this.aura as Phaser.GameObjects.Image;
      img.setTint(el.color);
    } else {
      this.drawAura(el.color, DEFAULT_AURA.alpha);
    }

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

  /** 设置无敌时间 (ms) — 供 PowerUpSystem 等外部系统使用 */
  setInvulnerable(duration: number): void {
    this.invulnerableTimer = Math.max(this.invulnerableTimer, duration);
  }

  /** 检查是否处于无敌状态 */
  isInvulnerable(): boolean {
    return this.invulnerableTimer > 0;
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

    // 核心球透明度闪烁 (不缩放)
    this.scene.tweens.add({
      targets: this.coreSphere,
      alpha: 0.3,
      duration: 60,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.coreSphere.setAlpha(1);
      },
    });

    // 星形爆炸特效 — 6-8 个粒子向四周炸开
    this.createStarBurst();

    // 随机后坐力效果 — 30% 概率触发
    if (Math.random() < 0.3) {
      const recoilAngle = Math.random() * Math.PI * 2;
      const recoilDist = 3 + Math.random() * 4;
      const origX = this.container.x;
      const origY = this.container.y;
      this.scene.tweens.add({
        targets: this.container,
        x: origX + Math.cos(recoilAngle) * recoilDist,
        y: origY + Math.sin(recoilAngle) * recoilDist,
        duration: 80,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }
  }

  /** 创建星形爆炸特效 — 粒子从球体中心向四周炸开 */
  private createStarBurst(): void {
    const x = this.sprite.x;
    const y = this.sprite.y;
    const count = 6 + Math.floor(Math.random() * 3); // 6-8 个粒子
    const color = this.currentElementColor;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const dist = 20 + Math.random() * 15;
      const targetX = x + Math.cos(angle) * dist;
      const targetY = y + Math.sin(angle) * dist;

      // 使用 Graphics 绘制小星形粒子
      const particle = this.scene.add.graphics();
      particle.setDepth(11);
      particle.fillStyle(color, 0.9);
      particle.fillCircle(0, 0, 2 + Math.random() * 2);
      particle.fillStyle(0xffffff, 0.6);
      particle.fillCircle(0, 0, 1);
      particle.setPosition(x, y);

      this.scene.tweens.add({
        targets: particle,
        x: targetX,
        y: targetY,
        alpha: 0,
        duration: 250 + Math.random() * 100,
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy(),
      });
    }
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

    // 能量壳层脉冲 — 乘以 visualScale 保持基础大小
    this.shellPulse += DEFAULT_ENERGY_SHELL.pulseSpeed * dt;
    const shellScale = this.visualScale * (1 + Math.sin(this.shellPulse) * DEFAULT_ENERGY_SHELL.pulseAmplitude);
    this.energyShell.setScale(shellScale);
    this.energyShell.setRotation(-this.rotationAngle * 0.5);

    // 光晕呼吸 — 乘以 visualScale 保持基础大小
    this.auraBreathe += DEFAULT_AURA.breatheSpeed * dt;
    const auraScale = this.visualScale * (1 + Math.sin(this.auraBreathe) * DEFAULT_AURA.breatheAmplitude);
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
    // 清理所有活跃 tween，防止回调操作已销毁对象
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.killTweensOf(this.coreSphere);
    this.scene.tweens.killTweensOf(this.energyShell);
    this.scene.tweens.killTweensOf(this.container);

    this.coreSphere.destroy();
    this.energyShell.destroy();
    this.aura.destroy();
    this.magicCircle.destroy();
    this.container.destroy();
    this.sprite.destroy();
    this.glow.destroy();
  }
}
