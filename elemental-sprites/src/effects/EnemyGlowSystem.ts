import * as Phaser from 'phaser';

/**
 * 敌人发光增强系统
 * 为贴图模式下的敌人添加动态发光效果
 * 支持红光、橘色光、彩虹光等不同发光类型
 * 击杀时掉落星星特效
 */
export class EnemyGlowSystem {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * 为敌人容器添加发光效果
   * @param container 敌人容器
   * @param color 发光颜色
   * @param isBoss 是否BOSS
   * @param radius 敌人半径
   * @returns 发光Graphics对象，供外部更新
   */
  createGlow(
    container: Phaser.GameObjects.Container,
    color: number,
    isBoss: boolean,
    radius: number,
  ): Phaser.GameObjects.Graphics {
    const glow = this.scene.add.graphics();
    glow.setDepth(3.5);

    const glowRadius = radius * (isBoss ? 2.2 : 1.8);
    const alpha = isBoss ? 0.35 : 0.2;

    // 多层渐变光晕
    for (let i = 0; i < 4; i++) {
      const ratio = 1 - i / 4;
      glow.fillStyle(color, alpha * ratio * 0.5);
      glow.fillCircle(0, 0, glowRadius * (1 - i * 0.15));
    }

    // 添加到容器
    container.add(glow);
    // 移到最底层
    container.moveTo(glow, 0);

    return glow;
  }

  /**
   * 创建彩虹光效果
   */
  createRainbowGlow(
    container: Phaser.GameObjects.Container,
    radius: number,
    isBoss: boolean,
  ): Phaser.GameObjects.Graphics {
    const glow = this.scene.add.graphics();
    glow.setDepth(3.5);
    glow.setBlendMode(Phaser.BlendModes.ADD);

    const glowRadius = radius * (isBoss ? 2.5 : 2.0);
    const colors = [0xff4444, 0xff8844, 0xffee44, 0x44ff44, 0x44aaff, 0xaa44ff];

    for (let i = 0; i < colors.length; i++) {
      const angle = (i / colors.length) * Math.PI * 2;
      const px = Math.cos(angle) * glowRadius * 0.6;
      const py = Math.sin(angle) * glowRadius * 0.6;
      glow.fillStyle(colors[i], 0.25);
      glow.fillCircle(px, py, glowRadius * 0.4);
    }

    container.add(glow);
    container.moveTo(glow, 0);

    // 旋转动画
    this.scene.tweens.add({
      targets: glow,
      angle: 360,
      duration: 3000,
      repeat: -1,
    });

    return glow;
  }

  /**
   * 更新发光脉冲
   */
  updateGlow(glow: Phaser.GameObjects.Graphics, time: number, baseScale: number = 1): void {
    const pulse = 1 + Math.sin(time / 300) * 0.08;
    glow.setScale(baseScale * pulse);
  }

  /**
   * 敌人死亡时掉落星星特效
   */
  spawnStarDeathEffect(x: number, y: number, color: number, count: number = 6): void {
    for (let i = 0; i < count; i++) {
      const star = this.scene.add.graphics();
      star.setDepth(7);
      star.setPosition(x, y);

      // 绘制五角星
      this.drawStar(star, color);

      // 随机方向弹出
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 60 + Math.random() * 80;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed - 40; // 略微向上
      const life = 800 + Math.random() * 400;

      // 旋转动画
      this.scene.tweens.add({
        targets: star,
        angle: 360 * (Math.random() > 0.5 ? 1 : -1),
        duration: life,
        repeat: -1,
      });

      // 弹出+淡出
      this.scene.tweens.add({
        targets: star,
        x: x + vx * (life / 1000),
        y: y + vy * (life / 1000),
        alpha: 0,
        scaleX: 0.3,
        scaleY: 0.3,
        duration: life,
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }

    // 中心闪光
    const flash = this.scene.add.graphics();
    flash.setDepth(6);
    flash.setPosition(x, y);
    flash.fillStyle(0xffffff, 0.8);
    flash.fillCircle(0, 0, 8);
    flash.fillStyle(color, 0.4);
    flash.fillCircle(0, 0, 14);

    this.scene.tweens.add({
      targets: flash,
      scaleX: 3,
      scaleY: 3,
      alpha: 0,
      duration: 400,
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });
  }

  /**
   * 绘制五角星
   */
  private drawStar(graphics: Phaser.GameObjects.Graphics, color: number): void {
    const outerR = 6;
    const innerR = 2.5;

    graphics.fillStyle(color, 0.9);
    graphics.beginPath();

    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) {
        graphics.moveTo(px, py);
      } else {
        graphics.lineTo(px, py);
      }
    }
    graphics.closePath();
    graphics.fillPath();

    // 中心高光
    graphics.fillStyle(0xffffff, 0.6);
    graphics.fillCircle(0, 0, innerR * 0.5);
  }

  /**
   * 持续发光粒子（从敌人身上发出的光点）
   */
  emitGlowParticles(x: number, y: number, color: number, count: number = 3): void {
    for (let i = 0; i < count; i++) {
      const particle = this.scene.add.graphics();
      particle.setDepth(6);
      const angle = Math.random() * Math.PI * 2;
      const startR = 3 + Math.random() * 8;
      const px = x + Math.cos(angle) * startR;
      const py = y + Math.sin(angle) * startR;
      particle.setPosition(px, py);

      particle.fillStyle(color, 0.7);
      particle.fillCircle(0, 0, 1.5);
      particle.fillStyle(color, 0.3);
      particle.fillCircle(0, 0, 3);

      this.scene.tweens.add({
        targets: particle,
        x: px + Math.cos(angle) * 15,
        y: py + Math.sin(angle) * 15,
        alpha: 0,
        duration: 600 + Math.random() * 400,
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy(),
      });
    }
  }

  /**
   * 销毁
   */
  destroy(): void {
    // 无需清理，所有对象由各自的容器管理
  }
}
