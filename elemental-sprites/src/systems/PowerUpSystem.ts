import * as Phaser from 'phaser';
import type { Player } from '../objects/Player';
import type { EnemySystem } from './EnemySystem';
import type { Enemy } from '../objects/Enemy';
import { POWERUPS } from '../config/powerups';
import type { PowerUpType } from '../config/powerups';

/**
 * 持续效果状态
 */
interface ActiveEffect {
  type: PowerUpType;
  timer: number; // 剩余时间 (ms)
  graphics?: Phaser.GameObjects.Graphics;
  data?: Record<string, unknown>;
}

/**
 * 道具效果系统 — 管理9种特殊道具的拾取效果和持续时间
 *
 * 监听 powerup_collected 事件，根据道具类型执行不同效果:
 * - full_heal:    满血恢复
 * - invincible:   无敌5秒
 * - screen_clear: 全屏200伤害
 * - invisibility: 隐身10秒
 * - freeze_all:   冰冻全屏5秒
 * - tornado:      龙卷风吸敌并吹飞
 * - charge:       冲锋模式10秒
 * - meteor:       天降3颗陨石
 * - black_hole:   黑洞吸引并随机传送
 */
export class PowerUpSystem {
  private scene: Phaser.Scene;
  private player: Player;
  private enemySystem: EnemySystem;

  /** 当前激活的持续效果 */
  private activeEffects: ActiveEffect[] = [];

  /** 事件监听器引用 (用于关闭时移除) */
  private collectHandler: ((type: string, x: number, y: number) => void) | null = null;

  constructor(scene: Phaser.Scene, player: Player, enemySystem: EnemySystem) {
    this.scene = scene;
    this.player = player;
    this.enemySystem = enemySystem;

    // 监听道具拾取事件
    this.collectHandler = (type: string, x: number, y: number) => {
      this.applyPowerUp(type as PowerUpType, x, y);
    };
    this.scene.events.on('powerup_collected', this.collectHandler);
  }

  // ==========================================================
  // 公共接口
  // ==========================================================

  /** 更新所有持续效果计时器 */
  update(delta: number): void {
    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const effect = this.activeEffects[i];
      effect.timer -= delta;

      // 更新持续效果的视觉
      this.updateEffectVisual(effect, delta);

      if (effect.timer <= 0) {
        this.endEffect(effect);
        this.activeEffects.splice(i, 1);
      }
    }

    // 处理冲锋模式碰撞检测
    this.updateChargeCollision();
  }

  /** 销毁系统 */
  destroy(): void {
    if (this.collectHandler) {
      this.scene.events.off('powerup_collected', this.collectHandler);
      this.collectHandler = null;
    }
    for (const effect of this.activeEffects) {
      this.endEffect(effect);
    }
    this.activeEffects = [];
  }

  /** 检查某类效果是否激活 */
  isActive(type: PowerUpType): boolean {
    return this.activeEffects.some((e) => e.type === type);
  }

  // ==========================================================
  // 道具效果分发
  // ==========================================================

  private applyPowerUp(type: PowerUpType, x: number, y: number): void {
    const config = POWERUPS[type];
    if (!config) return;

    // 拾取闪光特效
    this.createPickupFlash(x, y, config.color);

    switch (type) {
      case 'full_heal':
        this.applyFullHeal();
        break;
      case 'invincible':
        this.applyInvincible();
        break;
      case 'screen_clear':
        this.applyScreenClear();
        break;
      case 'invisibility':
        this.applyInvisibility();
        break;
      case 'freeze_all':
        this.applyFreezeAll();
        break;
      case 'tornado':
        this.applyTornado(x, y);
        break;
      case 'charge':
        this.applyCharge();
        break;
      case 'meteor':
        this.applyMeteor();
        break;
      case 'black_hole':
        this.applyBlackHole(x, y);
        break;
    }
  }

  // ==========================================================
  // 各道具效果实现
  // ==========================================================

  // ── 满血药剂 ──
  private applyFullHeal(): void {
    this.player.heal(this.player.stats.maxHp);

    // 金色光芒扩散
    const flash = this.scene.add.graphics();
    flash.setDepth(20);
    flash.fillStyle(0xffd700, 0.5);
    flash.fillCircle(this.player.x, this.player.y, 20);
    flash.lineStyle(3, 0xffd700, 0.9);
    flash.beginPath();
    flash.arc(this.player.x, this.player.y, 20, 0, Math.PI * 2);
    flash.strokePath();

    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 6,
      duration: 600,
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });

    // 金色粒子向上飘
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      this.createParticle(
        this.player.x,
        this.player.y,
        Math.cos(angle) * 80,
        Math.sin(angle) * 80 - 40,
        0xffd700,
        800,
      );
    }
  }

  // ── 无敌护盾 ──
  private applyInvincible(): void {
    this.player.setInvulnerable(5000);

    // 蓝色护盾光环
    const shield = this.scene.add.graphics();
    shield.setDepth(15);

    const drawShield = (radius: number, alpha: number) => {
      shield.clear();
      // 外层光环
      shield.lineStyle(4, 0x4488ff, alpha);
      shield.beginPath();
      shield.arc(this.player.x, this.player.y, radius, 0, Math.PI * 2);
      shield.strokePath();
      // 内层填充
      shield.fillStyle(0x4488ff, alpha * 0.15);
      shield.fillCircle(this.player.x, this.player.y, radius);
      // 六边形护盾纹路
      shield.lineStyle(2, 0x66aaff, alpha * 0.6);
      for (let i = 0; i < 6; i++) {
        const a1 = (i / 6) * Math.PI * 2;
        const a2 = ((i + 1) / 6) * Math.PI * 2;
        shield.beginPath();
        shield.moveTo(
          this.player.x + Math.cos(a1) * radius,
          this.player.y + Math.sin(a1) * radius,
        );
        shield.lineTo(
          this.player.x + Math.cos(a2) * radius,
          this.player.y + Math.sin(a2) * radius,
        );
        shield.strokePath();
      }
    };

    drawShield(28, 0.8);

    // 脉冲动画
    this.scene.tweens.add({
      targets: shield,
      alpha: { from: 0.9, to: 0.4 },
      scale: 1,
      duration: 400,
      yoyo: true,
      repeat: -1,
      onUpdate: () => {
        drawShield(28, shield.alpha * 0.8 + 0.2);
      },
    });

    const effect: ActiveEffect = {
      type: 'invincible',
      timer: 5000,
      graphics: shield,
      data: { drawFn: drawShield },
    };
    this.activeEffects.push(effect);
  }

  // ── 全屏清除 ──
  private applyScreenClear(): void {
    const camera = this.scene.cameras.main;
    const cx = camera.scrollX + camera.width / 2;
    const cy = camera.scrollY + camera.height / 2;
    const maxRadius = Math.sqrt(camera.width ** 2 + camera.height ** 2);

    // 彩虹色冲击波 — 多层扩散
    const rainbowColors = [
      0xff0000, 0xff8800, 0xffff00, 0x00ff00, 0x00ffff, 0x4488ff, 0x9944ff,
    ];

    rainbowColors.forEach((color, i) => {
      this.scene.time.delayedCall(i * 50, () => {
        const wave = this.scene.add.graphics();
        wave.setDepth(18);
        wave.lineStyle(5, color, 0.9);
        wave.beginPath();
        wave.arc(cx, cy, 10, 0, Math.PI * 2);
        wave.strokePath();

        this.scene.tweens.add({
          targets: wave,
          scale: maxRadius / 10,
          alpha: 0,
          duration: 700,
          ease: 'Quad.easeOut',
          onComplete: () => wave.destroy(),
        });
      });
    });

    // 全屏闪光
    const flash = this.scene.add
      .rectangle(cx, cy, camera.width, camera.height, 0xffffff, 0.6)
      .setDepth(19)
      .setScrollFactor(0);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 400,
      onComplete: () => flash.destroy(),
    });

    // 对所有活着的敌人造成200伤害
    this.scene.time.delayedCall(150, () => {
      const enemies = this.enemySystem.getEnemies();
      for (const enemy of enemies) {
        if (enemy.isAlive()) {
          enemy.takeDamage(200);
          // 每个敌人身上爆发粒子
          for (let i = 0; i < 6; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 50 + Math.random() * 100;
            this.createParticle(
              enemy.x,
              enemy.y,
              Math.cos(angle) * speed,
              Math.sin(angle) * speed,
              rainbowColors[Math.floor(Math.random() * rainbowColors.length)],
              500,
            );
          }
        }
      }
    });

    // 屏幕震动
    this.scene.cameras.main.shake(300, 0.02);
  }

  // ── 隐身术 ──
  private applyInvisibility(): void {
    // 玩家变半透明
    const visualRefs = this.player.getVisualRefs();
    this.scene.tweens.add({
      targets: visualRefs.container,
      alpha: 0.3,
      duration: 300,
      ease: 'Quad.easeOut',
    });

    // 紫色烟雾特效
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const dist = 20 + Math.random() * 30;
      const px = this.player.x + Math.cos(angle) * dist;
      const py = this.player.y + Math.sin(angle) * dist;
      this.createSmokeParticle(px, py, 0x9966ff);
    }

    // 紫色光环标记隐身状态
    const aura = this.scene.add.graphics();
    aura.setDepth(14);
    this.drawInvisibilityAura(aura, this.player.x, this.player.y, 0.6);

    this.scene.tweens.add({
      targets: aura,
      alpha: { from: 0.6, to: 0.2 },
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    const effect: ActiveEffect = {
      type: 'invisibility',
      timer: 10000,
      graphics: aura,
    };
    this.activeEffects.push(effect);
  }

  // ── 冰冻全场 ──
  private applyFreezeAll(): void {
    const enemies = this.enemySystem.getEnemies();

    // 冰冻所有活着的敌人5秒
    for (const enemy of enemies) {
      if (enemy.isAlive()) {
        enemy.applySlow(0, 5000); // slowFactor=0 完全停止
        enemy.applyStun(5000);

        // 冰晶覆盖效果
        this.createIceEffect(enemy);
      }
    }

    // 全屏冰霜扩散波
    const camera = this.scene.cameras.main;
    const cx = camera.scrollX + camera.width / 2;
    const cy = camera.scrollY + camera.height / 2;
    const maxRadius = Math.sqrt(camera.width ** 2 + camera.height ** 2);

    const iceWave = this.scene.add.graphics();
    iceWave.setDepth(16);
    iceWave.fillStyle(0x66ccff, 0.3);
    iceWave.fillCircle(cx, cy, 10);
    iceWave.lineStyle(4, 0xaaeeff, 0.8);
    iceWave.beginPath();
    iceWave.arc(cx, cy, 10, 0, Math.PI * 2);
    iceWave.strokePath();

    this.scene.tweens.add({
      targets: iceWave,
      scale: maxRadius / 10,
      alpha: 0,
      duration: 800,
      ease: 'Quad.easeOut',
      onComplete: () => iceWave.destroy(),
    });

    // 全屏冰蓝色闪光
    const flash = this.scene.add
      .rectangle(cx, cy, camera.width, camera.height, 0x66ccff, 0.3)
      .setDepth(17)
      .setScrollFactor(0);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      onComplete: () => flash.destroy(),
    });
  }

  // ── 龙卷风 ──
  private applyTornado(x: number, y: number): void {
    // 创建龙卷风图形
    const tornado = this.scene.add.graphics();
    tornado.setDepth(18);

    let rotation = 0;

    const drawTornado = (rot: number) => {
      tornado.clear();
      // 多层螺旋
      for (let layer = 0; layer < 5; layer++) {
        const layerRadius = 10 + layer * 12;
        const alpha = 0.8 - layer * 0.12;
        tornado.lineStyle(3 - layer * 0.4, 0x00ffaa, alpha);
        tornado.beginPath();
        for (let a = 0; a <= Math.PI * 4; a += 0.15) {
          const r = layerRadius * (1 - a / (Math.PI * 6));
          const px = x + Math.cos(a + rot + layer * 0.5) * r;
          const py = y + Math.sin(a + rot + layer * 0.5) * r * 0.7; // 椭圆压扁
          if (a === 0) tornado.moveTo(px, py);
          else tornado.lineTo(px, py);
        }
        tornado.strokePath();
      }
      // 中心眼
      tornado.fillStyle(0x00ffaa, 0.4);
      tornado.fillCircle(x, y, 8);
      tornado.fillStyle(0xffffff, 0.6);
      tornado.fillCircle(x, y, 4);
    };

    drawTornado(0);

    // 持续旋转
    const effect: ActiveEffect = {
      type: 'tornado',
      timer: 2500,
      graphics: tornado,
      data: { x, y, rotation: 0 },
    };
    this.activeEffects.push(effect);

    // 龙卷风脉冲缩放
    this.scene.tweens.add({
      targets: tornado,
      scale: { from: 1, to: 1.2 },
      duration: 300,
      yoyo: true,
      repeat: -1,
    });

    // 吸引300px内的敌人到中心点 (分两阶段: 吸引 -> 吹出)
    const enemies = this.enemySystem.getEnemies();
    const attractedEnemies: Enemy[] = [];

    for (const enemy of enemies) {
      if (!enemy.isAlive()) continue;
      const dx = x - enemy.x;
      const dy = y - enemy.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 300) {
        attractedEnemies.push(enemy);

        // 阶段1: 吸引到中心 (1.5秒)
        this.scene.tweens.add({
          targets: enemy.sprite,
          x: x,
          y: y,
          duration: 1500,
          ease: 'Quad.easeIn',
          onUpdate: () => {
            const body = enemy.sprite.body as Phaser.Physics.Arcade.Body;
            body.reset(enemy.sprite.x, enemy.sprite.y);
          },
        });
      }
    }

    // 阶段2: 向随机方向吹出 (1.5秒后)
    this.scene.time.delayedCall(1500, () => {
      const blowAngle = Math.random() * Math.PI * 2;
      for (const enemy of attractedEnemies) {
        if (!enemy.isAlive()) continue;
        const blowDist = 200 + Math.random() * 150;
        const targetX = x + Math.cos(blowAngle) * blowDist;
        const targetY = y + Math.sin(blowAngle) * blowDist;

        // 吹飞过程中造成30伤害
        enemy.takeDamage(30);

        this.scene.tweens.add({
          targets: enemy.sprite,
          x: targetX,
          y: targetY,
          duration: 800,
          ease: 'Quad.easeOut',
          onUpdate: () => {
            const body = enemy.sprite.body as Phaser.Physics.Arcade.Body;
            body.reset(enemy.sprite.x, enemy.sprite.y);
            body.setVelocity(
              Math.cos(blowAngle) * 200,
              Math.sin(blowAngle) * 200,
            );
          },
        });
      }

      // 吹出粒子
      for (let i = 0; i < 20; i++) {
        const spread = (Math.random() - 0.5) * 0.6;
        const angle = blowAngle + spread;
        const speed = 150 + Math.random() * 200;
        this.createParticle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          0x00ffaa,
          800,
        );
      }
    });
  }

  // ── 冲锋模式 ──
  private applyCharge(): void {
    // 橙红色光环
    const aura = this.scene.add.graphics();
    aura.setDepth(13);

    const drawChargeAura = (alpha: number) => {
      aura.clear();
      // 橙红色光晕
      aura.fillStyle(0xff6633, alpha * 0.2);
      aura.fillCircle(this.player.x, this.player.y, 22);
      aura.lineStyle(3, 0xff6633, alpha);
      aura.beginPath();
      aura.arc(this.player.x, this.player.y, 22, 0, Math.PI * 2);
      aura.strokePath();
      // 火焰纹路
      aura.lineStyle(2, 0xffaa44, alpha * 0.6);
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + this.scene.time.now / 500;
        aura.beginPath();
        aura.moveTo(
          this.player.x + Math.cos(angle) * 18,
          this.player.y + Math.sin(angle) * 18,
        );
        aura.lineTo(
          this.player.x + Math.cos(angle) * 26,
          this.player.y + Math.sin(angle) * 26,
        );
        aura.strokePath();
      }
    };

    drawChargeAura(0.8);

    this.scene.tweens.add({
      targets: aura,
      alpha: { from: 0.8, to: 0.3 },
      duration: 300,
      yoyo: true,
      repeat: -1,
      onUpdate: () => drawChargeAura(aura.alpha),
    });

    const effect: ActiveEffect = {
      type: 'charge',
      timer: 10000,
      graphics: aura,
      data: { hitCooldowns: new Map<Enemy, number>() },
    };
    this.activeEffects.push(effect);
  }

  // ── 陨石天降 ──
  private applyMeteor(): void {
    const camera = this.scene.cameras.main;
    const margin = 80;

    // 在屏幕范围内随机3个位置
    for (let i = 0; i < 3; i++) {
      const targetX =
        camera.scrollX + margin + Math.random() * (camera.width - margin * 2);
      const targetY =
        camera.scrollY + margin + Math.random() * (camera.height - margin * 2);

      // 错开降落时间
      this.scene.time.delayedCall(i * 400, () => {
        this.spawnMeteor(targetX, targetY);
      });
    }
  }

  // ── 黑洞 ──
  private applyBlackHole(x: number, y: number): void {
    // 创建黑洞图形
    const blackHole = this.scene.add.graphics();
    blackHole.setDepth(18);

    let rotation = 0;

    const drawBlackHole = (rot: number) => {
      blackHole.clear();
      // 外层吸积盘 (紫色旋转)
      for (let i = 0; i < 3; i++) {
        const r = 40 + i * 15;
        const alpha = 0.4 - i * 0.1;
        blackHole.lineStyle(2 + i, 0x9933ff, alpha);
        blackHole.beginPath();
        for (let a = 0; a <= Math.PI * 2; a += 0.1) {
          const px = x + Math.cos(a + rot * (1 + i * 0.3)) * r;
          const py = y + Math.sin(a + rot * (1 + i * 0.3)) * r * 0.6;
          if (a === 0) blackHole.moveTo(px, py);
          else blackHole.lineTo(px, py);
        }
        blackHole.strokePath();
      }
      // 中心黑色圆盘
      blackHole.fillStyle(0x000000, 1);
      blackHole.fillCircle(x, y, 20);
      // 事件视界紫色边
      blackHole.lineStyle(3, 0x9933ff, 0.8);
      blackHole.beginPath();
      blackHole.arc(x, y, 20, 0, Math.PI * 2);
      blackHole.strokePath();
      // 内部旋涡
      blackHole.lineStyle(2, 0xcc66ff, 0.5);
      for (let i = 0; i < 3; i++) {
        const startA = rot + (i / 3) * Math.PI * 2;
        blackHole.beginPath();
        for (let a = 0; a <= Math.PI * 2; a += 0.2) {
          const r = 18 * (1 - a / (Math.PI * 2));
          const px = x + Math.cos(a + startA) * r;
          const py = y + Math.sin(a + startA) * r;
          if (a === 0) blackHole.moveTo(px, py);
          else blackHole.lineTo(px, py);
        }
        blackHole.strokePath();
      }
    };

    drawBlackHole(0);

    const effect: ActiveEffect = {
      type: 'black_hole',
      timer: 5000,
      graphics: blackHole,
      data: { x, y, rotation: 0, teleportCooldowns: new Map<Enemy, number>() },
    };
    this.activeEffects.push(effect);

    // 持续吸引粒子
    this.scene.time.addEvent({
      delay: 60,
      repeat: Math.floor(5000 / 60),
      callback: () => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 60 + Math.random() * 80;
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;
        // 粒子被吸向中心
        const particle = this.scene.add.graphics();
        particle.setDepth(17);
        particle.fillStyle(0x9933ff, 0.8);
        particle.fillCircle(px, py, 2);
        this.scene.tweens.add({
          targets: particle,
          x: x,
          y: y,
          alpha: 0,
          scale: 0.3,
          duration: 400,
          ease: 'Quad.easeIn',
          onComplete: () => particle.destroy(),
        });
      },
    });
  }

  // ==========================================================
  // 持续效果更新
  // ==========================================================

  private updateEffectVisual(effect: ActiveEffect, delta: number): void {
    switch (effect.type) {
      case 'invincible':
        this.updateInvincibleVisual(effect);
        break;
      case 'invisibility':
        this.updateInvisibilityVisual(effect);
        break;
      case 'tornado':
        this.updateTornadoVisual(effect, delta);
        break;
      case 'charge':
        // charge 视觉在 tween 中自动更新
        break;
      case 'black_hole':
        this.updateBlackHoleVisual(effect, delta);
        break;
      default:
        break;
    }
  }

  private updateInvincibleVisual(_effect: ActiveEffect): void {
    // graphics 的位置跟随玩家 (alpha 在 tween 中变化)
    if (_effect.graphics) {
      _effect.graphics.setPosition(0, 0); // 绘制时使用绝对坐标
    }
  }

  private updateInvisibilityVisual(effect: ActiveEffect): void {
    if (effect.graphics) {
      this.drawInvisibilityAura(effect.graphics, this.player.x, this.player.y, effect.graphics.alpha);
    }
  }

  private drawInvisibilityAura(gfx: Phaser.GameObjects.Graphics, x: number, y: number, alpha: number): void {
    gfx.clear();
    // 紫色波纹
    gfx.lineStyle(2, 0x9966ff, alpha * 0.6);
    gfx.beginPath();
    gfx.arc(x, y, 24, 0, Math.PI * 2);
    gfx.strokePath();
    gfx.lineStyle(1, 0xcc99ff, alpha * 0.4);
    gfx.beginPath();
    gfx.arc(x, y, 30, 0, Math.PI * 2);
    gfx.strokePath();
  }

  private updateTornadoVisual(effect: ActiveEffect, delta: number): void {
    const data = effect.data!;
    data.rotation = (data.rotation as number) + (delta / 1000) * 8;
    const rot = data.rotation as number;
    const tx = data.x as number;
    const ty = data.y as number;

    if (effect.graphics) {
      effect.graphics.clear();
      // 多层螺旋
      for (let layer = 0; layer < 5; layer++) {
        const layerRadius = 10 + layer * 12;
        const alpha = 0.8 - layer * 0.12;
        effect.graphics.lineStyle(3 - layer * 0.4, 0x00ffaa, alpha);
        effect.graphics.beginPath();
        for (let a = 0; a <= Math.PI * 4; a += 0.15) {
          const r = layerRadius * (1 - a / (Math.PI * 6));
          const px = tx + Math.cos(a + rot + layer * 0.5) * r;
          const py = ty + Math.sin(a + rot + layer * 0.5) * r * 0.7;
          if (a === 0) effect.graphics.moveTo(px, py);
          else effect.graphics.lineTo(px, py);
        }
        effect.graphics.strokePath();
      }
      effect.graphics.fillStyle(0x00ffaa, 0.4);
      effect.graphics.fillCircle(tx, ty, 8);
      effect.graphics.fillStyle(0xffffff, 0.6);
      effect.graphics.fillCircle(tx, ty, 4);
    }
  }

  private updateBlackHoleVisual(effect: ActiveEffect, delta: number): void {
    const data = effect.data!;
    data.rotation = (data.rotation as number) + (delta / 1000) * 3;
    const rot = data.rotation as number;
    const bx = data.x as number;
    const by = data.y as number;

    // 吸引附近敌人到黑洞中心
    const enemies = this.enemySystem.getEnemies();
    for (const enemy of enemies) {
      if (!enemy.isAlive()) continue;
      const dx = bx - enemy.x;
      const dy = by - enemy.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 250 && dist > 22) {
        // 向黑洞移动
        const pullSpeed = 120 * (1 - dist / 250) + 40;
        const body = enemy.sprite.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(
          (dx / dist) * pullSpeed,
          (dy / dist) * pullSpeed,
        );
      } else if (dist <= 22) {
        // 进入黑洞: 随机传送到远处
        this.teleportEnemyFromBlackHole(enemy, bx, by);
      }
    }

    if (effect.graphics) {
      effect.graphics.clear();
      // 外层吸积盘
      for (let i = 0; i < 3; i++) {
        const r = 40 + i * 15;
        const alpha = 0.4 - i * 0.1;
        effect.graphics.lineStyle(2 + i, 0x9933ff, alpha);
        effect.graphics.beginPath();
        for (let a = 0; a <= Math.PI * 2; a += 0.1) {
          const px = bx + Math.cos(a + rot * (1 + i * 0.3)) * r;
          const py = by + Math.sin(a + rot * (1 + i * 0.3)) * r * 0.6;
          if (a === 0) effect.graphics.moveTo(px, py);
          else effect.graphics.lineTo(px, py);
        }
        effect.graphics.strokePath();
      }
      // 中心黑色圆盘
      effect.graphics.fillStyle(0x000000, 1);
      effect.graphics.fillCircle(bx, by, 20);
      effect.graphics.lineStyle(3, 0x9933ff, 0.8);
      effect.graphics.beginPath();
      effect.graphics.arc(bx, by, 20, 0, Math.PI * 2);
      effect.graphics.strokePath();
      // 内部旋涡
      effect.graphics.lineStyle(2, 0xcc66ff, 0.5);
      for (let i = 0; i < 3; i++) {
        const startA = rot + (i / 3) * Math.PI * 2;
        effect.graphics.beginPath();
        for (let a = 0; a <= Math.PI * 2; a += 0.2) {
          const r = 18 * (1 - a / (Math.PI * 2));
          const px = bx + Math.cos(a + startA) * r;
          const py = by + Math.sin(a + startA) * r;
          if (a === 0) effect.graphics.moveTo(px, py);
          else effect.graphics.lineTo(px, py);
        }
        effect.graphics.strokePath();
      }
    }
  }

  // ==========================================================
  // 冲锋模式碰撞检测
  // ==========================================================

  private updateChargeCollision(): void {
    const chargeEffect = this.activeEffects.find((e) => e.type === 'charge');
    if (!chargeEffect) return;

    const cooldowns = chargeEffect.data!.hitCooldowns as Map<Enemy, number>;
    const enemies = this.enemySystem.getEnemies();

    for (const enemy of enemies) {
      if (!enemy.isAlive()) continue;

      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const combinedR = enemy.radius + this.player.radius + 8;

      if (dist <= combinedR) {
        // 冷却检查: 每个敌人每500ms受一次伤害
        const lastHit = cooldowns.get(enemy) ?? 0;
        if (lastHit <= 0) {
          enemy.takeDamage(50);
          cooldowns.set(enemy, 500);

          // 击退敌人
          const angle = Math.atan2(dy, dx);
          const body = enemy.sprite.body as Phaser.Physics.Arcade.Body;
          body.setVelocity(
            Math.cos(angle) * 300,
            Math.sin(angle) * 300,
          );

          // 火花粒子
          for (let i = 0; i < 4; i++) {
            const a = Math.random() * Math.PI * 2;
            this.createParticle(
              enemy.x,
              enemy.y,
              Math.cos(a) * 100,
              Math.sin(a) * 100,
              0xff6633,
              400,
            );
          }
        }
      }
    }

    // 更新冷却
    for (const [enemy, cd] of cooldowns.entries()) {
      if (!enemy.isAlive()) {
        cooldowns.delete(enemy);
      } else if (cd > 0) {
        cooldowns.set(enemy, cd - 16); // 近似 delta
      }
    }
  }

  // ==========================================================
  // 效果结束处理
  // ==========================================================

  private endEffect(effect: ActiveEffect): void {
    switch (effect.type) {
      case 'invincible':
        if (effect.graphics) {
          this.scene.tweens.killTweensOf(effect.graphics);
          effect.graphics.destroy();
        }
        break;
      case 'invisibility':
        // 恢复玩家透明度
        {
          const visualRefs = this.player.getVisualRefs();
          this.scene.tweens.add({
            targets: visualRefs.container,
            alpha: 1,
            duration: 300,
          });
          if (effect.graphics) {
            this.scene.tweens.killTweensOf(effect.graphics);
            effect.graphics.destroy();
          }
        }
        break;
      case 'tornado':
        if (effect.graphics) {
          this.scene.tweens.killTweensOf(effect.graphics);
          effect.graphics.destroy();
        }
        break;
      case 'charge':
        if (effect.graphics) {
          this.scene.tweens.killTweensOf(effect.graphics);
          effect.graphics.destroy();
        }
        break;
      case 'black_hole':
        if (effect.graphics) {
          effect.graphics.destroy();
        }
        break;
      default:
        break;
    }
  }

  // ==========================================================
  // 辅助方法
  // ==========================================================

  /** 拾取闪光 */
  private createPickupFlash(x: number, y: number, color: number): void {
    const flash = this.scene.add.graphics();
    flash.setDepth(20);
    flash.fillStyle(color, 0.6);
    flash.fillCircle(x, y, 16);
    flash.lineStyle(3, color, 1);
    flash.beginPath();
    flash.arc(x, y, 16, 0, Math.PI * 2);
    flash.strokePath();

    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 3,
      duration: 400,
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });
  }

  /** 创建简单粒子 */
  private createParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: number,
    life: number,
  ): void {
    const particle = this.scene.add.graphics();
    particle.setDepth(16);
    particle.fillStyle(color, 0.9);
    particle.fillCircle(x, y, 3);
    particle.fillStyle(color, 0.3);
    particle.fillCircle(x, y, 6);

    this.scene.tweens.add({
      targets: particle,
      x: x + vx * (life / 1000),
      y: y + vy * (life / 1000),
      alpha: 0,
      scale: 0.3,
      duration: life,
      ease: 'Quad.easeOut',
      onComplete: () => particle.destroy(),
    });
  }

  /** 创建烟雾粒子 */
  private createSmokeParticle(x: number, y: number, color: number): void {
    const smoke = this.scene.add.graphics();
    smoke.setDepth(16);
    smoke.fillStyle(color, 0.5);
    smoke.fillCircle(x, y, 8 + Math.random() * 6);
    smoke.fillStyle(color, 0.2);
    smoke.fillCircle(x, y, 14 + Math.random() * 8);

    const driftX = (Math.random() - 0.5) * 60;
    const driftY = -30 - Math.random() * 50;

    this.scene.tweens.add({
      targets: smoke,
      x: x + driftX,
      y: y + driftY,
      alpha: 0,
      scale: 2,
      duration: 800 + Math.random() * 400,
      ease: 'Quad.easeOut',
      onComplete: () => smoke.destroy(),
    });
  }

  /** 创建冰晶效果 */
  private createIceEffect(enemy: Enemy): void {
    const ice = this.scene.add.graphics();
    ice.setDepth(7);

    const drawIce = (alpha: number) => {
      ice.clear();
      // 冰晶覆盖
      ice.fillStyle(0x66ccff, alpha * 0.3);
      ice.fillCircle(enemy.x, enemy.y, enemy.radius + 4);
      ice.lineStyle(2, 0xaaeeff, alpha * 0.8);
      ice.beginPath();
      ice.arc(enemy.x, enemy.y, enemy.radius + 4, 0, Math.PI * 2);
      ice.strokePath();
      // 冰晶纹路
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        ice.lineStyle(1, 0xddffff, alpha * 0.6);
        ice.beginPath();
        ice.moveTo(enemy.x, enemy.y);
        ice.lineTo(
          enemy.x + Math.cos(angle) * (enemy.radius + 4),
          enemy.y + Math.sin(angle) * (enemy.radius + 4),
        );
        ice.strokePath();
      }
    };

    drawIce(0.8);

    // 跟随敌人位置
    const followEvent = this.scene.time.addEvent({
      delay: 16,
      repeat: Math.floor(5000 / 16),
      callback: () => {
        if (enemy.isAlive()) {
          drawIce(ice.alpha);
        } else {
          followEvent.remove();
          ice.destroy();
        }
      },
    });

    // 淡出
    this.scene.tweens.add({
      targets: ice,
      alpha: { from: 0.8, to: 0.3 },
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    // 5秒后移除
    this.scene.time.delayedCall(5000, () => {
      followEvent.remove();
      this.scene.tweens.add({
        targets: ice,
        alpha: 0,
        scale: 1.5,
        duration: 300,
        onComplete: () => ice.destroy(),
      });
    });
  }

  /** 生成单颗陨石 */
  private spawnMeteor(targetX: number, targetY: number): void {
    // 陨石从屏幕上方降落
    const startX = targetX + 100;
    const startY = targetY - 400;

    // 陨石主体
    const meteor = this.scene.add.graphics();
    meteor.setDepth(20);
    meteor.fillStyle(0xff4422, 1);
    meteor.fillCircle(0, 0, 12);
    meteor.fillStyle(0xffaa44, 0.8);
    meteor.fillCircle(0, 0, 8);
    meteor.fillStyle(0xffffff, 0.6);
    meteor.fillCircle(-2, -2, 4);
    meteor.setPosition(startX, startY);

    // 火焰拖尾
    const trail = this.scene.add.graphics();
    trail.setDepth(19);

    const updateTrail = () => {
      trail.clear();
      const angle = Math.atan2(targetY - meteor.y, targetX - meteor.x);
      for (let i = 0; i < 8; i++) {
        const dist = i * 8;
        const alpha = 0.8 - i * 0.1;
        const r = 10 - i * 1;
        trail.fillStyle(i < 4 ? 0xff4422 : 0xffaa44, alpha);
        trail.fillCircle(
          meteor.x - Math.cos(angle) * dist,
          meteor.y - Math.sin(angle) * dist,
          Math.max(1, r),
        );
      }
    };
    updateTrail();

    // 降落动画
    this.scene.tweens.add({
      targets: meteor,
      x: targetX,
      y: targetY,
      duration: 600,
      ease: 'Quad.easeIn',
      onUpdate: () => {
        updateTrail();
        meteor.rotation += 0.2;
      },
      onComplete: () => {
        trail.destroy();
        this.meteorImpact(targetX, targetY);
        meteor.destroy();
      },
    });

    // 警告标记
    const warning = this.scene.add.graphics();
    warning.setDepth(18);
    warning.lineStyle(3, 0xff4422, 0.8);
    warning.beginPath();
    warning.arc(targetX, targetY, 50, 0, Math.PI * 2);
    warning.strokePath();
    warning.lineStyle(2, 0xff8800, 0.5);
    warning.beginPath();
    warning.arc(targetX, targetY, 35, 0, Math.PI * 2);
    warning.strokePath();

    this.scene.tweens.add({
      targets: warning,
      alpha: 0,
      duration: 600,
      onComplete: () => warning.destroy(),
    });
  }

  /** 陨石落地爆炸 */
  private meteorImpact(x: number, y: number): void {
    // 爆炸范围伤害
    const enemies = this.enemySystem.getEnemies();
    const radius = 80;
    for (const enemy of enemies) {
      if (!enemy.isAlive()) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= radius) {
        const damage = 150 * (1 - dist / radius) + 50;
        enemy.takeDamage(damage);
      }
    }

    // 爆炸视觉
    const explosion = this.scene.add.graphics();
    explosion.setDepth(21);

    // 多层爆炸
    const colors = [0xffffff, 0xffaa44, 0xff4422, 0x882200];
    colors.forEach((color, i) => {
      this.scene.time.delayedCall(i * 30, () => {
        const ring = this.scene.add.graphics();
        ring.setDepth(20);
        ring.fillStyle(color, 0.8);
        ring.fillCircle(x, y, 15);
        ring.lineStyle(4, color, 0.9);
        ring.beginPath();
        ring.arc(x, y, 15, 0, Math.PI * 2);
        ring.strokePath();

        this.scene.tweens.add({
          targets: ring,
          scale: 5,
          alpha: 0,
          duration: 500 - i * 50,
          ease: 'Quad.easeOut',
          onComplete: () => ring.destroy(),
        });
      });
    });

    // 爆炸粒子
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const speed = 100 + Math.random() * 150;
      const color = colors[Math.floor(Math.random() * colors.length)];
      this.createParticle(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        color,
        600,
      );
    }

    // 屏幕震动
    this.scene.cameras.main.shake(200, 0.015);

    explosion.destroy();
  }

  /** 从黑洞传送敌人到远处随机位置 */
  private teleportEnemyFromBlackHole(enemy: Enemy, bx: number, by: number): void {
    if (!enemy.isAlive()) return;

    // 随机传送到 300-500px 远的位置
    const angle = Math.random() * Math.PI * 2;
    const dist = 300 + Math.random() * 200;
    const newX = bx + Math.cos(angle) * dist;
    const newY = by + Math.sin(angle) * dist;

    // 传送粒子效果 (消失处)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.createParticle(
        enemy.x,
        enemy.y,
        Math.cos(a) * 60,
        Math.sin(a) * 60,
        0x9933ff,
        400,
      );
    }

    // 瞬移
    enemy.sprite.setPosition(newX, newY);
    const body = enemy.sprite.body as Phaser.Physics.Arcade.Body;
    body.reset(newX, newY);

    // 传送粒子效果 (出现处)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.createParticle(
        newX,
        newY,
        Math.cos(a) * 60,
        Math.sin(a) * 60,
        0xcc66ff,
        400,
      );
    }
  }
}
