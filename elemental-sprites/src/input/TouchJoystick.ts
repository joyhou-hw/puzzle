import * as Phaser from 'phaser';
import type { MoveVector } from '../types';
import { MathUtils } from '../utils/MathUtils';

/**
 * 触控操作模块（移动端）— 主流游戏操作布局
 * 左下: 虚拟摇杆（移动）— 始终可见的半透明底盘
 * 右下: 发射按钮（自动瞄准最近敌人）+ 切换武器按钮 + 切换元素按钮
 *
 * 所有按钮带按下反馈效果（缩放+高亮）
 * 布局始终横向排布（竖屏时也用横向布局，玩家自行横握手机）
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
  // 摇杆默认位置（始终可见的底盘）
  private moveDefaultX = 0;
  private moveDefaultY = 0;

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

  // 布局参数（屏幕变化时更新，用于手动命中检测）
  private layoutParams: {
    fireX: number; fireY: number; fireRadius: number;
    weaponX: number; weaponY: number; weaponRadius: number;
    elementX: number; elementY: number; elementRadius: number;
    margin: number;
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
   * 创建所有触控控件 — 始终按横屏方向布局
   *
   * 无论竖屏还是横屏，都按"宽边=横向，短边=纵向"来排布：
   * - 摇杆在左下角
   * - 发射/武器/元素按钮在右下角横向排开
   * - 使用短边方向计算安全边距，确保按钮不超出屏幕
   */
  private createControls(): void {
    const { width, height } = this.scene.scale;

    // 始终按横屏方向布局：宽边=水平方向，短边=垂直方向
    // 无论屏幕实际比例如何，都按横屏假设排布控件
    // 竖屏时 width < height，交换为横屏逻辑坐标
    const landscapeW = Math.max(width, height);
    const landscapeH = Math.min(width, height);
    const isPortrait = height > width;

    // 安全边距 — 基于短边计算，额外预留浏览器UI空间
    const safeMargin = Math.max(60, landscapeH * 0.12);
    const margin = safeMargin;

    // 左下虚拟摇杆 — 始终可见的半透明底盘
    // 横屏逻辑坐标：左下 = (margin, landscapeH - margin)
    // 竖屏时需要映射回实际屏幕坐标
    const moveBaseScreen = this.toScreen(margin + 10, landscapeH - margin - 10, isPortrait, width, height);
    this.moveDefaultX = moveBaseScreen.x;
    this.moveDefaultY = moveBaseScreen.y;
    this.moveBaseX = this.moveDefaultX;
    this.moveBaseY = this.moveDefaultY;

    this.moveBase = this.scene.add.graphics();
    this.moveBase.setDepth(50);
    this.moveBase.setScrollFactor(0);
    this.drawMoveBase(this.moveDefaultX, this.moveDefaultY);

    this.moveKnob = this.scene.add.graphics();
    this.moveKnob.setDepth(51);
    this.moveKnob.setScrollFactor(0);
    this.drawMoveKnob();
    this.moveKnob.setPosition(this.moveDefaultX, this.moveDefaultY);

    // 右下按钮区 — 横向排布：元素 | 武器 | 发射
    // 按钮半径根据短边自适应
    const fireRadius = Math.max(28, Math.min(40, landscapeH * 0.06));
    const smallRadius = Math.max(20, Math.min(28, landscapeH * 0.04));
    const btnSpacing = smallRadius * 2 + 14;

    // 横屏逻辑坐标下的位置
    const fireLogical = { x: landscapeW - margin, y: landscapeH - margin };
    const weaponLogical = { x: fireLogical.x - btnSpacing - smallRadius, y: fireLogical.y };
    const elementLogical = { x: weaponLogical.x - btnSpacing, y: weaponLogical.y };

    // 映射到实际屏幕坐标
    const fireScreen = this.toScreen(fireLogical.x, fireLogical.y, isPortrait, width, height);
    const weaponScreen = this.toScreen(weaponLogical.x, weaponLogical.y, isPortrait, width, height);
    const elementScreen = this.toScreen(elementLogical.x, elementLogical.y, isPortrait, width, height);

    const fireX = fireScreen.x;
    const fireY = fireScreen.y;
    const weaponX = weaponScreen.x;
    const weaponY = weaponScreen.y;
    const elementX = elementScreen.x;
    const elementY = elementScreen.y;

    this.fireButton = this.scene.add.graphics();
    this.fireButton.setDepth(50);
    this.fireButton.setScrollFactor(0);
    this.drawFireButton(fireX, fireY, false, fireRadius);

    this.weaponButton = this.scene.add.graphics();
    this.weaponButton.setDepth(50);
    this.weaponButton.setScrollFactor(0);
    this.drawSmallButton(this.weaponButton, weaponX, weaponY, 0x6a5acd, 'W', smallRadius, false);

    this.weaponLabel = this.scene.add
      .text(weaponX, weaponY, '武器', {
        fontSize: '11px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(51)
      .setScrollFactor(0);

    this.elementButton = this.scene.add.graphics();
    this.elementButton.setDepth(50);
    this.elementButton.setScrollFactor(0);
    this.drawSmallButton(this.elementButton, elementX, elementY, 0xff8844, 'E', smallRadius, false);

    this.elementLabel = this.scene.add
      .text(elementX, elementY, '元素', {
        fontSize: '11px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(51)
      .setScrollFactor(0);

    // 保存当前布局参数供触摸事件手动命中检测使用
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
    };
  }

  /** 绘制发射按钮 */
  private drawFireButton(x: number, y: number, pressed: boolean, radius: number = 32): void {
    this.fireButton.clear();
    this.fireButton.setScrollFactor(0);

    const r = pressed ? radius - 4 : radius;
    const alpha = pressed ? 0.7 : 0.4;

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

  /** 绘制小按钮 — 支持按下状态 */
  private drawSmallButton(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    color: number,
    _label: string,
    radius: number = 20,
    pressed: boolean = false,
  ): void {
    g.clear();
    g.setScrollFactor(0);

    const r = pressed ? radius - 3 : radius;
    const alpha = pressed ? 0.6 : 0.35;

    // 外圈
    g.fillStyle(color, 0.1);
    g.fillCircle(x, y, r + 4);
    // 主体
    g.fillStyle(color, alpha);
    g.fillCircle(x, y, r);
    // 内圈
    g.fillStyle(0xffffff, pressed ? 0.3 : 0.15);
    g.fillCircle(x, y, r - 6);
    // 描边
    g.lineStyle(2, color, pressed ? 1.0 : 0.7);
    g.strokeCircle(x, y, r);
    g.lineStyle(1, 0xffffff, 0.2);
    g.strokeCircle(x, y, r - 6);
  }

  /**
   * 设置触摸事件 — 使用 layoutParams 手动命中检测
   */
  private setupTouch(): void {
    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // 获取最新屏幕尺寸
      const w = this.scene.scale.width;
      const h = this.scene.scale.height;
      const isPortrait = h > w;
      const landscapeW = Math.max(w, h);
      const landscapeH = Math.min(w, h);

      // 检测 pointer.id 可靠性
      const knownIds = [this.moveTouchId, this.fireTouchId, this.weaponTouchId, this.elementTouchId].filter(
        (id) => id !== null,
      );
      if (knownIds.length >= 2 && knownIds.every((id) => id === knownIds[0])) {
        this.pointerIdUnreliable = true;
      }

      // 将触摸点转换为横向逻辑坐标进行区域检测
      let lx: number;
      let ly: number;
      if (isPortrait) {
        // 逆映射：屏幕坐标 → 横向逻辑坐标
        lx = h - pointer.y;
        ly = pointer.x;
      } else {
        lx = pointer.x;
        ly = pointer.y;
      }

      // 判断触摸区域（基于横向逻辑坐标）
      const isLeftSide = lx < landscapeW / 2;
      const isBottomArea = ly > landscapeH * 0.4;

      // 左下区域 → 移动摇杆
      if (isLeftSide && isBottomArea && this.moveTouchId === null) {
        this.moveTouchId = pointer.id;
        this.moveActive = true;
        // 在触摸点创建摇杆
        this.moveBaseX = pointer.x;
        this.moveBaseY = pointer.y;
        this.drawMoveBase(pointer.x, pointer.y);
        this.drawMoveKnob();
        this.moveKnob.setPosition(pointer.x, pointer.y);
        return;
      }

      // 右下区域 → 使用 layoutParams 手动命中检测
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
          // 按下反馈
          this.drawSmallButton(this.weaponButton, lp.weaponX, lp.weaponY, 0x6a5acd, 'W', lp.weaponRadius, true);
          if (this.onWeaponSwitch) this.onWeaponSwitch();
          return;
        }

        // 检查是否命中元素按钮
        const elementDist = Math.hypot(pointer.x - lp.elementX, pointer.y - lp.elementY);
        if (elementDist <= lp.elementRadius && this.elementTouchId === null) {
          this.elementTouchId = pointer.id;
          // 按下反馈
          this.drawSmallButton(this.elementButton, lp.elementX, lp.elementY, 0xff8844, 'E', lp.elementRadius, true);
          if (this.onElementSwitch) this.onElementSwitch();
          return;
        }
      }
    });

    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      // 更新移动摇杆
      if (this.moveActive) {
        const w = this.scene.scale.width;
        const h = this.scene.scale.height;
        const isPortrait = h > w;

        // 将屏幕坐标转换为横向逻辑坐标判断左右
        let lx: number;
        if (isPortrait) {
          lx = h - pointer.y;
        } else {
          lx = pointer.x;
        }

        const shouldUpdate = this.pointerIdUnreliable
          ? lx < Math.max(w, h) / 2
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
      const w = this.scene.scale.width;
      const h = this.scene.scale.height;
      const isPortrait = h > w;

      // 将屏幕坐标转换为横向逻辑坐标判断左右
      let lx: number;
      if (isPortrait) {
        lx = h - pointer.y;
      } else {
        lx = pointer.x;
      }
      const isLeftLogical = lx < Math.max(w, h) / 2;

      // 释放移动摇杆
      if (this.moveActive) {
        const shouldRelease = this.pointerIdUnreliable
          ? isLeftLogical
          : pointer.id === this.moveTouchId;

        if (shouldRelease) {
          this.moveTouchId = null;
          this.moveActive = false;
          this.moveVector = { x: 0, y: 0 };
          // 恢复到默认位置（始终可见的底盘）
          this.moveBaseX = this.moveDefaultX;
          this.moveBaseY = this.moveDefaultY;
          this.drawMoveBase(this.moveDefaultX, this.moveDefaultY);
          this.moveKnob.setPosition(this.moveDefaultX, this.moveDefaultY);
        }
      }

      // 释放发射按钮
      if (this.fireActive) {
        const shouldRelease = this.pointerIdUnreliable
          ? !isLeftLogical
          : pointer.id === this.fireTouchId;

        if (shouldRelease && this.layoutParams) {
          this.fireTouchId = null;
          this.fireActive = false;
          this.drawFireButton(this.layoutParams.fireX, this.layoutParams.fireY, false, this.layoutParams.fireRadius);
        }
      }

      // 释放武器按钮 — 恢复视觉
      if (this.weaponTouchId !== null) {
        if (this.pointerIdUnreliable ? !isLeftLogical : pointer.id === this.weaponTouchId) {
          this.weaponTouchId = null;
          if (this.layoutParams) {
            this.drawSmallButton(this.weaponButton, this.layoutParams.weaponX, this.layoutParams.weaponY, 0x6a5acd, 'W', this.layoutParams.weaponRadius, false);
          }
        }
      }

      // 释放元素按钮 — 恢复视觉
      if (this.elementTouchId !== null) {
        if (this.pointerIdUnreliable ? !isLeftLogical : pointer.id === this.elementTouchId) {
          this.elementTouchId = null;
          if (this.layoutParams) {
            this.drawSmallButton(this.elementButton, this.layoutParams.elementX, this.layoutParams.elementY, 0xff8844, 'E', this.layoutParams.elementRadius, false);
          }
        }
      }
    });
  }

  /** 绘制摇杆底盘 — 始终可见的半透明提示 */
  private drawMoveBase(x: number, y: number): void {
    this.moveBase.clear();
    this.moveBase.setPosition(0, 0);
    // 外圈
    this.moveBase.lineStyle(3, 0x8a7cf0, 0.35);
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

  /**
   * 将横向逻辑坐标映射到实际屏幕坐标
   * @param lx 横向逻辑 x（左→右）
   * @param ly 横向逻辑 y（上→下）
   * @param isPortrait 是否竖屏
   * @param width 实际屏幕宽度
   * @param height 实际屏幕高度
   */
  private toScreen(
    lx: number,
    ly: number,
    isPortrait: boolean,
    width: number,
    height: number,
  ): { x: number; y: number } {
    if (isPortrait) {
      // 竖屏时玩家顺时针旋转手机进入横屏视角
      // 横向 +x → 屏幕 -y，横向 +y → 屏幕 +x
      return { x: ly, y: height - lx };
    }
    return { x: lx, y: ly };
  }

  /** 屏幕变化时重新布局 — 销毁旧控件并按新尺寸重建 */
  resize(): void {
    // 销毁旧控件
    this.moveBase.destroy();
    this.moveKnob.destroy();
    this.fireButton.destroy();
    this.weaponButton.destroy();
    this.elementButton.destroy();
    this.weaponLabel.destroy();
    this.elementLabel.destroy();

    this.moveTouchId = null;
    this.fireTouchId = null;
    this.weaponTouchId = null;
    this.elementTouchId = null;
    this.moveActive = false;
    this.fireActive = false;
    this.moveVector = { x: 0, y: 0 };

    // 按新尺寸重建所有控件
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
  }
}
