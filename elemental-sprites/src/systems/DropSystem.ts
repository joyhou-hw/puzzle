import * as Phaser from 'phaser';
import { DROPS } from '../config/drops';
import { DropItem } from '../objects/DropItem';
import type { Player } from '../objects/Player';
import { MathUtils } from '../utils/MathUtils';
import { GearSystem } from './GearSystem';
import type { GearSlot } from '../types';

/**
 * 掉落系统 — 管理掉落物生成、吸引、拾取
 */
export class DropSystem {
  private scene: Phaser.Scene;
  private player: Player;
  private gearSystem: GearSystem | null = null;
  private drops: DropItem[] = [];
  private dropPool: DropItem[] = [];
  private maxDrops = 100;
  private magnetTimer = 0;
  private timeSlowTimer = 0;

  // 难度倍率
  private dropRateMultiplier = 1;
  private expMultiplier = 1;

  constructor(scene: Phaser.Scene, player: Player, gearSystem?: GearSystem) {
    this.scene = scene;
    this.player = player;
    if (gearSystem) {
      this.gearSystem = gearSystem;
    }
  }

  /** 设置掉率倍率 */
  setDropRateMultiplier(multiplier: number): void {
    this.dropRateMultiplier = multiplier;
  }

  /** 设置经验倍率 */
  setExpMultiplier(multiplier: number): void {
    this.expMultiplier = multiplier;
  }

  /** 设置装备系统引用 */
  setGearSystem(gearSystem: GearSystem): void {
    this.gearSystem = gearSystem;
  }

  /** 从敌人死亡生成掉落 */
  spawnFromEnemy(x: number, y: number): void {
    if (this.drops.length >= this.maxDrops) return;

    // 随机决定掉落类型，应用掉率倍率
    for (const dropId of Object.keys(DROPS)) {
      const config = DROPS[dropId];
      if (Math.random() < config.dropChance * this.dropRateMultiplier) {
        this.spawn(dropId, x + MathUtils.randomRange(-15, 15), y + MathUtils.randomRange(-15, 15));
      }
    }
  }

  /** 生成指定掉落物 */
  spawn(dropId: string, x: number, y: number): void {
    const config = DROPS[dropId];
    if (!config) return;

    let drop: DropItem;
    if (this.dropPool.length > 0) {
      drop = this.dropPool.pop()!;
      drop.spawn(x, y, config);
    } else {
      drop = new DropItem(this.scene);
      drop.spawn(x, y, config);
    }

    this.drops.push(drop);
  }

  /** 设置磁铁效果 */
  activateMagnet(duration: number): void {
    this.magnetTimer = Math.max(this.magnetTimer, duration);
  }

  /** 设置时缓效果 */
  activateTimeSlow(factor: number, duration: number): void {
    this.timeSlowTimer = Math.max(this.timeSlowTimer, duration);
    // 时间减缓效果需要通知敌人系统，这里先记录
  }

  /** 更新掉落物 */
  update(delta: number): void {
    if (this.magnetTimer > 0) {
      this.magnetTimer -= delta;
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const drop = this.drops[i];

      const dx = this.player.x - drop.x;
      const dy = this.player.y - drop.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // 磁铁吸引
      if (this.magnetTimer > 0) {
        if (dist < 300) {
          drop.attractTo(this.player.x, this.player.y, 300);
        }
      }

      // 拾取检测
      if (dist < this.player.radius + drop.radius + this.player.stats.pickupRange * 0.1) {
        this.collectDrop(drop);
        drop.deactivate();
        this.drops.splice(i, 1);
        this.dropPool.push(drop);
      }
    }
  }

  /** 拾取掉落物效果 */
  private collectDrop(drop: DropItem): void {
    const config = drop.config;
    const e = config.effect;

    // ── 装备掉落 ──
    if (config.type === 'gear' && e.gearRarity) {
      const rarity = e.gearRarity;
      let slot: GearSlot | undefined;
      if (e.gearSlots && e.gearSlots.length > 0) {
        const idx = Math.floor(Math.random() * e.gearSlots.length);
        slot = e.gearSlots[idx];
      }
      const gear = GearSystem.generateGear(rarity, slot);
      if (this.gearSystem) {
        this.gearSystem.addToInventory(gear);
      }
      this.scene.events.emit('gear_dropped', gear);
    }

    // ── 能力核心掉落 ──
    if (config.type === 'ability_core') {
      this.scene.events.emit('ability_core_collected', e.abilityId, drop.x, drop.y);
    }

    // ── 特殊道具 (PowerUp) 掉落 ──
    if (config.type === 'powerup' && e.powerupType) {
      this.scene.events.emit('powerup_collected', e.powerupType, drop.x, drop.y);
    }

    if (e.exp) {
      const leveledUp = this.player.addExp(Math.round(e.exp * this.expMultiplier));
      if (leveledUp) {
        // 触发升级事件
        this.scene.events.emit('player_leveled_up');
      }
    }
    if (e.heal) {
      this.player.heal(e.heal);
    }
    if (e.affinityBoost) {
      this.player.stats.elementAffinity[e.affinityBoost.element] += e.affinityBoost.amount;
    }
    if (e.magnetDuration) {
      this.activateMagnet(e.magnetDuration);
    }
    if (e.timeSlowFactor && e.timeSlowDuration) {
      this.activateTimeSlow(e.timeSlowFactor, e.timeSlowDuration);
      this.scene.events.emit('time_slow_activated', e.timeSlowFactor, e.timeSlowDuration);
    }

    // 拾取闪光
    const flash = this.scene.add
      .circle(drop.x, drop.y, 20, config.color, 0.6)
      .setDepth(15);
    this.scene.tweens.add({
      targets: flash,
      scale: 2,
      alpha: 0,
      duration: 300,
      onComplete: () => flash.destroy(),
    });

    // ── 灵魂飘散提示 ──
    this.createSoulTip(drop.x, drop.y, config.name, config.color);

    // ── 道具飞向左上角HUD动画 ──
    this.createFlyToHudAnimation(drop.x, drop.y, config.color);
  }

  /**
   * 创建灵魂飘散提示
   * 在拾取位置上方显示道具名称，像灵魂一样向上飘散消失
   */
  private createSoulTip(x: number, y: number, name: string, color: number): void {
    // 颜色转 hex 字符串
    const hexColor = '#' + color.toString(16).padStart(6, '0');

    // 主文字 — 向上飘散
    const tip = this.scene.add
      .text(x, y - 10, name, {
        fontSize: '14px',
        color: hexColor,
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(55)
      .setAlpha(0);

    // 淡入 → 上飘 → 淡出
    this.scene.tweens.add({
      targets: tip,
      alpha: 0.9,
      y: y - 40,
      duration: 400,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: tip,
          alpha: 0,
          y: y - 70,
          duration: 600,
          ease: 'Quad.easeIn',
          onComplete: () => tip.destroy(),
        });
      },
    });

    // 灵魂粒子 — 3-5个小光点向上飘散
    const particleCount = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < particleCount; i++) {
      const offsetX = (Math.random() - 0.5) * 20;
      const p = this.scene.add
        .circle(x + offsetX, y, 2 + Math.random() * 2, color, 0.8)
        .setDepth(54)
        .setAlpha(0);

      const driftX = (Math.random() - 0.5) * 30;
      const driftY = -40 - Math.random() * 30;
      const delay = i * 80;

      this.scene.tweens.add({
        targets: p,
        alpha: { from: 0, to: 0.8 },
        duration: 200,
        delay,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: p,
            x: x + offsetX + driftX,
            y: y + driftY,
            alpha: 0,
            scale: 0.3,
            duration: 700,
            ease: 'Quad.easeIn',
            onComplete: () => p.destroy(),
          });
        },
      });
    }

    // 底部光晕 — 灵魂升起时的地面光圈
    const halo = this.scene.add
      .circle(x, y, 12, color, 0.3)
      .setDepth(53)
      .setAlpha(0);
    this.scene.tweens.add({
      targets: halo,
      alpha: 0.4,
      scale: 1.5,
      duration: 300,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: halo,
          alpha: 0,
          scale: 2,
          duration: 400,
          ease: 'Quad.easeIn',
          onComplete: () => halo.destroy(),
        });
      },
    });
  }

  /**
   * 创建道具飞向左上角HUD的动画
   * 从拾取位置飞向屏幕左上角（HUD面板位置），带弧线和缩小效果
   */
  private createFlyToHudAnimation(startX: number, startY: number, color: number): void {
    const camera = this.scene.cameras.main;
    // 左上角HUD的屏幕坐标 → 转换为世界坐标
    const hudScreenX = 60;
    const hudScreenY = 30;
    const hudWorldX = camera.scrollX + hudScreenX;
    const hudWorldY = camera.scrollY + hudScreenY;

    // 创建飞行的小光点
    const flyDot = this.scene.add.circle(startX, startY, 6, color, 1).setDepth(60);
    // 外发光
    const glow = this.scene.add.circle(startX, startY, 10, color, 0.3).setDepth(59);

    // 计算弧线控制点（中点偏上，形成抛物线弧度）
    const midX = (startX + hudWorldX) / 2;
    const midY = Math.min(startY, hudWorldY) - 60;

    // 使用Tween链: 先沿弧线飞到中点，再飞向HUD
    const totalDuration = 500;

    // 弧线动画 — 使用Tween的onUpdate手动插值
    let progress = 0;
    this.scene.tweens.add({
      targets: flyDot,
      duration: totalDuration,
      ease: 'Quad.easeIn',
      onUpdate: (_tween, _target) => {
        progress += (1 / totalDuration) * 16.67; // 近似每帧增量
        if (progress > 1) progress = 1;
        // 二次贝塞尔曲线: B(t) = (1-t)²P0 + 2(1-t)tP1 + t²P2
        const t = progress;
        const it = 1 - t;
        flyDot.x = it * it * startX + 2 * it * t * midX + t * t * hudWorldX;
        flyDot.y = it * it * startY + 2 * it * t * midY + t * t * hudWorldY;
        glow.x = flyDot.x;
        glow.y = flyDot.y;
        // 飞行过程中逐渐缩小
        const scale = 1 - t * 0.5;
        flyDot.setScale(scale);
        glow.setScale(scale);
      },
      onComplete: () => {
        // 到达HUD位置时的小爆裂效果
        const burst = this.scene.add.circle(hudWorldX, hudWorldY, 4, color, 0.8).setDepth(61);
        this.scene.tweens.add({
          targets: burst,
          scale: 3,
          alpha: 0,
          duration: 200,
          ease: 'Quad.easeOut',
          onComplete: () => burst.destroy(),
        });
        flyDot.destroy();
        glow.destroy();
      },
    });
  }

  /** 获取时缓是否激活 */
  isTimeSlowActive(): boolean {
    return this.timeSlowTimer > 0;
  }

  /** 更新时缓计时 */
  updateTimeSlow(delta: number): void {
    if (this.timeSlowTimer > 0) {
      this.timeSlowTimer -= delta;
    }
  }

  /** 清理 */
  destroy(): void {
    for (const drop of this.drops) {
      drop.destroy();
    }
    for (const drop of this.dropPool) {
      drop.destroy();
    }
    this.drops = [];
    this.dropPool = [];
  }
}
