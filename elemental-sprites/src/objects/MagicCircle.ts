import * as Phaser from 'phaser';
import { DEFAULT_MAGIC_CIRCLE } from '../config/visual-config';
import type { ElementType } from '../types';
import { ELEMENTS } from '../config/elements';

/**
 * 魔法阵环的联合类型 — Image (贴图) 或 Graphics (回退)
 */
type RingObject = Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;

/**
 * 魔法阵 — 三层旋转圆环 + 地面光池
 * 与施法、升级、受击等事件联动产生视觉效果
 *
 * 贴图优先: inner/middle/outer 使用 magic_circle_inner/middle/outer 贴图，
 * 若贴图不可用则回退到 Graphics 绘制。
 * groundPool (地面光池) 和 lightPillar (施法光柱) 始终使用 Graphics。
 */
export class MagicCircle {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private rings: RingObject[] = [];
  private groundPool: Phaser.GameObjects.Graphics;
  private lightPillar: Phaser.GameObjects.Graphics;
  private config = DEFAULT_MAGIC_CIRCLE;
  private currentElementColor: number = 0x8a7cf0;
  private rotationAngles: number[] = [];
  private isCasting = false;
  private castTimer = 0;
  private baseScale = 1;
  private speedMultiplier = 1; // 旋转速度倍率 (施法加速时 >1)
  private speedBoostTimer = 0; // 加速/反向持续时间
  private isCracked = false; // 是否处于崩裂消散状态

  // 贴图模式标记
  private useTextureRings: boolean;

  // 贴图 key 列表
  private ringTextureKeys = [
    'magic_circle_inner',
    'magic_circle_middle',
    'magic_circle_outer',
  ];

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.container = scene.add.container(x, y);
    this.container.setDepth(3);

    // 检测贴图是否可用 (检测第一个即可，三者通常一起加载)
    this.useTextureRings = scene.textures.exists('magic_circle_inner');

    // 初始化旋转角度
    for (let i = 0; i < this.config.ringCount; i++) {
      this.rotationAngles.push(0);
    }

    // 地面光池 (始终使用 Graphics)
    this.groundPool = scene.add.graphics();
    this.groundPool.setDepth(2);
    this.drawGroundPool(0x8a7cf0, this.config.groundPoolAlpha);

    // 三层圆环 — 放入 container 中，跟随 container 移动
    for (let i = 0; i < this.config.ringCount; i++) {
      const textureKey = this.ringTextureKeys[i];
      if (this.useTextureRings && scene.textures.exists(textureKey)) {
        const ring = scene.add.image(0, 0, textureKey);
        ring.setBlendMode(Phaser.BlendModes.ADD);
        ring.setAlpha(0.9);
        ring.setScale(1.0); // 原始大小，不过度放大
        this.rings.push(ring);
      } else {
        const ring = scene.add.graphics();
        this.rings.push(ring);
        this.drawRing(ring, i, this.config.ringColors[i]);
      }
      // 关键: 将 ring 加入 container, 否则 setPosition 无法移动它
      this.container.add(this.rings[i]);
    }

    // 光柱（施法时显示，始终使用 Graphics）
    this.lightPillar = scene.add.graphics();
    this.lightPillar.setDepth(4);
    this.lightPillar.setVisible(false);
  }

  /** 绘制地面光池 */
  private drawGroundPool(color: number, alpha: number): void {
    this.groundPool.clear();
    const r = this.config.groundPoolRadius;

    // 外圈渐变 — 提高alpha确保可见
    for (let i = 0; i < 5; i++) {
      const ratio = 1 - i / 5;
      this.groundPool.fillStyle(color, alpha * ratio * 0.8);
      this.groundPool.fillCircle(0, 0, r * (1 - i * 0.12));
    }
  }

  /** 绘制单层圆环 (Graphics 回退) */
  private drawRing(ring: Phaser.GameObjects.Graphics, index: number, color: number): void {
    ring.clear();
    const r = this.config.radius + index * 6;
    const lineW = 3 - index * 0.5;

    // 主圆环
    ring.lineStyle(lineW, color, 0.9);
    ring.beginPath();
    ring.arc(0, 0, r, 0, Math.PI * 2);
    ring.strokePath();

    // 圆环上的符文点（6-12个）
    const pointCount = 6 + index * 3;
    for (let i = 0; i < pointCount; i++) {
      const angle = (i / pointCount) * Math.PI * 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      const dotSize = 3 - index * 0.5;

      ring.fillStyle(color, 1);
      ring.fillCircle(px, py, Math.max(1.5, dotSize));
    }
  }

  /** 设置元素颜色 */
  setElement(element: ElementType): void {
    const el = ELEMENTS[element];
    this.currentElementColor = el.color;

    // 重绘地面光池
    this.drawGroundPool(el.color, this.config.groundPoolAlpha);

    // 圆环变色
    const colors = [
      el.color,
      el.secondaryColor,
      0xffffff,
    ];

    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      if (ring instanceof Phaser.GameObjects.Image) {
        // 贴图模式: 用 tint 变色
        ring.setTint(colors[i] ?? el.color);
      } else {
        // Graphics 回退: 重绘
        this.drawRing(ring, i, colors[i] ?? el.color);
      }
    }
  }

  /** 施法联动 — 光柱喷射 + 魔法阵微膨胀 + 随机特效 */
  triggerCast(element: ElementType): void {
    this.isCasting = true;
    this.castTimer = 400;

    const el = ELEMENTS[element];

    // 魔法阵微膨胀 (幅度小)
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 200,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    // 光柱
    this.lightPillar.clear();
    this.lightPillar.setVisible(true);
    this.lightPillar.setAlpha(1);

    // 光柱渐变
    const pillarHeight = 80;
    for (let i = 0; i < 5; i++) {
      const ratio = 1 - i / 5;
      this.lightPillar.fillStyle(el.color, 0.15 * ratio);
      this.lightPillar.fillRect(-12 + i * 2, -pillarHeight, 24 - i * 4, pillarHeight);
    }

    this.scene.tweens.add({
      targets: this.lightPillar,
      alpha: 0,
      duration: 400,
      onComplete: () => this.lightPillar.setVisible(false),
    });

    // 随机施法特效 — 40% 概率触发其中一种，60% 静默旋转
    if (this.isCracked) return; // 崩裂恢复期间不触发新特效

    const roll = Math.random();
    if (roll < 0.10) {
      // 10%: 加速旋转
      this.speedMultiplier = 3.0;
      this.speedBoostTimer = 800;
    } else if (roll < 0.20) {
      // 10%: 反向旋转
      this.speedMultiplier = -2.0;
      this.speedBoostTimer = 800;
    } else if (roll < 0.30) {
      // 10%: 崩裂消散后恢复 (期间不再触发特效)
      this.triggerCrackAndRecover(el.color);
    } else if (roll < 0.40) {
      // 10%: 随子弹飞走 — 魔法阵快速收缩后弹回
      this.scene.tweens.add({
        targets: this.container,
        scaleX: 0.7,
        scaleY: 0.7,
        alpha: 0.3,
        duration: 150,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }
    // 60%: 无特效，安静旋转
  }

  /** 崩裂消散后恢复 — 碎裂粒子 + 淡出 + 延迟恢复 */
  private triggerCrackAndRecover(color: number): void {
    this.isCracked = true;
    const cx = this.container.x;
    const cy = this.container.y;

    // 碎裂粒子 — 8 个碎片向外飞散
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const shard = this.scene.add.graphics();
      shard.setDepth(4);
      shard.setPosition(cx, cy);
      shard.fillStyle(color, 0.8);
      shard.fillCircle(0, 0, 2 + Math.random() * 2);
      shard.fillStyle(0xffffff, 0.4);
      shard.fillCircle(0, 0, 1);

      const dist = 25 + Math.random() * 20;
      this.scene.tweens.add({
        targets: shard,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        alpha: 0,
        rotation: Math.random() * Math.PI * 2,
        duration: 500 + Math.random() * 200,
        ease: 'Quad.easeOut',
        onComplete: () => shard.destroy(),
      });
    }

    // 魔法阵淡出
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0.1,
      duration: 300,
      ease: 'Quad.easeOut',
    });

    // 800ms 后恢复
    this.scene.tweens.add({
      targets: this.container,
      alpha: 1,
      duration: 600,
      delay: 400,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.isCracked = false;
      },
    });
  }

  /** 升级联动 — 金色三层扩散光环 */
  triggerLevelUp(): void {
    const cx = this.container.x;
    const cy = this.container.y;
    for (let i = 0; i < 3; i++) {
      const ring = this.scene.add.graphics();
      ring.setDepth(5);
      ring.setPosition(cx, cy);

      this.scene.tweens.add({
        targets: ring,
        delay: i * 150,
        duration: 800,
        onUpdate: () => {
          ring.clear();
          const progress = (this.scene.time.now % 800) / 800;
          const r = 30 + progress * 60;
          const alpha = 1 - progress;
          ring.lineStyle(3, 0xffd700, alpha);
          ring.beginPath();
          ring.arc(0, 0, r, 0, Math.PI * 2);
          ring.strokePath();
        },
        onComplete: () => ring.destroy(),
      });
    }
  }

  /** 受击联动 — 碎裂波纹 + 红色闪烁 */
  triggerHit(): void {
    const cx = this.container.x;
    const cy = this.container.y;

    // 红色闪烁
    this.scene.tweens.add({
      targets: this.groundPool,
      alpha: { from: 1, to: 0.3 },
      duration: 100,
      yoyo: true,
    });

    // 碎裂波纹
    const shard = this.scene.add.graphics();
    shard.setDepth(5);
    shard.setPosition(cx, cy);
    shard.lineStyle(2, 0xff4444, 0.8);
    shard.beginPath();
    shard.arc(0, 0, this.config.radius, 0, Math.PI * 2);
    shard.strokePath();

    this.scene.tweens.add({
      targets: shard,
      scale: 2,
      alpha: 0,
      duration: 300,
      onComplete: () => shard.destroy(),
    });
  }

  /** 设置位置 */
  setPosition(x: number, y: number): void {
    this.container.setPosition(x, y);
    this.groundPool.setPosition(x, y);
    this.lightPillar.setPosition(x, y);
  }

  /** 设置缩放 */
  setScale(scale: number): void {
    this.baseScale = scale;
    this.container.setScale(scale);
  }

  /** 更新 — 旋转圆环 */
  update(delta: number): void {
    const dt = delta / 1000;

    // 速度倍率计时 (加速/反向旋转)
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer -= delta;
      if (this.speedBoostTimer <= 0) {
        this.speedMultiplier = 1;
      }
    }

    // 旋转圆环 (Image 和 Graphics 都支持 setRotation)
    for (let i = 0; i < this.rings.length; i++) {
      this.rotationAngles[i] += this.config.rotationSpeeds[i] * this.speedMultiplier * dt;
      this.rings[i].setRotation(this.rotationAngles[i]);
    }

    // 施法计时
    if (this.isCasting) {
      this.castTimer -= delta;
      if (this.castTimer <= 0) {
        this.isCasting = false;
      }
    }
  }

  /** 销毁 */
  destroy(): void {
    this.rings.forEach((r) => r.destroy());
    this.groundPool.destroy();
    this.lightPillar.destroy();
    this.container.destroy();
  }
}
