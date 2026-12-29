import * as Phaser from 'phaser';

/**
 * 方向箭头指示器
 * 在角色四周显示半透明箭头，指示当前移动方向
 * 兼容手机触控和电脑键盘操作
 * 运动时有"向前拉"的动画效果
 */
export class DirectionArrow {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private arrow: Phaser.GameObjects.Graphics;
  private trail: Phaser.GameObjects.Graphics;
  private lastVx = 0;
  private lastVy = 0;
  private currentAngle = 0;
  private isVisible = false;
  private pulseTime = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0);
    this.container.setDepth(9);

    // 拖尾效果（在箭头后方）
    this.trail = scene.add.graphics();
    this.trail.setDepth(8);
    this.container.add(this.trail);

    // 箭头主体
    this.arrow = scene.add.graphics();
    this.arrow.setDepth(9);
    this.container.add(this.arrow);

    this.drawArrow(0);
    this.setVisible(false);
  }

  /**
   * 设置方向和强度
   * @param vx X方向速度（归一化 -1~1）
   * @param vy Y方向速度（归一化 -1~1）
   * @param speed 实际速度大小（用于动画效果）
   */
  setDirection(vx: number, vy: number, speed: number): void {
    const magnitude = Math.sqrt(vx * vx + vy * vy);

    if (magnitude < 0.05) {
      // 没有移动输入，隐藏箭头
      this.setVisible(false);
      this.lastVx = 0;
      this.lastVy = 0;
      return;
    }

    // 计算角度
    const angle = Math.atan2(vy, vx);
    this.currentAngle = angle;
    this.lastVx = vx;
    this.lastVy = vy;

    // 显示箭头
    this.setVisible(true);

    // 根据速度强度调整箭头偏移距离（"向前拉"效果）
    const intensity = Math.min(magnitude, 1);
    const offset = 25 + intensity * 15;

    // 重绘箭头
    this.drawArrow(angle, offset, intensity);
  }

  /**
   * 绘制箭头
   */
  private drawArrow(angle: number, offset: number = 30, intensity: number = 1): void {
    this.arrow.clear();
    this.trail.clear();

    // 计算箭头位置
    const ax = Math.cos(angle) * offset;
    const ay = Math.sin(angle) * offset;

    // 绘制拖尾（从角色到箭头之间的渐变线条）
    const trailAlpha = 0.2 * intensity;
    this.trail.lineStyle(1, 0xffffff, trailAlpha);
    for (let i = 0; i < 5; i++) {
      const ratio = i / 5;
      const tx = Math.cos(angle) * (offset * ratio);
      const ty = Math.sin(angle) * (offset * ratio);
      const dotR = 2 + ratio * 2;
      this.trail.fillStyle(0xffffff, trailAlpha * (1 - ratio));
      this.trail.fillCircle(tx, ty, dotR);
    }

    // 绘制箭头主体（三角形指向移动方向）
    const arrowSize = 8 + intensity * 4;
    const alpha = 0.4 + intensity * 0.3;

    // 外层光晕箭头
    this.arrow.fillStyle(0xffffff, alpha * 0.3);
    this.drawArrowShape(ax, ay, angle, arrowSize + 4);

    // 主箭头
    this.arrow.fillStyle(0xffffff, alpha);
    this.drawArrowShape(ax, ay, angle, arrowSize);

    // 箭头中心高光
    this.arrow.fillStyle(0xddccff, alpha * 0.8);
    this.drawArrowShape(ax, ay, angle, arrowSize * 0.5);
  }

  /**
   * 绘制箭头形状（三角形）
   */
  private drawArrowShape(cx: number, cy: number, angle: number, size: number): void {
    const tip = size;
    const base = size * 0.6;

    // 箭头三个顶点
    const p1x = cx + Math.cos(angle) * tip;
    const p1y = cy + Math.sin(angle) * tip;
    const p2x = cx + Math.cos(angle + Math.PI - 0.4) * base;
    const p2y = cy + Math.sin(angle + Math.PI - 0.4) * base;
    const p3x = cx + Math.cos(angle + Math.PI + 0.4) * base;
    const p3y = cy + Math.sin(angle + Math.PI + 0.4) * base;

    this.arrow.beginPath();
    this.arrow.moveTo(p1x, p1y);
    this.arrow.lineTo(p2x, p2y);
    this.arrow.lineTo(p3x, p3y);
    this.arrow.closePath();
    this.arrow.fillPath();
  }

  /**
   * 更新动画（脉冲效果）
   */
  update(delta: number): void {
    if (!this.isVisible) return;

    this.pulseTime += delta / 1000;
    const pulse = 1 + Math.sin(this.pulseTime * 4) * 0.1;
    this.arrow.setScale(pulse);

    // 向前拉的动画 — 重新绘制时 offset 已有脉冲感
    // 这里加一个额外的位移波动
    const pullOffset = Math.sin(this.pulseTime * 3) * 3;
    this.arrow.x = Math.cos(this.currentAngle) * pullOffset;
    this.arrow.y = Math.sin(this.currentAngle) * pullOffset;
    this.trail.x = this.arrow.x;
    this.trail.y = this.arrow.y;
  }

  /**
   * 设置位置（跟随玩家）
   */
  setPosition(x: number, y: number): void {
    this.container.setPosition(x, y);
  }

  /**
   * 设置可见性
   */
  private setVisible(visible: boolean): void {
    this.isVisible = visible;
    this.container.setVisible(visible);
  }

  /**
   * 销毁
   */
  destroy(): void {
    this.arrow.destroy();
    this.trail.destroy();
    this.container.destroy();
  }
}
