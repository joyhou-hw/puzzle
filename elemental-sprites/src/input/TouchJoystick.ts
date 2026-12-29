import * as Phaser from 'phaser';
import type { MoveVector } from '../types';
import { MathUtils } from '../utils/MathUtils';

/**
 * 触控双摇杆模块（移动端）
 * 左半屏控制移动，右半屏控制瞄准+射击
 * 摇杆跟随手指按下位置动态生成
 * 带有明确的区域指示线和标签
 */
export class TouchJoystick {
  private scene: Phaser.Scene;
  private moveVector: MoveVector = { x: 0, y: 0 };
  private aimX = 0;
  private aimY = 0;
  private isFiring = false;

  // 左摇杆（移动）
  private leftTouchId: number | null = null;
  private leftBase!: Phaser.GameObjects.Graphics;
  private leftKnob!: Phaser.GameObjects.Graphics;
  private leftActive = false;
  private leftBaseX = 0;
  private leftBaseY = 0;

  // 右摇杆（瞄准/射击）
  private rightTouchId: number | null = null;
  private rightBase!: Phaser.GameObjects.Graphics;
  private rightKnob!: Phaser.GameObjects.Graphics;
  private rightActive = false;
  private rightBaseX = 0;
  private rightBaseY = 0;

  // 区域指示器
  private zoneDivider!: Phaser.GameObjects.Graphics;
  private zoneLabelLeft!: Phaser.GameObjects.Text;
  private zoneLabelRight!: Phaser.GameObjects.Text;
  private zoneHintAlpha = 0.15;

  private readonly maxRadius = 55;
  private isMobile: boolean;
  private pointerIdUnreliable = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.isMobile = this.detectMobile();

    if (this.isMobile) {
      this.createZoneIndicators();
      this.createJoysticks();
      this.setupTouch();
    }
  }

  private detectMobile(): boolean {
    return /Android|iPhone|iPad|iPod|Mobile|Tablet|OpenHarmony|HarmonyOS/i.test(navigator.userAgent);
  }

  /**
   * 创建区域指示器 — 明确左右半屏的操作分区
   */
  private createZoneIndicators(): void {
    const { width, height } = this.scene.scale;

    // 中线分隔
    this.zoneDivider = this.scene.add.graphics();
    this.zoneDivider.setDepth(48);
    this.zoneDivider.setScrollFactor(0);
    this.zoneDivider.lineStyle(1, 0x8a7cf0, this.zoneHintAlpha);
    this.zoneDivider.beginPath();
    this.zoneDivider.moveTo(width / 2, height * 0.4);
    this.zoneDivider.lineTo(width / 2, height);
    this.zoneDivider.strokePath();

    // 左侧移动区域提示
    this.zoneLabelLeft = this.scene.add
      .text(width * 0.25, height * 0.85, '◀ 移动', {
        fontSize: '14px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(48)
      .setScrollFactor(0)
      .setAlpha(this.zoneHintAlpha);

    // 右侧射击区域提示
    this.zoneLabelRight = this.scene.add
      .text(width * 0.75, height * 0.85, '射击 ▶', {
        fontSize: '14px',
        color: '#ff8844',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(48)
      .setScrollFactor(0)
      .setAlpha(this.zoneHintAlpha);
  }

  private createJoysticks(): void {
    // 左摇杆（移动）— 使用 Graphics 绘制
    this.leftBase = this.scene.add.graphics();
    this.leftBase.setDepth(50);
    this.leftBase.setVisible(false);

    this.leftKnob = this.scene.add.graphics();
    this.leftKnob.setDepth(51);
    this.leftKnob.setVisible(false);

    // 右摇杆（瞄准/射击）
    this.rightBase = this.scene.add.graphics();
    this.rightBase.setDepth(50);
    this.rightBase.setVisible(false);

    this.rightKnob = this.scene.add.graphics();
    this.rightKnob.setDepth(51);
    this.rightKnob.setVisible(false);
  }

  /**
   * 绘制摇杆底盘
   */
  private drawBase(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number): void {
    g.clear();
    g.setPosition(x, y);
    // 外圈
    g.lineStyle(3, color, 0.5);
    g.strokeCircle(0, 0, this.maxRadius + 8);
    // 内圈渐变
    g.lineStyle(2, color, 0.2);
    g.strokeCircle(0, 0, this.maxRadius);
    g.fillStyle(color, 0.05);
    g.fillCircle(0, 0, this.maxRadius);
    // 十字方向指示
    g.lineStyle(1, color, 0.15);
    g.beginPath();
    g.moveTo(-this.maxRadius, 0);
    g.lineTo(this.maxRadius, 0);
    g.moveTo(0, -this.maxRadius);
    g.lineTo(0, this.maxRadius);
    g.strokePath();
  }

  /**
   * 绘制摇杆旋钮
   */
  private drawKnob(g: Phaser.GameObjects.Graphics, color: number): void {
    g.clear();
    // 外发光
    g.fillStyle(color, 0.15);
    g.fillCircle(0, 0, 20);
    // 主体
    g.fillStyle(color, 0.4);
    g.fillCircle(0, 0, 14);
    // 内核
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(0, 0, 8);
    // 中心点
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(0, 0, 3);
  }

  private setupTouch(): void {
    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const { width } = this.scene.scale;
      const isLeftSide = pointer.x < width / 2;

      // 检测 pointer.id 是否可靠（有些浏览器所有触摸返回相同 id）
      if (this.leftTouchId !== null && this.rightTouchId !== null) {
        if (this.leftTouchId === this.rightTouchId) {
          this.pointerIdUnreliable = true;
        }
      }

      if (isLeftSide && this.leftTouchId === null) {
        // 左摇杆
        this.leftTouchId = pointer.id;
        this.leftActive = true;
        this.leftBaseX = pointer.x;
        this.leftBaseY = pointer.y;
        this.drawBase(this.leftBase, pointer.x, pointer.y, 0x8a7cf0);
        this.drawKnob(this.leftKnob, 0x8a7cf0);
        this.leftKnob.setPosition(pointer.x, pointer.y);
        this.leftBase.setVisible(true);
        this.leftKnob.setVisible(true);

        // 淡出该区域提示
        this.zoneLabelLeft.setAlpha(0);
        this.zoneDivider.setAlpha(0);
      } else if (!isLeftSide && this.rightTouchId === null) {
        // 右摇杆
        this.rightTouchId = pointer.id;
        this.rightActive = true;
        this.rightBaseX = pointer.x;
        this.rightBaseY = pointer.y;
        this.drawBase(this.rightBase, pointer.x, pointer.y, 0xff8844);
        this.drawKnob(this.rightKnob, 0xff8844);
        this.rightKnob.setPosition(pointer.x, pointer.y);
        this.rightBase.setVisible(true);
        this.rightKnob.setVisible(true);

        this.zoneLabelRight.setAlpha(0);
        this.zoneDivider.setAlpha(0);
      }
    });

    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const { width } = this.scene.scale;
      const isLeftSide = pointer.x < width / 2;

      // 更新左摇杆
      if (this.leftActive) {
        const shouldUpdateLeft = this.pointerIdUnreliable
          ? isLeftSide
          : pointer.id === this.leftTouchId;

        if (shouldUpdateLeft) {
          const dx = pointer.x - this.leftBaseX;
          const dy = pointer.y - this.leftBaseY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > this.maxRadius) {
            const angle = Math.atan2(dy, dx);
            this.leftKnob.setPosition(
              this.leftBaseX + Math.cos(angle) * this.maxRadius,
              this.leftBaseY + Math.sin(angle) * this.maxRadius,
            );
          } else {
            this.leftKnob.setPosition(pointer.x, pointer.y);
          }

          // 归一化移动向量
          const nx = MathUtils.clamp(dx / this.maxRadius, -1, 1);
          const ny = MathUtils.clamp(dy / this.maxRadius, -1, 1);
          this.moveVector = MathUtils.normalize(nx, ny);
        }
      }

      // 更新右摇杆
      if (this.rightActive) {
        const shouldUpdateRight = this.pointerIdUnreliable
          ? !isLeftSide
          : pointer.id === this.rightTouchId;

        if (shouldUpdateRight) {
          const dx = pointer.x - this.rightBaseX;
          const dy = pointer.y - this.rightBaseY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > this.maxRadius) {
            const angle = Math.atan2(dy, dx);
            this.rightKnob.setPosition(
              this.rightBaseX + Math.cos(angle) * this.maxRadius,
              this.rightBaseY + Math.sin(angle) * this.maxRadius,
            );
          } else {
            this.rightKnob.setPosition(pointer.x, pointer.y);
          }

          this.aimX = dx;
          this.aimY = dy;
          this.isFiring = dist > 10;
        }
      }
    });

    this.scene.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const { width } = this.scene.scale;
      const isLeftSide = pointer.x < width / 2;

      if (this.leftActive) {
        const shouldReleaseLeft = this.pointerIdUnreliable
          ? isLeftSide
          : pointer.id === this.leftTouchId;

        if (shouldReleaseLeft) {
          this.leftTouchId = null;
          this.leftActive = false;
          this.moveVector = { x: 0, y: 0 };
          this.leftBase.setVisible(false);
          this.leftKnob.setVisible(false);
        }
      }

      if (this.rightActive) {
        const shouldReleaseRight = this.pointerIdUnreliable
          ? !isLeftSide
          : pointer.id === this.rightTouchId;

        if (shouldReleaseRight) {
          this.rightTouchId = null;
          this.rightActive = false;
          this.isFiring = false;
          this.aimX = 0;
          this.aimY = 0;
          this.rightBase.setVisible(false);
          this.rightKnob.setVisible(false);
        }
      }
    });
  }

  /** 更新 */
  update(): void {
    // 触控状态在事件中更新
  }

  getMoveVector(): MoveVector {
    return this.moveVector;
  }

  getAimAngle(_originX: number, _originY: number): number {
    if (this.aimX === 0 && this.aimY === 0) return 0;
    return Math.atan2(this.aimY, this.aimX);
  }

  isShooting(): boolean {
    return this.isFiring;
  }

  get isAvailable(): boolean {
    return this.isMobile;
  }
}
