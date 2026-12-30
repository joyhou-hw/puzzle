import * as Phaser from 'phaser';
import type { ElementType } from '../types';
import { ELEMENTS } from '../config/elements';
import type { Player } from './Player';
import type { MagicCircle } from './MagicCircle';
import type { SatelliteSystem } from './ElementSatellite';
import type { ParticleSystem } from '../effects/ParticleSystem';

/**
 * 精灵事件类型 — 10种游戏事件
 */
export type SpriteEvent =
  | 'move'
  | 'cast'
  | 'levelup'
  | 'hit'
  | 'switch'
  | 'reaction'
  | 'death'
  | 'revive'
  | 'lowhp'
  | 'fullmana';

/**
 * switch 事件的数据结构
 */
export interface SwitchEventData {
  oldElement: ElementType;
  newElement: ElementType;
}

/**
 * reaction 事件的数据结构
 */
export interface ReactionEventData {
  type: string;
  color: number;
}

/**
 * move 事件的数据结构
 */
export interface MoveEventData {
  vx: number;
  vy: number;
}

/**
 * 事件数据联合类型
 */
export type SpriteEventData = SwitchEventData | ReactionEventData | MoveEventData | Record<string, unknown>;

/**
 * 视觉组件引用 — 从 Player.getVisualRefs() 获取
 * 联合类型: Image (贴图模式) 或 Graphics (回退模式)
 */
interface VisualRefs {
  container: Phaser.GameObjects.Container;
  coreSphere: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
  energyShell: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
  aura: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
}

/**
 * SpriteStateController — 精灵状态动效联动总控
 *
 * 统一管理 10 种游戏事件对应的全套视觉联动效果:
 *  1. 'move'      — 移动: 核心球轻微倾斜, 光晕拖尾
 *  2. 'cast'      — 施法: 魔法阵光柱 + 核心球放大 + 能量壳扩散波
 *  3. 'levelup'   — 升级: 魔法阵金色环 + 全体放大 + 粒子爆发
 *  4. 'hit'       — 受击: 红色闪烁 + 魔法阵裂纹波 + 屏幕轻微震动
 *  5. 'switch'    — 元素切换: 魔法阵颜色过渡 + 卫星飞入飞出 + 粒子切换
 *  6. 'reaction'  — 元素反应: 反应特效(根据反应类型不同颜色)
 *  7. 'death'     — 死亡: 核心球碎裂 + 全体淡出 + 大爆炸粒子
 *  8. 'revive'    — 复活: 核心球重组 + 光晕展开 + 金色粒子
 *  9. 'lowhp'     — 低血量: 红色脉冲警告 + 屏幕边缘红光 (持续效果)
 * 10. 'fullmana'  — 满蓝: 蓝色闪光 + 能量壳明亮
 */
export class SpriteStateController {
  private scene: Phaser.Scene;
  private player: Player;
  private magicCircle: MagicCircle;
  private satelliteSystem: SatelliteSystem;
  private particleSystem: ParticleSystem;
  private visualRefs: VisualRefs;

  private active = true;
  private disposed = false;

  // ---- 持续状态效果 ----
  private lowHpActive = false;
  private lowHpPulseTimer = 0;
  private lowHpOverlay: Phaser.GameObjects.Graphics | null = null;

  // ---- move 效果追踪 ----
  private moveTween: Phaser.Tweens.Tween | null = null;

  // ---- hit 防抖 ----
  private hitDebounceTimer = 0;
  private readonly hitDebounceDuration = 300; // ms

  // ===================================================================
  // 构造
  // ===================================================================

  constructor(
    scene: Phaser.Scene,
    player: Player,
    magicCircle: MagicCircle,
    satelliteSystem: SatelliteSystem,
    particleSystem: ParticleSystem,
  ) {
    this.scene = scene;
    this.player = player;
    this.magicCircle = magicCircle;
    this.satelliteSystem = satelliteSystem;
    this.particleSystem = particleSystem;
    this.visualRefs = player.getVisualRefs();
  }

  // ===================================================================
  // 公共接口
  // ===================================================================

  /**
   * 触发视觉事件
   * @param eventType 事件类型
   * @param data 附加数据 (switch 需要 {oldElement, newElement}, reaction 需要 {type, color}, move 需要 {vx, vy})
   */
  triggerEvent(eventType: SpriteEvent, data?: SpriteEventData): void {
    if (!this.active || this.disposed) return;

    switch (eventType) {
      case 'move':
        this.triggerMove(data as MoveEventData);
        break;
      case 'cast':
        this.triggerCast();
        break;
      case 'levelup':
        this.triggerLevelUp();
        break;
      case 'hit':
        this.triggerHit();
        break;
      case 'switch':
        this.triggerSwitch(data as SwitchEventData);
        break;
      case 'reaction':
        this.triggerReaction(data as ReactionEventData);
        break;
      case 'death':
        this.triggerDeath();
        break;
      case 'revive':
        this.triggerRevive();
        break;
      case 'lowhp':
        // lowhp 是持续效果，在 update 中处理
        this.lowHpActive = true;
        this.activateLowHpOverlay();
        break;
      case 'fullmana':
        this.triggerFullMana();
        break;
    }
  }

  /**
   * 更新持续效果（低血量脉冲等状态效果）
   * 应在每帧调用
   */
  update(delta: number): void {
    if (!this.active || this.disposed) return;

    // hit 防抖倒计时
    if (this.hitDebounceTimer > 0) {
      this.hitDebounceTimer -= delta;
    }

    // 低血量持续脉冲
    if (this.lowHpActive) {
      this.updateLowHp(delta);
    }

    // 检查是否应该取消低血量状态
    const hpRatio = this.player.stats.hp / this.player.stats.maxHp;
    if (hpRatio >= 0.3 && this.lowHpActive) {
      this.deactivateLowHp();
    }
  }

  /**
   * 总开关
   */
  setActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.deactivateLowHp();
    }
  }

  /**
   * 清理资源
   */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    this.deactivateLowHp();

    if (this.moveTween) {
      this.moveTween.stop();
      this.moveTween = null;
    }
  }

  // ===================================================================
  // 1. move — 移动: 核心球轻微倾斜, 光晕拖尾
  // ===================================================================

  private triggerMove(data?: MoveEventData): void {
    const { container, aura } = this.visualRefs;
    const vx = data?.vx ?? 0;
    const vy = data?.vy ?? 0;
    const speed = Math.sqrt(vx * vx + vy * vy);

    // 静止时恢复
    if (speed < 0.01) {
      if (this.moveTween) {
        this.moveTween.stop();
        this.moveTween = null;
      }
      this.scene.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 200,
        ease: 'Quad.easeOut',
      });
      this.scene.tweens.add({
        targets: aura,
        alpha: 0.15,
        duration: 200,
      });
      return;
    }

    // 根据 x 方向设置轻微倾斜（通过 scaleX 模拟 skew 效果）
    const tiltX = Phaser.Math.Clamp(vx * 0.05, -0.15, 0.15);
    const stretchY = 1 + Math.abs(vy) * 0.02;

    if (this.moveTween) {
      this.moveTween.stop();
    }
    this.moveTween = this.scene.tweens.add({
      targets: container,
      scaleX: 1 + tiltX,
      scaleY: stretchY,
      duration: 150,
      ease: 'Quad.easeOut',
    });

    // 光晕 alpha 随速度变化
    const auraAlpha = Phaser.Math.Clamp(0.15 + speed * 0.15, 0.15, 0.5);
    this.scene.tweens.add({
      targets: aura,
      alpha: auraAlpha,
      duration: 150,
    });
  }

  // ===================================================================
  // 2. cast — 施法: 魔法阵光柱 + 核心球放大 + 能量壳扩散波
  // ===================================================================

  private triggerCast(): void {
    const { coreSphere, energyShell } = this.visualRefs;

    // 魔法阵光柱
    this.magicCircle.triggerCast(this.player.stats.currentElement);

    // 核心球透明度闪烁 (不缩放)
    this.scene.tweens.add({
      targets: coreSphere,
      alpha: 0.4,
      duration: 60,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => {
        (coreSphere as Phaser.GameObjects.Image).setAlpha(1);
      },
    });

    // 能量壳层扩散波 — 仅透明度变化，不缩放
    this.scene.tweens.add({
      targets: energyShell,
      alpha: 0.6,
      duration: 120,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        (energyShell as Phaser.GameObjects.Image).setAlpha(1);
      },
    });
  }

  // ===================================================================
  // 3. levelup — 升级: 魔法阵金色环 + 全体放大 + 粒子爆发
  // ===================================================================

  private triggerLevelUp(): void {
    const { container } = this.visualRefs;

    // 魔法阵金色扩散环
    this.magicCircle.triggerLevelUp();

    // container scale 1 -> 1.3 -> 1
    this.scene.tweens.add({
      targets: container,
      scaleX: 1.3,
      scaleY: 1.3,
      duration: 300,
      yoyo: true,
      ease: 'Back.easeOut',
    });

    // 粒子爆发 20 个
    this.particleSystem.emitBurst(
      this.player.x,
      this.player.y,
      0xffd700,
      20,
      100,
    );
  }

  // ===================================================================
  // 4. hit — 受击: 红色闪烁 + 魔法阵裂纹波 + 屏幕轻微震动
  // ===================================================================

  private triggerHit(): void {
    // 防抖 — 300ms 内只触发一次
    if (this.hitDebounceTimer > 0) return;
    this.hitDebounceTimer = this.hitDebounceDuration;

    const { container } = this.visualRefs;

    // 魔法阵受击联动
    this.magicCircle.triggerHit();

    // container alpha 闪烁 1 -> 0.3 -> 1 -> 0.3 -> 1
    this.scene.tweens.add({
      targets: container,
      alpha: 0.3,
      duration: 80,
      yoyo: true,
      repeat: 1,
    });

    // 相机轻微震动
    this.scene.cameras.main.shake(150, 0.004);
  }

  // ===================================================================
  // 5. switch — 元素切换: 魔法阵颜色过渡 + 卫星飞入飞出 + 粒子切换
  // ===================================================================

  private triggerSwitch(data: SwitchEventData): void {
    const { newElement } = data;
    const newColor = ELEMENTS[newElement].color;

    // 魔法阵变色
    this.magicCircle.setElement(newElement);

    // 旧卫星飞出动画 — 由 satelliteSystem.setActiveElements 处理飞出
    // 新卫星飞入 — 通过 setActiveElements 触发
    // 这里补充额外的粒子过渡效果

    // 在玩家位置发射旧颜色粒子飞散
    this.particleSystem.emitBurst(
      this.player.x,
      this.player.y,
      newColor,
      12,
      60,
    );

    // 魔法阵短暂放大反馈
    this.scene.tweens.add({
      targets: this.visualRefs.container,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  // ===================================================================
  // 6. reaction — 元素反应: 反应特效
  // ===================================================================

  private triggerReaction(data: ReactionEventData): void {
    const reactionColor = data.color || 0xffffff;

    // 在玩家位置用反应对应颜色爆发粒子
    this.particleSystem.emitBurst(
      this.player.x,
      this.player.y,
      reactionColor,
      15,
      120,
    );

    // 魔法阵短暂变色 — 绘制一个临时变色环
    const tempRing = this.scene.add.graphics();
    tempRing.setDepth(5);
    tempRing.lineStyle(3, reactionColor, 0.9);
    tempRing.beginPath();
    tempRing.arc(0, 0, 30, 0, Math.PI * 2);
    tempRing.strokePath();
    tempRing.setPosition(this.player.x, this.player.y);

    this.scene.tweens.add({
      targets: tempRing,
      scale: 2,
      alpha: 0,
      duration: 500,
      ease: 'Quad.easeOut',
      onComplete: () => tempRing.destroy(),
    });

    // 核心球短暂反应色高亮
    this.scene.tweens.add({
      targets: this.visualRefs.coreSphere,
      alpha: 0.7,
      duration: 100,
      yoyo: true,
    });
  }

  // ===================================================================
  // 7. death — 死亡: 核心球碎裂 + 全体淡出 + 大爆炸粒子
  // ===================================================================

  private triggerDeath(): void {
    const { container, coreSphere } = this.visualRefs;

    // 第一波粒子爆发
    this.particleSystem.emitBurst(
      this.player.x,
      this.player.y,
      0xff4444,
      15,
      150,
    );

    // 延迟第二波
    this.scene.time.delayedCall(150, () => {
      if (this.disposed) return;
      this.particleSystem.emitBurst(
        this.player.x,
        this.player.y,
        0xffaa44,
        15,
        120,
      );
    });

    // 延迟第三波
    this.scene.time.delayedCall(300, () => {
      if (this.disposed) return;
      this.particleSystem.emitBurst(
        this.player.x,
        this.player.y,
        0xffffff,
        10,
        100,
      );
    });

    // 核心球碎裂 — 快速缩放并旋转
    this.scene.tweens.add({
      targets: coreSphere,
      scaleX: 0,
      scaleY: 0,
      angle: 360,
      duration: 500,
      ease: 'Quad.easeIn',
    });

    // container 淡出 + scale 0
    this.scene.tweens.add({
      targets: container,
      alpha: 0,
      scaleX: 0,
      scaleY: 0,
      duration: 600,
      ease: 'Quad.easeIn',
    });

    // 相机震动 — 轻微，不影响后续 UI
    this.scene.cameras.main.shake(200, 0.008);
  }

  // ===================================================================
  // 8. revive — 复活: 核心球重组 + 光晕展开 + 金色粒子
  // ===================================================================

  private triggerRevive(): void {
    const { container, coreSphere, aura } = this.visualRefs;

    // 重置初始状态
    container.setAlpha(0);
    container.setScale(0);
    coreSphere.setScale(0);
    aura.setScale(0);

    // container 淡入 + scale 0 -> 1
    this.scene.tweens.add({
      targets: container,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 600,
      ease: 'Back.easeOut',
    });

    // 核心球重组
    this.scene.tweens.add({
      targets: coreSphere,
      scaleX: 1,
      scaleY: 1,
      duration: 500,
      ease: 'Back.easeOut',
    });

    // 光晕展开
    this.scene.tweens.add({
      targets: aura,
      scaleX: 1,
      scaleY: 1,
      duration: 700,
      ease: 'Quad.easeOut',
    });

    // 金色粒子上升 — 多次发射
    for (let i = 0; i < 3; i++) {
      this.scene.time.delayedCall(i * 200, () => {
        if (this.disposed) return;
        this.particleSystem.emitBurst(
          this.player.x,
          this.player.y,
          0xffd700,
          8,
          50,
        );
      });
    }
  }

  // ===================================================================
  // 9. lowhp — 低血量: 红色脉冲警告 + 屏幕边缘红光 (持续效果)
  // ===================================================================

  private activateLowHpOverlay(): void {
    if (this.lowHpOverlay) return;

    const { width, height } = this.scene.scale;
    this.lowHpOverlay = this.scene.add.graphics();
    this.lowHpOverlay.setDepth(200);
    this.lowHpOverlay.setScrollFactor(0);
    this.lowHpOverlay.setAlpha(0);

    // 绘制屏幕边缘红光
    const edgeWidth = 60;
    this.lowHpOverlay.fillStyle(0xff0000, 0.15);
    this.lowHpOverlay.fillRect(0, 0, width, edgeWidth);
    this.lowHpOverlay.fillRect(0, height - edgeWidth, width, edgeWidth);
    this.lowHpOverlay.fillRect(0, 0, edgeWidth, height);
    this.lowHpOverlay.fillRect(width - edgeWidth, 0, edgeWidth, height);
  }

  private deactivateLowHp(): void {
    this.lowHpActive = false;
    if (this.lowHpOverlay) {
      this.scene.tweens.add({
        targets: this.lowHpOverlay,
        alpha: 0,
        duration: 300,
        onComplete: () => {
          this.lowHpOverlay?.destroy();
          this.lowHpOverlay = null;
        },
      });
    }
  }

  private updateLowHp(delta: number): void {
    this.lowHpPulseTimer += delta;

    // 每秒一次红色脉冲 (alpha 0.7 -> 1)
    if (this.lowHpPulseTimer >= 1000) {
      this.lowHpPulseTimer = 0;

      // container 红色脉冲
      this.scene.tweens.add({
        targets: this.visualRefs.container,
        alpha: 0.7,
        duration: 200,
        yoyo: true,
      });

      // 屏幕边缘红光脉冲
      if (this.lowHpOverlay) {
        this.scene.tweens.add({
          targets: this.lowHpOverlay,
          alpha: 0.5,
          duration: 300,
          yoyo: true,
        });
      }
    }
  }

  // ===================================================================
  // 10. fullmana — 满蓝: 蓝色闪光 + 能量壳明亮
  // ===================================================================

  private triggerFullMana(): void {
    const { energyShell } = this.visualRefs;

    // 能量壳变亮 alpha -> 0.8
    this.scene.tweens.add({
      targets: energyShell,
      alpha: 0.8,
      duration: 200,
      yoyo: true,
      hold: 300,
      ease: 'Quad.easeOut',
    });

    // 蓝色粒子环绕 (减少数量避免堆积)
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const radius = 30;
      const px = this.player.x + Math.cos(angle) * radius;
      const py = this.player.y + Math.sin(angle) * radius;
      this.particleSystem.emitBurst(px, py, 0x4db8ff, 2, 30);
    }
  }
}
