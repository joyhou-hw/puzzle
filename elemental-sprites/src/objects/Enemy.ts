import * as Phaser from 'phaser';
import type { EnemyConfig, EnemyDef, EnemyAbility, ElementStatus, ElementType } from '../types';
import {
  ENEMY_VISUAL_CONFIG,
  BOSS_MAGIC_CIRCLE_COLORS,
} from '../config/visual-config';

/**
 * 敌人视觉配置类型
 */
interface EnemyVisualConfig {
  shape: 'oval' | 'diamond' | 'blob' | 'crystal' | 'sphere' | 'ghost' | 'polygon' | 'flower';
  size: number;
  color: number;
  secondaryColor: number;
  glowAlpha: number;
}

/**
 * 敌人对象 — 支持贴图渲染 / Graphics 占位渲染
 *
 * 渲染层次:
 *  - glow (外发光, 最底层)
 *  - enemyImage (贴图模式主体) / graphics (Graphics 模式主体)
 *  - container (组合 glow + 主体, 用于动画)
 *  - sprite (不可见 Image, 仅用于物理体, 兼容外部引用)
 *
 * 贴图模式:
 *  - 普通敌人: enemy_${config.id} (128x128 缩放到 radius*2)
 *  - BOSS: boss_${config.id} (256x256 缩放到 radius*2)
 *  - BOSS 魔法阵: boss_${config.id}_circle (256x256)
 *  - 受击闪烁用 setTint(0xff0000) / clearTint()
 *
 * Graphics 模式 (无贴图时回退):
 *  - drawShape() / drawGlow() 绘制 oval/diamond/blob/crystal/sphere/ghost/polygon/flower
 *  - 受击闪烁用 drawShape() 重绘红色
 *
 * BOSS 专属:
 *  - magicCircle (贴图魔法阵或三环 Graphics 魔法阵)
 *  - 出场演出 (屏幕震动 + 缩放)
 *  - 能力激活 (shield/invisible/teleport/enrage/summon/regen/leech)
 *  - 死亡大爆炸粒子
 */
export class Enemy {
  scene: Phaser.Scene;
  sprite: Phaser.GameObjects.Image; // 不可见, 仅用于物理体 (兼容外部引用)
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

  // Graphics 渲染组件
  graphics: Phaser.GameObjects.Graphics;
  glow: Phaser.GameObjects.Graphics;
  private container: Phaser.GameObjects.Container;

  // 贴图渲染组件 (当有贴图时替代 Graphics)
  private useTexture: boolean;
  private enemyImage: Phaser.GameObjects.Image | null = null;
  private magicCircleImage: Phaser.GameObjects.Image | null = null;

  // 视觉参数
  private visualConfig: EnemyVisualConfig;
  private baseColor: number;
  private secondaryColor: number;
  private isBoss: boolean;

  // 动画参数
  private rotationAngle = 0;
  private pulseTime = 0;
  private hitFlashTimer = 0;

  // BOSS 魔法阵
  private magicCircleContainer: Phaser.GameObjects.Container | null = null;
  private magicCircleRings: Phaser.GameObjects.Graphics[] = [];
  private magicCircleRotation: number[] = [];

  // BOSS 能力状态
  private abilityCooldowns: Map<string, number> = new Map();
  private shieldActive = false;
  private shieldHp = 0;
  private shieldMaxHp = 0;
  private shieldRegenDelay = 0;
  private shieldRegenTimer = 0;
  private enrageActive = false;
  private enrageTriggered = false;
  private teleportAfterimages: Phaser.GameObjects.Graphics[] = [];
  private teleportTimer = 0;
  private invisibleTimer = 0;
  private invisibleCooldown = 0;
  private regenAccumulator = 0;

  // BOSS 出场状态
  private bossIntroActive = false;
  private bossIntroTimer = 0;

  // 危险预警
  private dangerWarning = false;
  private dangerFlashTimer = 0;

  // 飞行浮动
  private floatBaseY = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, config: EnemyConfig) {
    this.scene = scene;
    this.config = config;
    this.hp = config.hp;
    this.maxHp = config.hp;
    this.alive = true;

    // 获取视觉配置
    const def = config as EnemyDef;
    this.isBoss = def.variant === 'boss';
    this.visualConfig = ENEMY_VISUAL_CONFIG[config.id] ?? {
      shape: 'oval',
      size: config.radius,
      color: def.color ?? 0xcccccc,
      secondaryColor: 0xffffff,
      glowAlpha: 0.3,
    };
    this.baseColor = this.visualConfig.color;
    this.secondaryColor = this.visualConfig.secondaryColor;

    // 检查是否有对应贴图
    // 普通敌人: enemy_${config.id} (如 enemy_shadow_walker)
    // BOSS: boss_${config.id} (如 boss_flame_lord)
    const textureKey = this.isBoss ? `boss_${config.id}` : `enemy_${config.id}`;
    this.useTexture = scene.textures.exists(textureKey);

    // 创建容器 (组合 graphics + glow / enemyImage + glow)
    this.container = scene.add.container(x, y);
    this.container.setDepth(5);

    // 外发光 (最底层) — 贴图模式下仍保留用于脉冲效果
    this.glow = scene.add.graphics();
    this.glow.setDepth(4);

    if (this.useTexture) {
      // 贴图模式: 创建 Image 作为主体渲染
      // 增大显示尺寸 — 原来的 radius*2 太小，改为 radius*2.6
      const displaySize = config.radius * 2.6;
      const img = scene.add.image(0, 0, textureKey);
      img.setOrigin(0.5);
      // 缩放贴图到目标显示尺寸
      const sourceW = img.width || (this.isBoss ? 256 : 128);
      const scale = displaySize / sourceW;
      img.setScale(scale);
      img.setDepth(5);
      this.enemyImage = img;

      // 贴图模式下仍绘制发光底光（增强可见度）
      this.glow.setBlendMode(Phaser.BlendModes.ADD);

      // 将 glow 和 enemyImage 加入容器
      this.container.add([this.glow, this.enemyImage]);

      // 贴图模式下 graphics 不需要显示, 但仍创建用于兼容引用
      this.graphics = scene.add.graphics();
      this.graphics.setDepth(5);
      this.graphics.setVisible(false);
    } else {
      // Graphics 模式: 保留原有逻辑
      // 主体形状
      this.graphics = scene.add.graphics();
      this.graphics.setDepth(5);

      // 将 graphics 和 glow 加入容器
      this.container.add([this.glow, this.graphics]);
    }

    // 兼容性 sprite — 不可见 Image, 仅用于物理体
    this.sprite = scene.add.image(x, y, '__WHITE');
    this.sprite.setVisible(false);
    this.sprite.setDepth(5);

    // 物理体
    scene.physics.add.existing(this.sprite);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setCircle(config.radius, 0, 0);
    body.setCollideWorldBounds(false);

    // 血条
    this.hpBar = scene.add.graphics();
    this.hpBar.setDepth(6);

    this.floatBaseY = y;

    // 初始绘制
    this.drawGlow();
    this.drawShape();

    // BOSS 初始化
    if (this.isBoss) {
      this.initBoss(x, y);
    }
  }

  // ==========================================================
  // 形状绘制 — 根据 visualConfig.shape 绘制不同敌人形状
  // ==========================================================

  /** 绘制外发光 */
  private drawGlow(): void {
    this.glow.clear();
    const r = this.visualConfig.size;
    const alpha = this.visualConfig.glowAlpha;

    if (this.useTexture) {
      // 贴图模式: 绘制增强发光底光
      const glowR = r * 1.5;
      for (let i = 0; i < 5; i++) {
        const ratio = 1 - i / 5;
        this.glow.fillStyle(this.baseColor, alpha * ratio * 0.5);
        this.glow.fillCircle(0, 0, glowR * (1 - i * 0.12));
      }
      // 核心光斑
      this.glow.fillStyle(this.baseColor, 0.2);
      this.glow.fillCircle(0, 0, r * 0.8);
    } else {
      // Graphics 模式: 原有多层渐变光圈
      for (let i = 0; i < 4; i++) {
        const ratio = 1 - i / 4;
        this.glow.fillStyle(this.baseColor, alpha * ratio * 0.3);
        this.glow.fillCircle(0, 0, r * (1.8 - i * 0.2));
      }
    }
  }

  /** 绘制主体形状 */
  private drawShape(): void {
    if (this.useTexture) return; // 贴图模式: 不需要绘制
    this.graphics.clear();
    const cfg = this.visualConfig;
    const size = cfg.size;
    const color = this.hitFlashTimer > 0 ? 0xff4444 : cfg.color;
    const secondary = this.hitFlashTimer > 0 ? 0xff8888 : cfg.secondaryColor;

    switch (cfg.shape) {
      case 'oval':
        this.drawOval(size, color, secondary);
        break;
      case 'diamond':
        this.drawDiamond(size, color, secondary);
        break;
      case 'blob':
        this.drawBlob(size, color, secondary);
        break;
      case 'crystal':
        this.drawCrystal(size, color, secondary);
        break;
      case 'sphere':
        this.drawSphere(size, color, secondary);
        break;
      case 'ghost':
        this.drawGhost(size, color, secondary);
        break;
      case 'polygon':
        this.drawPolygon(size, color, secondary);
        break;
      case 'flower':
        this.drawFlower(size, color, secondary);
        break;
      default:
        this.drawOval(size, color, secondary);
        break;
    }
  }

  /** 椭圆体 */
  private drawOval(size: number, color: number, secondary: number): void {
    // 外层
    this.graphics.fillStyle(color, 0.4);
    this.graphics.fillEllipse(0, 0, size * 2.4, size * 2, 64);
    // 主体
    this.graphics.fillStyle(color, 1);
    this.graphics.fillEllipse(0, 0, size * 2, size * 1.7, 64);
    // 内层
    this.graphics.fillStyle(secondary, 0.8);
    this.graphics.fillEllipse(0, -size * 0.2, size * 1.2, size, 64);
    // 高光
    this.graphics.fillStyle(0xffffff, 0.4);
    this.graphics.fillEllipse(-size * 0.3, -size * 0.4, size * 0.5, size * 0.3, 32);
  }

  /** 菱形 */
  private drawDiamond(size: number, color: number, secondary: number): void {
    // 外发光菱形
    this.graphics.fillStyle(color, 0.3);
    this.graphics.fillTriangle(0, -size * 1.3, size * 1.1, 0, 0, size * 1.3);
    this.graphics.fillTriangle(0, -size * 1.3, -size * 1.1, 0, 0, size * 1.3);
    // 主体
    this.graphics.fillStyle(color, 1);
    this.graphics.fillTriangle(0, -size, size, 0, 0, size);
    this.graphics.fillTriangle(0, -size, -size, 0, 0, size);
    // 内核
    this.graphics.fillStyle(secondary, 0.9);
    this.graphics.fillTriangle(0, -size * 0.5, size * 0.5, 0, 0, size * 0.5);
    this.graphics.fillTriangle(0, -size * 0.5, -size * 0.5, 0, 0, size * 0.5);
    // 中心点
    this.graphics.fillStyle(0xffffff, 0.6);
    this.graphics.fillCircle(0, 0, size * 0.2);
  }

  /** 不规则圆形 (多个圆叠加) */
  private drawBlob(size: number, color: number, secondary: number): void {
    // 外层模糊
    this.graphics.fillStyle(color, 0.25);
    this.graphics.fillCircle(0, 0, size * 1.4);
    // 主体: 多个偏移圆叠加
    this.graphics.fillStyle(color, 0.8);
    this.graphics.fillCircle(0, 0, size);
    this.graphics.fillCircle(size * 0.4, -size * 0.2, size * 0.7);
    this.graphics.fillCircle(-size * 0.3, size * 0.3, size * 0.6);
    this.graphics.fillCircle(-size * 0.4, -size * 0.1, size * 0.5);
    // 内层亮点
    this.graphics.fillStyle(secondary, 0.7);
    this.graphics.fillCircle(-size * 0.2, -size * 0.3, size * 0.4);
    this.graphics.fillStyle(0xffffff, 0.3);
    this.graphics.fillCircle(-size * 0.3, -size * 0.4, size * 0.2);
  }

  /** 六边形/晶体 */
  private drawCrystal(size: number, color: number, secondary: number): void {
    const sides = 6;
    // 外层
    this.graphics.fillStyle(color, 0.25);
    this.drawRegularPolygon(0, 0, size * 1.3, sides);
    // 主体
    this.graphics.fillStyle(color, 1);
    this.drawRegularPolygon(0, 0, size, sides);
    // 内层
    this.graphics.fillStyle(secondary, 0.8);
    this.drawRegularPolygon(0, 0, size * 0.6, sides);
    // 中心高光
    this.graphics.fillStyle(0xffffff, 0.5);
    this.drawRegularPolygon(0, 0, size * 0.25, sides);
    // 晶面线
    this.graphics.lineStyle(1, 0xffffff, 0.3);
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
      this.graphics.beginPath();
      this.graphics.moveTo(0, 0);
      this.graphics.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
      this.graphics.strokePath();
    }
  }

  /** 圆球 (带高光) */
  private drawSphere(size: number, color: number, secondary: number): void {
    // 外层光晕
    this.graphics.fillStyle(color, 0.2);
    this.graphics.fillCircle(0, 0, size * 1.4);
    // 主体
    this.graphics.fillStyle(color, 1);
    this.graphics.fillCircle(0, 0, size);
    // 内层渐变 (模拟球面)
    this.graphics.fillStyle(secondary, 0.6);
    this.graphics.fillCircle(-size * 0.15, -size * 0.15, size * 0.75);
    // 高光
    this.graphics.fillStyle(0xffffff, 0.5);
    this.graphics.fillCircle(-size * 0.35, -size * 0.35, size * 0.35);
    this.graphics.fillStyle(0xffffff, 0.8);
    this.graphics.fillCircle(-size * 0.4, -size * 0.4, size * 0.15);
  }

  /** 幽灵形状 (圆头 + 波浪底) */
  private drawGhost(size: number, color: number, secondary: number): void {
    // 外层光晕
    this.graphics.fillStyle(color, 0.2);
    this.graphics.fillCircle(0, -size * 0.1, size * 1.4);

    // 头部 (半圆)
    this.graphics.fillStyle(color, 1);
    this.graphics.beginPath();
    this.graphics.arc(0, 0, size, Math.PI, Math.PI * 2);
    this.graphics.lineTo(size, size * 0.6);

    // 波浪底部
    const waveCount = 4;
    const waveW = (size * 2) / waveCount;
    for (let i = 0; i < waveCount; i++) {
      const x1 = size - i * waveW;
      const x2 = size - (i + 1) * waveW;
      const yPeak = i % 2 === 0 ? size * 0.6 : size * 0.3;
      this.graphics.lineTo(x2, yPeak);
    }
    this.graphics.lineTo(-size, 0);
    this.graphics.closePath();
    this.graphics.fillPath();

    // 内层
    this.graphics.fillStyle(secondary, 0.5);
    this.graphics.fillCircle(0, -size * 0.2, size * 0.6);

    // 眼睛
    this.graphics.fillStyle(0xffffff, 0.9);
    this.graphics.fillCircle(-size * 0.3, -size * 0.2, size * 0.15);
    this.graphics.fillCircle(size * 0.3, -size * 0.2, size * 0.15);
    this.graphics.fillStyle(0x000000, 1);
    this.graphics.fillCircle(-size * 0.3, -size * 0.2, size * 0.07);
    this.graphics.fillCircle(size * 0.3, -size * 0.2, size * 0.07);
  }

  /** 多边形 (五边形) */
  private drawPolygon(size: number, color: number, secondary: number): void {
    const sides = 5;
    // 外层
    this.graphics.fillStyle(color, 0.25);
    this.drawRegularPolygon(0, 0, size * 1.3, sides);
    // 主体
    this.graphics.fillStyle(color, 1);
    this.drawRegularPolygon(0, 0, size, sides);
    // 内层
    this.graphics.fillStyle(secondary, 0.7);
    this.drawRegularPolygon(0, 0, size * 0.55, sides);
    // 中心
    this.graphics.fillStyle(0xffffff, 0.5);
    this.graphics.fillCircle(0, 0, size * 0.2);
  }

  /** 花瓣形 */
  private drawFlower(size: number, color: number, secondary: number): void {
    const petals = 6;
    // 外层花瓣
    this.graphics.fillStyle(color, 0.25);
    for (let i = 0; i < petals; i++) {
      const angle = (i / petals) * Math.PI * 2;
      const px = Math.cos(angle) * size * 0.6;
      const py = Math.sin(angle) * size * 0.6;
      this.graphics.fillCircle(px, py, size * 0.75);
    }
    // 主体花瓣
    this.graphics.fillStyle(color, 1);
    for (let i = 0; i < petals; i++) {
      const angle = (i / petals) * Math.PI * 2;
      const px = Math.cos(angle) * size * 0.5;
      const py = Math.sin(angle) * size * 0.5;
      this.graphics.fillCircle(px, py, size * 0.55);
    }
    // 花心
    this.graphics.fillStyle(secondary, 1);
    this.graphics.fillCircle(0, 0, size * 0.4);
    this.graphics.fillStyle(0xffff44, 0.8);
    this.graphics.fillCircle(0, 0, size * 0.2);
  }

  /** 绘制正多边形辅助方法 */
  private drawRegularPolygon(cx: number, cy: number, radius: number, sides: number): void {
    this.graphics.beginPath();
    for (let i = 0; i <= sides; i++) {
      const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) {
        this.graphics.moveTo(x, y);
      } else {
        this.graphics.lineTo(x, y);
      }
    }
    this.graphics.closePath();
    this.graphics.fillPath();
  }

  // ==========================================================
  // BOSS 机制
  // ==========================================================

  /** 初始化 BOSS */
  private initBoss(x: number, y: number): void {
    // 创建魔法阵
    this.createBossMagicCircle();

    // 初始化能力冷却
    const def = this.config as EnemyDef;
    if (def.abilities) {
      for (const ability of def.abilities) {
        if (ability.type === 'shield') {
          this.shieldMaxHp = ability.hp;
          this.shieldHp = ability.hp;
          this.shieldActive = true;
          this.shieldRegenDelay = ability.regenDelay;
          this.shieldRegenTimer = 0;
        }
        if (ability.type === 'teleport') {
          this.abilityCooldowns.set('teleport', 0);
        }
        if (ability.type === 'invisible') {
          this.abilityCooldowns.set('invisible', 0);
        }
        if (ability.type === 'summon') {
          this.abilityCooldowns.set('summon', 0);
        }
      }
    }

    // 出场演出
    this.bossIntroActive = true;
    this.bossIntroTimer = 1500;

    // 屏幕震动
    if (this.scene.cameras && this.scene.cameras.main) {
      this.scene.cameras.main.shake(600, 0.02);
    }

    // 缩放出场动画
    this.container.setScale(0.1);
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1,
      scaleY: 1,
      duration: 1200,
      ease: 'Back.easeOut',
    });

    // 魔法阵淡入
    if (this.magicCircleContainer) {
      this.magicCircleContainer.setScale(0.1);
      this.magicCircleContainer.setAlpha(0);
      this.scene.tweens.add({
        targets: this.magicCircleContainer,
        scale: 1,
        alpha: 1,
        duration: 1500,
        ease: 'Quad.easeOut',
      });
    }

    this.floatBaseY = y;
  }

  /** 创建 BOSS 专属魔法阵 (三环或贴图) */
  private createBossMagicCircle(): void {
    const colors = BOSS_MAGIC_CIRCLE_COLORS[this.config.id] ?? [this.baseColor, this.secondaryColor, 0xffffff];
    const baseRadius = this.config.radius * 2.5;

    this.magicCircleContainer = this.scene.add.container(this.sprite.x, this.sprite.y);
    this.magicCircleContainer.setDepth(3);

    // 检查是否有 BOSS 魔法阵贴图: boss_${id}_circle
    const circleTextureKey = `boss_${this.config.id}_circle`;
    if (this.scene.textures.exists(circleTextureKey)) {
      // 使用魔法阵贴图替代 Graphics 绘制
      const circleImg = this.scene.add.image(0, 0, circleTextureKey);
      circleImg.setOrigin(0.5);
      circleImg.setDepth(3);
      // 缩放贴图到魔法阵显示尺寸 (用 baseRadius * 2 作为目标直径)
      const circleSourceSize = circleImg.width || 256;
      const circleTargetSize = baseRadius * 2;
      circleImg.setScale(circleTargetSize / circleSourceSize);
      this.magicCircleImage = circleImg;
      this.magicCircleContainer.add(circleImg);

      // 同时创建一个用于旋转的占位 Graphics (用于 updateBossMagicCircle 中的旋转逻辑)
      const ring = this.scene.add.graphics();
      ring.setDepth(4);
      this.magicCircleRings.push(ring);
      this.magicCircleContainer.add(ring);
      this.magicCircleRotation.push(0);
    } else {
      // 无魔法阵贴图: 使用 Graphics 绘制三环
      for (let i = 0; i < 3; i++) {
        const ring = this.scene.add.graphics();
        ring.setDepth(3 + i);
        this.drawBossRing(ring, i, baseRadius, colors[i] ?? this.baseColor);
        this.magicCircleRings.push(ring);
        this.magicCircleContainer.add(ring);
        this.magicCircleRotation.push(0);
      }

      // 地面光池
      const groundPool = this.scene.add.graphics();
      groundPool.setDepth(2);
      const poolR = baseRadius * 1.2;
      for (let i = 0; i < 5; i++) {
        const ratio = 1 - i / 5;
        groundPool.fillStyle(colors[0] ?? this.baseColor, 0.08 * ratio);
        groundPool.fillCircle(0, 0, poolR * (1 - i * 0.12));
      }
      this.magicCircleContainer.add(groundPool);
    }
  }

  /** 绘制 BOSS 魔法阵单环 */
  private drawBossRing(ring: Phaser.GameObjects.Graphics, index: number, baseRadius: number, color: number): void {
    ring.clear();
    const r = baseRadius + index * 12;
    const lineW = 3 - index * 0.5;

    // 主圆环
    ring.lineStyle(lineW, color, 0.7);
    ring.beginPath();
    ring.arc(0, 0, r, 0, Math.PI * 2);
    ring.strokePath();

    // 符文点
    const pointCount = 8 + index * 4;
    for (let i = 0; i < pointCount; i++) {
      const angle = (i / pointCount) * Math.PI * 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      ring.fillStyle(color, 0.9);
      ring.fillCircle(px, py, Math.max(1.5, 3 - index * 0.5));
    }

    // 六芒星 (最内环)
    if (index === 0) {
      const innerR = r * 0.5;
      ring.lineStyle(1.5, color, 0.4);
      // 两个三角形组成六芒星
      for (let t = 0; t < 2; t++) {
        const offset = t * Math.PI / 3;
        ring.beginPath();
        for (let i = 0; i <= 3; i++) {
          const a = offset + (i / 3) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(a) * innerR;
          const y = Math.sin(a) * innerR;
          if (i === 0) ring.moveTo(x, y);
          else ring.lineTo(x, y);
        }
        ring.closePath();
        ring.strokePath();
      }
    }

    // 连接线 (中间环)
    if (index === 1) {
      const innerR = r * 0.7;
      ring.lineStyle(1, color, 0.25);
      for (let i = 0; i < 8; i++) {
        const a1 = (i / 8) * Math.PI * 2;
        const a2 = ((i + 3) / 8) * Math.PI * 2;
        ring.beginPath();
        ring.moveTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
        ring.lineTo(Math.cos(a2) * innerR, Math.sin(a2) * innerR);
        ring.strokePath();
      }
    }
  }

  /** 更新 BOSS 魔法阵 */
  private updateBossMagicCircle(delta: number): void {
    if (!this.magicCircleContainer) return;

    const dt = delta / 1000;
    const speeds = [0.4, -0.25, 0.6];

    // 如果使用魔法阵贴图, 旋转贴图 Image; 否则旋转 Graphics 环
    if (this.magicCircleImage) {
      this.magicCircleRotation[0] += speeds[0] * dt;
      this.magicCircleImage.setRotation(this.magicCircleRotation[0]);
    } else {
      for (let i = 0; i < this.magicCircleRings.length; i++) {
        this.magicCircleRotation[i] += speeds[i] * dt;
        this.magicCircleRings[i].setRotation(this.magicCircleRotation[i]);
      }
    }

    // 跟随敌人位置
    this.magicCircleContainer.setPosition(this.sprite.x, this.sprite.y);
  }

  /** 更新 BOSS 能力 */
  private updateBossAbilities(delta: number, playerX: number, playerY: number): void {
    const def = this.config as EnemyDef;
    if (!def.abilities) return;

    for (const ability of def.abilities) {
      this.updateBossAbility(ability, delta, playerX, playerY);
    }
  }

  /** 更新单个 BOSS 能力 */
  private updateBossAbility(ability: EnemyAbility, delta: number, playerX: number, playerY: number): void {
    switch (ability.type) {
      case 'shield':
        this.updateShieldAbility(delta);
        break;
      case 'invisible':
        this.updateInvisibleAbility(delta, ability.duration, ability.cooldown);
        break;
      case 'teleport':
        this.updateTeleportAbility(delta, ability.cooldown, playerX, playerY);
        break;
      case 'enrage':
        this.updateEnrageAbility(ability.trigger.hp_below, ability.buff.speed, ability.buff.damage);
        break;
      case 'summon':
        this.updateSummonAbility(delta, ability.enemy, ability.count, ability.cooldown);
        break;
      case 'regen':
        this.updateRegenAbility(delta, ability.hps);
        break;
      case 'leech':
        // leech 在攻击时触发, 此处不处理
        break;
      default:
        break;
    }
  }

  /** 护盾能力 */
  private updateShieldAbility(delta: number): void {
    if (this.shieldActive && this.shieldHp <= 0) {
      this.shieldActive = false;
      this.shieldRegenTimer = this.shieldRegenDelay;
    }

    if (!this.shieldActive) {
      this.shieldRegenTimer -= delta;
      if (this.shieldRegenTimer <= 0) {
        this.shieldActive = true;
        this.shieldHp = this.shieldMaxHp;
      }
    }
  }

  /** 隐身能力 */
  private updateInvisibleAbility(delta: number, duration: number, cooldown: number): void {
    if (this.invisibleTimer > 0) {
      this.invisibleTimer -= delta;
      // 透明度降低
      this.container.setAlpha(0.3);
      if (this.invisibleTimer <= 0) {
        this.container.setAlpha(1);
        this.abilityCooldowns.set('invisible', cooldown);
      }
    } else {
      const cd = this.abilityCooldowns.get('invisible') ?? 0;
      if (cd > 0) {
        this.abilityCooldowns.set('invisible', cd - delta);
      } else {
        this.invisibleTimer = duration;
      }
    }
  }

  /** 瞬移能力 */
  private updateTeleportAbility(delta: number, cooldown: number, playerX: number, playerY: number): void {
    const cd = this.abilityCooldowns.get('teleport') ?? 0;
    if (cd > 0) {
      this.abilityCooldowns.set('teleport', cd - delta);
      return;
    }

    // 瞬移到玩家附近随机位置
    const angle = Math.random() * Math.PI * 2;
    const dist = 150 + Math.random() * 100;
    const newX = playerX + Math.cos(angle) * dist;
    const newY = playerY + Math.sin(angle) * dist;

    // 生成残影
    this.createAfterimage(this.sprite.x, this.sprite.y);

    // 瞬移
    this.sprite.setPosition(newX, newY);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.reset(newX, newY);

    this.abilityCooldowns.set('teleport', cooldown);
  }

  /** 创建瞬移残影 */
  private createAfterimage(x: number, y: number): void {
    const afterimage = this.scene.add.graphics();
    afterimage.setDepth(4);
    afterimage.setPosition(x, y);

    // 绘制残影轮廓
    const size = this.visualConfig.size;
    afterimage.fillStyle(this.baseColor, 0.4);
    afterimage.fillCircle(0, 0, size);
    afterimage.fillStyle(this.secondaryColor, 0.2);
    afterimage.fillCircle(0, 0, size * 0.6);

    this.teleportAfterimages.push(afterimage);

    // 淡出动画
    this.scene.tweens.add({
      targets: afterimage,
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 400,
      ease: 'Quad.easeOut',
      onComplete: () => {
        afterimage.destroy();
        const idx = this.teleportAfterimages.indexOf(afterimage);
        if (idx >= 0) this.teleportAfterimages.splice(idx, 1);
      },
    });
  }

  /** 狂暴能力 */
  private updateEnrageAbility(hpBelow: number, _speedBuff: number, _damageBuff: number): void {
    if (this.enrageTriggered) return;

    const hpRatio = this.hp / this.maxHp;
    if (hpRatio <= hpBelow) {
      this.enrageTriggered = true;
      this.enrageActive = true;

      // 颜色变红
      this.baseColor = 0xff2222;
      this.secondaryColor = 0xff6666;
      if (this.useTexture && this.enemyImage) {
        // 贴图模式: 用 tint 变红表达狂暴
        this.enemyImage.setTint(0xff4444);
      } else {
        // Graphics 模式: 重绘红色形状
        this.drawGlow();
        this.drawShape();
      }

      // 体型增大
      this.scene.tweens.add({
        targets: this.container,
        scaleX: 1.4,
        scaleY: 1.4,
        duration: 500,
        ease: 'Back.easeOut',
      });

      // 狂暴特效
      this.scene.tweens.add({
        targets: this.glow,
        alpha: { from: 1, to: 0.5 },
        duration: 200,
        yoyo: true,
        repeat: 3,
      });
    }
  }

  /** 召唤能力 */
  private updateSummonAbility(delta: number, enemyId: string, count: number, cooldown: number): void {
    const cd = this.abilityCooldowns.get('summon') ?? 0;
    if (cd > 0) {
      this.abilityCooldowns.set('summon', cd - delta);
      return;
    }

    // 通过 emit 事件通知外部系统召唤小怪
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const dist = this.config.radius + 40;
      const sx = this.sprite.x + Math.cos(angle) * dist;
      const sy = this.sprite.y + Math.sin(angle) * dist;
      this.sprite.emit('summon', enemyId, sx, sy);
    }

    // 召唤特效
    const ring = this.scene.add.graphics();
    ring.setDepth(5);
    ring.setPosition(this.sprite.x, this.sprite.y);
    ring.lineStyle(2, this.baseColor, 0.8);
    ring.beginPath();
    ring.arc(0, 0, this.config.radius * 1.5, 0, Math.PI * 2);
    ring.strokePath();

    this.scene.tweens.add({
      targets: ring,
      scale: 2,
      alpha: 0,
      duration: 500,
      onComplete: () => ring.destroy(),
    });

    this.abilityCooldowns.set('summon', cooldown);
  }

  /** 持续回血能力 */
  private updateRegenAbility(delta: number, hps: number): void {
    this.regenAccumulator += hps * (delta / 1000);
    if (this.regenAccumulator >= 1) {
      const heal = Math.floor(this.regenAccumulator);
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.regenAccumulator -= heal;

      // 绿色粒子效果
      if (Math.random() < 0.3) {
        this.emitRegenParticle();
      }
    }
  }

  /** 发射回血粒子 */
  private emitRegenParticle(): void {
    const particle = this.scene.add.graphics();
    particle.setDepth(6);
    const angle = Math.random() * Math.PI * 2;
    const startR = this.config.radius * 0.5;
    const px = this.sprite.x + Math.cos(angle) * startR;
    const py = this.sprite.y + Math.sin(angle) * startR;
    particle.setPosition(px, py);
    particle.fillStyle(0x44ff44, 0.8);
    particle.fillCircle(0, 0, 2);
    particle.fillStyle(0x44ff44, 0.3);
    particle.fillCircle(0, 0, 4);

    this.scene.tweens.add({
      targets: particle,
      y: py - 20,
      alpha: 0,
      duration: 600,
      ease: 'Quad.easeOut',
      onComplete: () => particle.destroy(),
    });
  }

  /** 触发吸血效果 */
  triggerLeech(damageDealt: number): void {
    const def = this.config as EnemyDef;
    if (!def.abilities) return;
    const leechAbility = def.abilities.find((a) => a.type === 'leech');
    if (!leechAbility || leechAbility.type !== 'leech') return;

    const healAmount = Math.floor(damageDealt * leechAbility.pct);
    if (healAmount > 0) {
      this.hp = Math.min(this.maxHp, this.hp + healAmount);
      this.updateHpBar();

      // 吸血粒子效果
      const particle = this.scene.add.graphics();
      particle.setDepth(6);
      particle.fillStyle(0xff4444, 0.8);
      particle.fillCircle(this.sprite.x, this.sprite.y, 3);
      this.scene.tweens.add({
        targets: particle,
        alpha: 0,
        scale: 2,
        duration: 300,
        onComplete: () => particle.destroy(),
      });
    }
  }

  /** BOSS 死亡大爆炸 */
  private bossDeathExplosion(): void {
    const colors = BOSS_MAGIC_CIRCLE_COLORS[this.config.id] ?? [this.baseColor, this.secondaryColor, 0xffffff];

    // 多波爆炸粒子
    for (let wave = 0; wave < 3; wave++) {
      this.scene.time.delayedCall(wave * 200, () => {
        const count = 20 + wave * 10;
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
          const speed = 100 + Math.random() * 150;
          const color = colors[Math.floor(Math.random() * colors.length)] ?? this.baseColor;
          this.createExplosionParticle(this.sprite.x, this.sprite.y, angle, speed, color);
        }
      });
    }

    // 冲击波
    for (let i = 0; i < 3; i++) {
      const shockwave = this.scene.add.graphics();
      shockwave.setDepth(5);
      shockwave.setPosition(this.sprite.x, this.sprite.y);
      shockwave.lineStyle(3, colors[i] ?? this.baseColor, 0.8);
      shockwave.beginPath();
      shockwave.arc(0, 0, 10, 0, Math.PI * 2);
      shockwave.strokePath();

      this.scene.tweens.add({
        targets: shockwave,
        scale: 8 + i * 2,
        alpha: 0,
        duration: 800 + i * 200,
        ease: 'Quad.easeOut',
        onComplete: () => shockwave.destroy(),
      });
    }

    // 屏幕震动
    if (this.scene.cameras && this.scene.cameras.main) {
      this.scene.cameras.main.shake(500, 0.04);
    }
  }

  /** 创建爆炸粒子 */
  private createExplosionParticle(x: number, y: number, angle: number, speed: number, color: number): void {
    const particle = this.scene.add.graphics();
    particle.setDepth(6);
    particle.setPosition(x, y);
    particle.fillStyle(color, 0.9);
    particle.fillCircle(0, 0, 3 + Math.random() * 3);
    particle.fillStyle(color, 0.3);
    particle.fillCircle(0, 0, 6 + Math.random() * 4);

    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const life = 600 + Math.random() * 400;

    this.scene.tweens.add({
      targets: particle,
      x: x + vx * (life / 1000),
      y: y + vy * (life / 1000),
      alpha: 0,
      scaleX: 0.3,
      scaleY: 0.3,
      duration: life,
      ease: 'Quad.easeOut',
      onComplete: () => particle.destroy(),
    });
  }

  // ==========================================================
  // 公共接口 (保持不变)
  // ==========================================================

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

  /** 是否为 BOSS */
  isBossEnemy(): boolean {
    return this.isBoss;
  }

  /** 受到伤害 */
  takeDamage(amount: number): boolean {
    if (!this.alive) return false;

    // BOSS 护盾吸收伤害
    if (this.isBoss && this.shieldActive && this.shieldHp > 0) {
      this.shieldHp -= amount;
      if (this.shieldHp <= 0) {
        this.shieldActive = false;
        this.shieldRegenTimer = this.shieldRegenDelay;
      }
      this.updateHpBar();
      // 护盾受击视觉
      this.scene.tweens.add({
        targets: this.glow,
        alpha: { from: 1, to: 0.4 },
        duration: 50,
        yoyo: true,
      });
      return false;
    }

    this.hp -= amount;
    this.updateHpBar();

    // 受伤红色闪烁
    this.hitFlashTimer = 100;
    if (this.useTexture && this.enemyImage) {
      // 贴图模式: 用 setTint 变红
      this.enemyImage.setTint(0xff0000);
    } else {
      // Graphics 模式: 用 drawShape 重绘红色
      this.drawShape();
    }

    // container 闪烁
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0.3,
      duration: 50,
      yoyo: true,
      onComplete: () => {
        this.container.setAlpha(1);
      },
    });

    if (this.hp <= 0) {
      this.alive = false;

      // BOSS 死亡大爆炸
      if (this.isBoss) {
        this.bossDeathExplosion();
      }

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

    // BOSS 出场期间不行动
    if (this.bossIntroActive) {
      this.bossIntroTimer -= delta;
      if (this.bossIntroTimer <= 0) {
        this.bossIntroActive = false;
      } else {
        // 仍需更新视觉
        this.updateVisual(delta);
        this.updateHpBar();
        return;
      }
    }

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
      this.updateVisual(delta);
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
        // 保持距离, 到 attackRange 时射击
        const range = this.config.attackRange || 300;
        if (dist < range * 0.7) {
          // 太近, 后退
          if (dist > 0) {
            body.setVelocity(
              -(dx / dist) * effectiveSpeed,
              -(dy / dist) * effectiveSpeed,
            );
          }
        } else if (dist > range) {
          // 太远, 接近
          if (dist > 0) {
            body.setVelocity(
              (dx / dist) * effectiveSpeed,
              (dy / dist) * effectiveSpeed,
            );
          }
        } else {
          // 在射程内, 停止并射击
          body.setVelocity(0, 0);
          this.attackTimer -= delta;
          if (this.attackTimer <= 0) {
            this.attackTimer = this.config.attackCooldown || 2000;
            // 发射弹幕事件
            this.sprite.emit('attack', this.sprite.x, this.sprite.y, playerX, playerY);

            // BOSS 吸血: 攻击时触发 leech
            if (this.isBoss) {
              const def = this.config as EnemyDef;
              const leechAbility = def.abilities?.find((a) => a.type === 'leech');
              if (leechAbility && leechAbility.type === 'leech') {
                this.triggerLeech(this.config.damage);
              }
            }
          }
        }
        break;
      }
      case 'teleport': {
        // teleport behavior: 追逐 + 偶尔瞬移
        if (dist > 0) {
          body.setVelocity(
            (dx / dist) * effectiveSpeed,
            (dy / dist) * effectiveSpeed,
          );
        }
        break;
      }
      case 'summoner': {
        // summoner behavior: 保持距离 + 召唤
        const range = 250;
        if (dist < range * 0.5) {
          if (dist > 0) {
            body.setVelocity(
              -(dx / dist) * effectiveSpeed,
              -(dy / dist) * effectiveSpeed,
            );
          }
        } else if (dist > range) {
          if (dist > 0) {
            body.setVelocity(
              (dx / dist) * effectiveSpeed,
              (dy / dist) * effectiveSpeed,
            );
          }
        } else {
          body.setVelocity(0, 0);
        }
        break;
      }
      case 'shielder': {
        // shielder behavior: 追逐
        if (dist > 0) {
          body.setVelocity(
            (dx / dist) * effectiveSpeed,
            (dy / dist) * effectiveSpeed,
          );
        }
        break;
      }
    }

    // BOSS 能力更新
    if (this.isBoss) {
      this.updateBossAbilities(delta, playerX, playerY);
      this.updateBossMagicCircle(delta);
    }

    // 更新视觉动画
    this.updateVisual(delta);

    this.updateHpBar();
  }

  /** 更新视觉动画 (旋转 + 呼吸脉冲 + 受伤闪烁 + 危险预警) */
  private updateVisual(delta: number): void {
    const dt = delta / 1000;

    // 缓慢自转
    this.rotationAngle += dt * 0.8;
    if (this.useTexture && this.enemyImage) {
      // 贴图模式: 旋转 Image
      this.enemyImage.setRotation(this.rotationAngle);
    } else {
      // Graphics 模式: 旋转 graphics
      this.graphics.setRotation(this.rotationAngle);
    }

    // 呼吸脉冲 (scale 缩放)
    this.pulseTime += dt * 2;
    const pulseScale = 1 + Math.sin(this.pulseTime) * 0.08;
    this.glow.setScale(pulseScale);

    // 受伤闪烁计时
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0) {
        if (this.useTexture && this.enemyImage) {
          // 贴图模式: 清除 tint 恢复正常
          this.enemyImage.clearTint();
        } else {
          // Graphics 模式: 重绘恢复颜色
          this.drawShape();
        }
      }
    }

    // 危险预警：距离玩家很近时，红色脉冲闪烁
    if (this.dangerWarning) {
      this.dangerFlashTimer += delta;
      const flashAlpha = Math.abs(Math.sin(this.dangerFlashTimer / 150)) * 0.5;
      this.glow.setAlpha(0.5 + flashAlpha);
    } else {
      this.glow.setAlpha(1);
    }

    // 同步容器位置到 sprite 物理位置
    this.container.setPosition(this.sprite.x, this.sprite.y);
  }

  /** 设置危险预警状态（由GameScene根据距离设置） */
  setDangerWarning(danger: boolean): void {
    this.dangerWarning = danger;
    if (!danger) {
      this.dangerFlashTimer = 0;
      this.glow.setAlpha(1);
    }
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

    // BOSS 护盾条
    if (this.isBoss && this.shieldMaxHp > 0) {
      const shieldY = barY - 6;
      this.hpBar.fillStyle(0x000000, 0.4);
      this.hpBar.fillRect(barX - 1, shieldY - 1, barWidth + 2, 4);

      const shieldRatio = Math.max(0, this.shieldHp / this.shieldMaxHp);
      if (this.shieldActive && shieldRatio > 0) {
        this.hpBar.fillStyle(0x44aaff, 0.9);
        this.hpBar.fillRect(barX, shieldY, barWidth * shieldRatio, 3);
      }
    }
  }

  /** 重置 (对象池复用) */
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
    this.hitFlashTimer = 0;
    this.rotationAngle = 0;
    this.pulseTime = 0;

    // 重置视觉配置
    const def = config as EnemyDef;
    this.isBoss = def.variant === 'boss';
    this.visualConfig = ENEMY_VISUAL_CONFIG[config.id] ?? {
      shape: 'oval',
      size: config.radius,
      color: def.color ?? 0xcccccc,
      secondaryColor: 0xffffff,
      glowAlpha: 0.3,
    };
    this.baseColor = this.visualConfig.color;
    this.secondaryColor = this.visualConfig.secondaryColor;

    // 重新检查贴图: 普通敌人 enemy_${id}, BOSS boss_${id}
    const newTextureKey = this.isBoss ? `boss_${config.id}` : `enemy_${config.id}`;
    const newUseTexture = this.scene.textures.exists(newTextureKey);

    // 如果贴图模式发生变化, 需要重新创建渲染组件
    if (newUseTexture !== this.useTexture) {
      // 销毁旧 enemyImage (如果存在)
      if (this.enemyImage) {
        this.container.remove(this.enemyImage);
        this.enemyImage.destroy();
        this.enemyImage = null;
      }
      // 显示 graphics (之前在贴图模式下被隐藏)
      this.graphics.setVisible(true);

      if (newUseTexture) {
        // 切换到贴图模式
        this.useTexture = true;
        const displaySize = config.radius * 2;
        const img = this.scene.add.image(0, 0, newTextureKey);
        img.setOrigin(0.5);
        const sourceW = img.width || (this.isBoss ? 256 : 128);
        img.setScale(displaySize / sourceW);
        img.setDepth(5);
        this.enemyImage = img;
        this.container.add(this.enemyImage);
        // 隐藏 graphics (贴图模式不需要)
        this.graphics.setVisible(false);
      } else {
        // 切换到 Graphics 模式
        this.useTexture = false;
      }
    } else if (this.useTexture && this.enemyImage) {
      // 贴图模式不变, 但需要更新贴图 key 和缩放
      if (this.enemyImage.texture.key !== newTextureKey) {
        this.enemyImage.setTexture(newTextureKey);
      }
      const displaySize = config.radius * 2;
      const sourceW = this.enemyImage.width || (this.isBoss ? 256 : 128);
      this.enemyImage.setScale(displaySize / sourceW);
      // 清除可能的 tint
      this.enemyImage.clearTint();
    }

    // 重置 BOSS 状态
    this.bossIntroActive = false;
    this.enrageActive = false;
    this.enrageTriggered = false;
    this.shieldActive = false;
    this.shieldHp = 0;
    this.shieldMaxHp = 0;
    this.invisibleTimer = 0;
    this.regenAccumulator = 0;
    this.abilityCooldowns.clear();

    // 重置危险预警
    this.dangerWarning = false;
    this.dangerFlashTimer = 0;

    // 清理残影
    for (const afterimage of this.teleportAfterimages) {
      if (afterimage) afterimage.destroy();
    }
    this.teleportAfterimages = [];

    // 清理旧魔法阵 (包括魔法阵贴图 Image)
    if (this.magicCircleContainer) {
      this.magicCircleContainer.destroy();
      this.magicCircleContainer = null;
      this.magicCircleRings = [];
      this.magicCircleRotation = [];
      this.magicCircleImage = null;
    }

    this.sprite
      .setPosition(x, y)
      .setActive(true)
      .setVisible(false) // sprite 始终不可见
      .setAlpha(1);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.reset(x, y);
    body.setVelocity(0, 0);

    // 重置 container
    this.container.setPosition(x, y);
    this.container.setActive(true);
    this.container.setVisible(true);
    this.container.setAlpha(1);
    this.container.setScale(1);

    this.floatBaseY = y;

    // 重绘
    this.drawGlow();
    this.drawShape();

    // BOSS 重新初始化
    if (this.isBoss) {
      this.initBoss(x, y);
    }

    this.updateHpBar();
  }

  /** 停用 (对象池) */
  deactivate(): void {
    this.alive = false;
    this.sprite.setActive(false);
    // sprite 始终不可见, 无需 setVisible(false)
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);

    this.container.setActive(false);
    this.container.setVisible(false);

    // 清除贴图 tint (防止下次复用时残留)
    if (this.enemyImage) {
      this.enemyImage.clearTint();
    }

    if (this.magicCircleContainer) {
      this.magicCircleContainer.setVisible(false);
    }

    // 清理残影
    for (const afterimage of this.teleportAfterimages) {
      if (afterimage) afterimage.destroy();
    }
    this.teleportAfterimages = [];

    this.hpBar.clear();
  }

  /** 销毁 */
  destroy(): void {
    // 清理残影
    for (const afterimage of this.teleportAfterimages) {
      if (afterimage) afterimage.destroy();
    }
    this.teleportAfterimages = [];

    if (this.magicCircleContainer) {
      this.magicCircleContainer.destroy();
      this.magicCircleContainer = null;
    }
    this.magicCircleImage = null;

    // enemyImage 已作为 container 的子对象, 会被 container.destroy() 级联销毁
    this.enemyImage = null;

    this.graphics.destroy();
    this.glow.destroy();
    this.container.destroy();
    this.sprite.destroy();
    this.hpBar.destroy();
  }
}
