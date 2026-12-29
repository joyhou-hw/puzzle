import * as Phaser from 'phaser';
import type { MoveVector } from '../types';
import { MathUtils } from '../utils/MathUtils';

/**
 * 触控操作模块（移动端）— 主流游戏操作布局
 * 左下: 虚拟摇杆（移动）
 * 右下: 发射按钮（自动瞄准最近敌人）+ 切换武器按钮 + 切换元素按钮
 *
 * 设计参考主流双指手机游戏:
 * - 左手拇指控制移动方向
 * - 右手拇指控制射击
 * - 射击自动瞄准最近敌人，无需精确瞄准
 * - 右下角按钮区可切换武器/元素
 */
export class TouchJoystick {
  private scene: Phaser.Scene;
  private moveVector: MoveVector = { x: 0, y: 0 };

  // 左下虚拟摇杆（移动）
  private moveTouchId: number | null = null;
  private moveBase!: Phaser.GameObjects.Graphics;
  private moveKnob!: Phaser.GameObjects.Graphics;
  private moveActive = false;
  private moveBaseX = 0;
  private moveBaseY = 0;

  // 右下发射按钮
  private fireButton!: Phaser.GameObjects.Graphics;
  private fireTouchId: number | null = null;
  private fireActive = false;

  // 切换武器按钮
  private weaponButton!: Phaser.GameObjects.Graphics;
  private weaponTouchId: number | null = null;
  private weaponLabel!: Phaser.GameObjects.Text;

  // 切换元素按钮
  private elementButton!: Phaser.GameObjects.Graphics;
  private elementTouchId: number | null = null;
  private elementLabel!: Phaser.GameObjects.Text;

  // 回调
  private onWeaponSwitch: (() => void) | null = null;
  private onElementSwitch: (() => void) | null = null;

  // 区域提示
  private moveHint!: Phaser.GameObjects.Text;

  // 布局参数（屏幕变化时更新）
  private layoutParams: {
    fireX: number; fireY: number; fireRadius: number;
    weaponX: number; weaponY: number; weaponRadius: number;
    elementX: number; elementY: number; elementRadius: number;
    margin: number; isLandscape: boolean;
  } | null = null;

  private readonly maxRadius = 50;
  private isMobile: boolean;
  private pointerIdUnreliable = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.isMobile = this.detectMobile();

    if (this.isMobile) {
      this.createControls();
      this.setupTouch();
    }
  }

  private detectMobile(): boolean {
    return /Android|iPhone|iPad|iPod|Mobile|Tablet|OpenHarmony|HarmonyOS/i.test(navigator.userAgent);
  }

  /**
   * 设置切换回调
   */
  setSwitchCallbacks(onWeapon: () => void, onElement: () => void): void {
    this.onWeaponSwitch = onWeapon;
    this.onElementSwitch = onElement;
  }

  /**
   * 创建所有触控控件 — 根据屏幕比例自适应布局
   */
  private createControls(): void {
    const { width, height } = this.scene.scale;

    // 判断横屏/竖屏，计算触控区域
    const isLandscape = width >= height;
    const margin = isLandscape ? 70 : 50;

    // 左下虚拟摇杆
    this.moveBase = this.scene.add.graphics();
    this.moveBase.setDepth(50);
    this.moveBase.setVisible(false);

    this.moveKnob = this.scene.add.graphics();
    this.moveKnob.setDepth(51);
    this.moveKnob.setVisible(false);

    // 左下移动提示
    this.moveHint = this.scene.add
      .text(margin, height - margin, '移动', {
        fontSize: '12px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(49)
      .setScrollFactor(0)
      .setAlpha(0.25);

    // 右下发射按钮（大圆形）— 根据屏幕大小自适应
    const fireRadius = isLandscape ? 35 : 28;
    const fireX = width - margin;
    const fireY = height - margin;
    this.fireButton = this.scene.add.graphics();
    this.fireButton.setDepth(50);
    this.fireButton.setScrollFactor(0);
    this.drawFireButton(fireX, fireY, false, fireRadius);
    this.fireButton.setInteractive(
      new Phaser.Geom.Circle(fireX, fireY, fireRadius),
      Phaser.Geom.Circle.Contains,
    );

    // 武器切换按钮（发射按钮左侧）
    const smallRadius = isLandscape ? 22 : 18;
    const weaponX = width - margin - 75;
    const weaponY = height - margin - 15;
    this.weaponButton = this.scene.add.graphics();
    this.weaponButton.setDepth(50);
    this.weaponButton.setScrollFactor(0);
    this.drawSmallButton(this.weaponButton, weaponX, weaponY, 0x6a5acd, 'W', smallRadius);
    this.weaponButton.setInteractive(
      new Phaser.Geom.Circle(weaponX, weaponY, smallRadius),
      Phaser.Geom.Circle.Contains,
    );

    this.weaponLabel = this.scene.add
      .text(weaponX, weaponY, '武器', {
        fontSize: '10px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(51)
      .setScrollFactor(0);

    // 元素切换按钮（发射按钮左上方）
    const elementX = width - margin - 75;
    const elementY = height - margin - 70;
    this.elementButton = this.scene.add.graphics();
    this.elementButton.setDepth(50);
    this.elementButton.setScrollFactor(0);
    this.drawSmallButton(this.elementButton, elementX, elementY, 0xff8844, 'E', smallRadius);
    this.elementButton.setInteractive(
      new Phaser.Geom.Circle(elementX, elementY, smallRadius),
      Phaser.Geom.Circle.Contains,
    );

    this.elementLabel = this.scene.add
      .text(elementX, elementY, '元素', {
        fontSize: '10px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(51)
      .setScrollFactor(0);

    // 保存当前布局参数供触摸事件使用
    this.layoutParams = {
      fireX,
      fireY,
      fireRadius,
      weaponX,
      weaponY,
      weaponRadius: smallRadius,
      elementX,
      elementY,
      elementRadius: smallRadius,
      margin,
      isLandscape,
    };
  }

  /** 绘制发射按钮 */
  private drawFireButton(x: number, y: number, pressed: boolean, radius: number = 32): void {
    this.fireButton.clear();
    this.fireButton.setScrollFactor(0);

    const r = pressed ? radius - 4 : radius;
    const alpha = pressed ? 0.6 : 0.4;

    // 外圈光晕
    this.fireButton.fillStyle(0xff6b3d, 0.1);
    this.fireButton.fillCircle(x, y, r + 8);
    // 主体
    this.fireButton.fillStyle(0xff6b3d, alpha);
    this.fireButton.fillCircle(x, y, r);
    // 内圈
    this.fireButton.fillStyle(0xff8844, alpha * 0.8);
    this.fireButton.fillCircle(x, y, r - 6);
    // 中心
    this.fireButton.fillStyle(0xffffff, 0.4);
    this.fireButton.fillCircle(x, y, r - 12);
    // 描边
    this.fireButton.lineStyle(2, 0xff6b3d, 0.8);
    this.fireButton.strokeCircle(x, y, r);
    this.fireButton.lineStyle(1, 0xffffff, 0.3);
    this.fireButton.strokeCircle(x, y, r - 6);

    // 攻击图标（十字准星）
    this.fireButton.lineStyle(2, 0xffffff, 0.6);
    this.fireButton.beginPath();
    this.fireButton.moveTo(x - 8, y);
    this.fireButton.lineTo(x - 4, y);
    this.fireButton.moveTo(x + 4, y);
    this.fireButton.lineTo(x + 8, y);
    this.fireButton.moveTo(x, y - 8);
    this.fireButton.lineTo(x, y - 4);
    this.fireButton.moveTo(x, y + 4);
    this.fireButton.lineTo(x, y + 8);
    this.fireButton.strokePath();
  }

  /** 绘制小按钮 */
  private drawSmallButton(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    color: number,
    _label: string,
    radius: number = 20,
  ): void {
    g.clear();

    // 外圈
    g.fillStyle(color, 0.1);
    g.fillCircle(x, y, radius + 4);
    // 主体
    g.fillStyle(color, 0.35);
    g.fillCircle(x, y, radius);
    // 内圈
    g.fillStyle(0xffffff, 0.15);
    g.fillCircle(x, y, radius - 6);
    // 描边
    g.lineStyle(2, color, 0.7);
    g.strokeCircle(x, y, radius);
    g.lineStyle(1, 0xffffff, 0.2);
    g.strokeCircle(x, y, radius - 6);
  }

  /**
   * 设置触摸事件
   */
  private setupTouch(): void {
    const { width, height } = this.scene.scale;

    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // 检测 pointer.id 可靠性
      const knownIds = [this.moveTouchId, this.fireTouchId, this.weaponTouchId, this.elementTouchId].filter(
        (id) => id !== null,
      );
      if (knownIds.length >= 2 && knownIds.every((id) => id === knownIds[0])) {
        this.pointerIdUnreliable = true;
      }

      // 判断触摸区域
      const isLeftSide = pointer.x < width / 2;
      const isBottomArea = pointer.y > height * 0.4;

      // 左下区域 → 移动摇杆
      if (isLeftSide && isBottomArea && this.moveTouchId === null) {
        this.moveTouchId = pointer.id;
        this.moveActive = true;
        this.moveBaseX = pointer.x;
        this.moveBaseY = pointer.y;
        this.drawMoveBase(pointer.x, pointer.y);
        this.drawMoveKnob();
        this.moveKnob.setPosition(pointer.x, pointer.y);
        this.moveBase.setVisible(true);
        this.moveKnob.setVisible(true);
        this.moveHint.setAlpha(0);
        return;
      }

      // 右下区域 → 检查命中哪个按钮
      if (!isLeftSide && isBottomArea && this.layoutParams) {
        const lp = this.layoutParams;

        // 检查是否命中发射按钮
        const fireDist = Math.hypot(pointer.x - lp.fireX, pointer.y - lp.fireY);
        if (fireDist <= lp.fireRadius && this.fireTouchId === null) {
          this.fireTouchId = pointer.id;
          this.fireActive = true;
          this.drawFireButton(lp.fireX, lp.fireY, true, lp.fireRadius);
          return;
        }

        // 检查是否命中武器按钮
        const weaponDist = Math.hypot(pointer.x - lp.weaponX, pointer.y - lp.weaponY);
        if (weaponDist <= lp.weaponRadius && this.weaponTouchId === null) {
          this.weaponTouchId = pointer.id;
          if (this.onWeaponSwitch) this.onWeaponSwitch();
          return;
        }

        // 检查是否命中元素按钮
        const elementDist = Math.hypot(pointer.x - lp.elementX, pointer.y - lp.elementY);
        if (elementDist <= lp.elementRadius && this.elementTouchId === null) {
          this.elementTouchId = pointer.id;
          if (this.onElementSwitch) this.onElementSwitch();
          return;
        }
      }
    });

    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      // 更新移动摇杆
      if (this.moveActive) {
        const shouldUpdate = this.pointerIdUnreliable
          ? pointer.x < width / 2
          : pointer.id === this.moveTouchId;

        if (shouldUpdate) {
          const dx = pointer.x - this.moveBaseX;
          const dy = pointer.y - this.moveBaseY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > this.maxRadius) {
            const angle = Math.atan2(dy, dx);
            this.moveKnob.setPosition(
              this.moveBaseX + Math.cos(angle) * this.maxRadius,
              this.moveBaseY + Math.sin(angle) * this.maxRadius,
            );
          } else {
            this.moveKnob.setPosition(pointer.x, pointer.y);
          }

          const nx = MathUtils.clamp(dx / this.maxRadius, -1, 1);
          const ny = MathUtils.clamp(dy / this.maxRadius, -1, 1);
          this.moveVector = MathUtils.normalize(nx, ny);
        }
      }
    });

    this.scene.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const { width } = this.scene.scale;

      // 释放移动摇杆
      if (this.moveActive) {
        const shouldRelease = this.pointerIdUnreliable
          ? pointer.x < width / 2
          : pointer.id === this.moveTouchId;

        if (shouldRelease) {
          this.moveTouchId = null;
          this.moveActive = false;
          this.moveVector = { x: 0, y: 0 };
          this.moveBase.setVisible(false);
          this.moveKnob.setVisible(false);
        }
      }

      // 释放发射按钮
      if (this.fireActive) {
        const shouldRelease = this.pointerIdUnreliable
          ? pointer.x >= width / 2
          : pointer.id === this.fireTouchId;

        if (shouldRelease && this.layoutParams) {
          this.fireTouchId = null;
          this.fireActive = false;
          this.drawFireButton(this.layoutParams.fireX, this.layoutParams.fireY, false, this.layoutParams.fireRadius);
        }
      }

      // 释放武器按钮
      if (this.weaponTouchId !== null) {
        if (this.pointerIdUnreliable ? pointer.x >= width / 2 : pointer.id === this.weaponTouchId) {
          this.weaponTouchId = null;
        }
      }

      // 释放元素按钮
      if (this.elementTouchId !== null) {
        if (this.pointerIdUnreliable ? pointer.x >= width / 2 : pointer.id === this.elementTouchId) {
          this.elementTouchId = null;
        }
      }
    });
  }

  /** 绘制摇杆底盘 */
  private drawMoveBase(x: number, y: number): void {
    this.moveBase.clear();
    this.moveBase.setPosition(0, 0);
    // 外圈
    this.moveBase.lineStyle(3, 0x8a7cf0, 0.4);
    this.moveBase.strokeCircle(x, y, this.maxRadius + 6);
    // 内圈
    this.moveBase.lineStyle(2, 0x8a7cf0, 0.15);
    this.moveBase.strokeCircle(x, y, this.maxRadius);
    this.moveBase.fillStyle(0x8a7cf0, 0.05);
    this.moveBase.fillCircle(x, y, this.maxRadius);
    // 十字
    this.moveBase.lineStyle(1, 0x8a7cf0, 0.1);
    this.moveBase.beginPath();
    this.moveBase.moveTo(x - this.maxRadius, y);
    this.moveBase.lineTo(x + this.maxRadius, y);
    this.moveBase.moveTo(x, y - this.maxRadius);
    this.moveBase.lineTo(x, y + this.maxRadius);
    this.moveBase.strokePath();
  }

  /** 绘制摇杆旋钮 */
  private drawMoveKnob(): void {
    this.moveKnob.clear();
    // 外发光
    this.moveKnob.fillStyle(0x8a7cf0, 0.12);
    this.moveKnob.fillCircle(0, 0, 18);
    // 主体
    this.moveKnob.fillStyle(0x8a7cf0, 0.35);
    this.moveKnob.fillCircle(0, 0, 12);
    // 内核
    this.moveKnob.fillStyle(0xffffff, 0.5);
    this.moveKnob.fillCircle(0, 0, 7);
    // 中心
    this.moveKnob.fillStyle(0xffffff, 0.8);
    this.moveKnob.fillCircle(0, 0, 3);
  }

  /** 更新 */
  update(): void {
    // 触控状态在事件中更新
  }

  getMoveVector(): MoveVector {
    return this.moveVector;
  }

  /**
   * 获取瞄准角度 — 自动瞄准最近敌人
   * 由GameScene传入最近敌人方向
   */
  getAimAngle(_originX: number, _originY: number): number {
    // 返回0表示让GameScene使用自动瞄准
    return 0;
  }

  isShooting(): boolean {
    return this.fireActive;
  }

  get isAvailable(): boolean {
    return this.isMobile;
  }

  /** 屏幕变化时重新布局 */
  resize(): void {
    // 销毁旧控件并重建
    this.moveBase.destroy();
    this.moveKnob.destroy();
    this.fireButton.destroy();
    this.weaponButton.destroy();
    this.elementButton.destroy();
    this.weaponLabel.destroy();
    this.elementLabel.destroy();
    this.moveHint.destroy();

    this.moveTouchId = null;
    this.fireTouchId = null;
    this.weaponTouchId = null;
    this.elementTouchId = null;
    this.moveActive = false;
    this.fireActive = false;
    this.moveVector = { x: 0, y: 0 };

    this.createControls();
  }

  /** 销毁 */
  destroy(): void {
    this.moveBase?.destroy();
    this.moveKnob?.destroy();
    this.fireButton?.destroy();
    this.weaponButton?.destroy();
    this.elementButton?.destroy();
    this.weaponLabel?.destroy();
    this.elementLabel?.destroy();
    this.moveHint?.destroy();
  }
}
