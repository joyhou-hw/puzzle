import * as Phaser from 'phaser';
import type { MoveVector } from '../types';
import { MathUtils } from '../utils/MathUtils';

/**
 * 触控双摇杆模块（移动端 fallback）
 */
export class TouchJoystick {
  private scene: Phaser.Scene;
  private moveVector: MoveVector = { x: 0, y: 0 };
  private aimX = 0;
  private aimY = 0;
  private isFiring = false;

  // 左摇杆（移动）
  private leftStickX = 0;
  private leftStickY = 0;
  private leftTouchId: number | null = null;
  private leftBase!: Phaser.GameObjects.Image;
  private leftKnob!: Phaser.GameObjects.Image;
  private leftActive = false;

  // 右摇杆（瞄准/射击）
  private rightTouchId: number | null = null;
  private rightBase!: Phaser.GameObjects.Image;
  private rightKnob!: Phaser.GameObjects.Image;
  private rightActive = false;
  private rightStartX = 0;
  private rightStartY = 0;

  private readonly maxRadius = 60;
  private isMobile: boolean;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.isMobile = this.detectMobile();

    if (this.isMobile) {
      this.createJoysticks();
      this.setupTouch();
    }
  }

  private detectMobile(): boolean {
    return /Android|iPhone|iPad|iPod|Mobile|Tablet|OpenHarmony|HarmonyOS/i.test(navigator.userAgent);
  }

  private createJoysticks(): void {
    const { width, height } = this.scene.scale;

    // 左摇杆（左下区域）
    this.leftBase = this.scene.add
      .image(width * 0.2, height * 0.75, 'player')
      .setAlpha(0.2)
      .setScale(2.5)
      .setVisible(false)
      .setDepth(50);

    this.leftKnob = this.scene.add
      .image(width * 0.2, height * 0.75, 'player')
      .setAlpha(0.5)
      .setScale(1.5)
      .setVisible(false)
      .setDepth(51);

    // 右摇杆（右下区域）
    this.rightBase = this.scene.add
      .image(width * 0.8, height * 0.75, 'projectile_fire')
      .setAlpha(0.2)
      .setScale(2.5)
      .setVisible(false)
      .setDepth(50);

    this.rightKnob = this.scene.add
      .image(width * 0.8, height * 0.75, 'projectile_fire')
      .setAlpha(0.5)
      .setScale(1.5)
      .setVisible(false)
      .setDepth(51);
  }

  private setupTouch(): void {
    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const { width } = this.scene.scale;

      if (pointer.x < width / 2 && this.leftTouchId === null) {
        // 左摇杆
        this.leftTouchId = pointer.id;
        this.leftActive = true;
        this.leftBase.setPosition(pointer.x, pointer.y).setVisible(true);
        this.leftKnob.setPosition(pointer.x, pointer.y).setVisible(true);
      } else if (pointer.x >= width / 2 && this.rightTouchId === null) {
        // 右摇杆
        this.rightTouchId = pointer.id;
        this.rightActive = true;
        this.rightStartX = pointer.x;
        this.rightStartY = pointer.y;
        this.rightBase.setPosition(pointer.x, pointer.y).setVisible(true);
        this.rightKnob.setPosition(pointer.x, pointer.y).setVisible(true);
      }
    });

    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const { width } = this.scene.scale;

      // 当两个摇杆的 pointer.id 相同时（如鸿蒙浏览器），说明 pointer.id 不可靠，
      // 改用 x 坐标区分左右摇杆
      const idUnreliable =
        this.leftTouchId !== null &&
        this.rightTouchId !== null &&
        this.leftTouchId === this.rightTouchId;

      const isLeftSide = pointer.x < width / 2;

      // 更新左摇杆
      if (this.leftActive) {
        const shouldUpdateLeft = idUnreliable ? isLeftSide : pointer.id === this.leftTouchId;

        if (shouldUpdateLeft) {
          const dx = pointer.x - this.leftBase.x;
          const dy = pointer.y - this.leftBase.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > this.maxRadius) {
            const angle = Math.atan2(dy, dx);
            this.leftKnob.setPosition(
              this.leftBase.x + Math.cos(angle) * this.maxRadius,
              this.leftBase.y + Math.sin(angle) * this.maxRadius,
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
        const shouldUpdateRight = idUnreliable ? !isLeftSide : pointer.id === this.rightTouchId;

        if (shouldUpdateRight) {
          const dx = pointer.x - this.rightBase.x;
          const dy = pointer.y - this.rightBase.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > this.maxRadius) {
            const angle = Math.atan2(dy, dx);
            this.rightKnob.setPosition(
              this.rightBase.x + Math.cos(angle) * this.maxRadius,
              this.rightBase.y + Math.sin(angle) * this.maxRadius,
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

      // 同上：当 pointer.id 不可靠时，用 x 坐标判断释放哪个摇杆
      const idUnreliable =
        this.leftTouchId !== null &&
        this.rightTouchId !== null &&
        this.leftTouchId === this.rightTouchId;

      const isLeftSide = pointer.x < width / 2;

      if (this.leftActive) {
        const shouldReleaseLeft = idUnreliable ? isLeftSide : pointer.id === this.leftTouchId;

        if (shouldReleaseLeft) {
          this.leftTouchId = null;
          this.leftActive = false;
          this.moveVector = { x: 0, y: 0 };
          this.leftBase.setVisible(false);
          this.leftKnob.setVisible(false);
        }
      }

      if (this.rightActive) {
        const shouldReleaseRight = idUnreliable ? !isLeftSide : pointer.id === this.rightTouchId;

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
