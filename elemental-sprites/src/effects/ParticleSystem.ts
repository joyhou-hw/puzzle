import * as Phaser from 'phaser';
import type { ElementSatellite } from '../objects/ElementSatellite';

/**
 * 粒子系统 — 管理精灵周围的粒子效果
 * 包含: 卫星轨道粒子拖尾 + 环境粒子 + 爆发粒子
 */
export class ParticleSystem {
  private scene: Phaser.Scene;
  private particles: Phaser.GameObjects.Graphics[] = [];
  private particlePool: Phaser.GameObjects.Graphics[] = [];
  private maxParticles = 200;
  private ambientTimer = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** 生成单个粒子 */
  private spawnParticle(x: number, y: number, color: number, size: number, life: number, vx: number, vy: number): void {
    let p: Phaser.GameObjects.Graphics;
    if (this.particlePool.length > 0) {
      p = this.particlePool.pop()!;
      p.setVisible(true);
      p.setAlpha(1);
      p.setPosition(x, y);
    } else {
      if (this.particles.length >= this.maxParticles) return;
      p = this.scene.add.graphics();
      p.setDepth(7);
    }

    p.clear();
    p.fillStyle(color, 0.8);
    p.fillCircle(0, 0, size);
    p.fillStyle(color, 0.3);
    p.fillCircle(0, 0, size * 2);

    this.particles.push(p);

    // 粒子动画
    const fadeTime = life;
    this.scene.tweens.add({
      targets: p,
      x: x + vx * (life / 1000),
      y: y + vy * (life / 1000),
      alpha: 0,
      scaleX: 0.3,
      scaleY: 0.3,
      duration: fadeTime,
      ease: 'Quad.easeOut',
      onComplete: () => {
        const idx = this.particles.indexOf(p);
        if (idx >= 0) this.particles.splice(idx, 1);
        p.setVisible(false);
        this.particlePool.push(p);
      },
    });
  }

  /** 从卫星生成拖尾粒子 */
  emitSatelliteTrail(satellite: ElementSatellite): void {
    const pos = satellite.getWorldPosition();
    const color = satellite.getTrailColor();
    const angle = Math.random() * Math.PI * 2;
    const speed = 10 + Math.random() * 20;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const size = 1 + Math.random() * 2;

    this.spawnParticle(pos.x, pos.y, color, size, 600 + Math.random() * 400, vx, vy);
  }

  /** 生成爆发粒子 (受击/死亡/反应) */
  emitBurst(x: number, y: number, color: number, count: number = 10, spread: number = 80): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const speed = spread + Math.random() * spread;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const size = 2 + Math.random() * 3;
      this.spawnParticle(x, y, color, size, 500 + Math.random() * 300, vx, vy);
    }
  }

  /** 生成环境粒子 (随机在玩家周围飘浮) */
  emitAmbient(x: number, y: number, color: number): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = 30 + Math.random() * 20;
    const px = x + Math.cos(angle) * dist;
    const py = y + Math.sin(angle) * dist;
    const vx = (Math.random() - 0.5) * 10;
    const vy = -20 - Math.random() * 20;
    const size = 1 + Math.random();
    this.spawnParticle(px, py, color, size, 1000 + Math.random() * 500, vx, vy);
  }

  /** 更新粒子系统 */
  update(delta: number, satellites: ElementSatellite[], playerX: number, playerY: number, elementColor: number): void {
    // 卫星拖尾
    for (const sat of satellites) {
      if (sat.shouldEmitTrail()) {
        this.emitSatelliteTrail(sat);
      }
    }

    // 环境粒子
    this.ambientTimer += delta;
    if (this.ambientTimer >= 200) {
      this.ambientTimer = 0;
      this.emitAmbient(playerX, playerY, elementColor);
    }
  }

  /** 销毁 */
  destroy(): void {
    for (const p of this.particles) {
      p.destroy();
    }
    for (const p of this.particlePool) {
      p.destroy();
    }
    this.particles = [];
    this.particlePool = [];
  }
}
