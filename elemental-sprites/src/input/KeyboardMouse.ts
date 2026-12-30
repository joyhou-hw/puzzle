import * as Phaser from 'phaser';
import type { MoveVector } from '../types';
import { MathUtils } from '../utils/MathUtils';

/**
 * 键盘鼠标输入模块（桌面端）
 *
 * 操作说明:
 *  - 方向键 / WASD: 移动
 *  - 鼠标: 瞄准
 *  - 鼠标左键: 射击
 *  - 空格键: 循环切换武器（子弹类型）
 *  - TAB键: 循环切换元素
 *  - 鼠标滚轮: 上下切换元素
 *  - ESC / P: 暂停
 */
export class KeyboardMouse {
  private scene: Phaser.Scene;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: Record<string, Phaser.Input.Keyboard.Key>;
  private moveVector: MoveVector = { x: 0, y: 0 };
  private mouseWorldX = 0;
  private mouseWorldY = 0;
  private isFiring = false;

  // 空格键: 武器循环切换
  private spaceKey!: Phaser.Input.Keyboard.Key;
  // TAB键: 元素循环切换
  private tabKey!: Phaser.Input.Keyboard.Key;

  // 回调
  private onWeaponSwitch: (() => void) | null = null;
  private onElementSwitch: (() => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.setupKeys();
    this.setupMouse();
  }

  private setupKeys(): void {
    if (!this.scene.input.keyboard) return;

    const kb = this.scene.input.keyboard;

    // 方向键
    this.cursors = kb.createCursorKeys();

    // WASD
    this.wasdKeys = {
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    // 空格键: 循环切换武器（子弹类型）
    this.spaceKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.spaceKey.on('down', () => {
      if (this.onWeaponSwitch) this.onWeaponSwitch();
    });

    // TAB键: 循环切换元素
    this.tabKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    // 阻止 TAB 默认行为（浏览器切换焦点）
    kb.addCapture([Phaser.Input.Keyboard.KeyCodes.TAB]);
    this.tabKey.on('down', () => {
      if (this.onElementSwitch) this.onElementSwitch();
    });
  }

  private setupMouse(): void {
    this.scene.input.on(
      'pointermove',
      (pointer: Phaser.Input.Pointer) => {
        this.mouseWorldX = pointer.worldX;
        this.mouseWorldY = pointer.worldY;
      },
    );

    this.scene.input.on('pointerdown', () => {
      this.isFiring = true;
    });

    this.scene.input.on('pointerup', () => {
      this.isFiring = false;
    });
  }

  /** 更新输入 */
  update(): void {
    // 计算移动向量
    let mx = 0;
    let my = 0;

    if (this.cursors.left.isDown) mx -= 1;
    if (this.cursors.right.isDown) mx += 1;
    if (this.cursors.up.isDown) my -= 1;
    if (this.cursors.down.isDown) my += 1;

    if (this.wasdKeys.A.isDown) mx -= 1;
    if (this.wasdKeys.D.isDown) mx += 1;
    if (this.wasdKeys.W.isDown) my -= 1;
    if (this.wasdKeys.S.isDown) my += 1;

    // 归一化
    const normalized = MathUtils.normalize(mx, my);
    this.moveVector = normalized;
  }

  /** 获取移动向量（归一化） */
  getMoveVector(): MoveVector {
    return this.moveVector;
  }

  /** 获取瞄准方向（弧度） */
  getAimAngle(originX: number, originY: number): number {
    return Math.atan2(this.mouseWorldY - originY, this.mouseWorldX - originX);
  }

  /** 是否正在射击 */
  isShooting(): boolean {
    return this.isFiring;
  }

  /** 设置武器切换回调（空格键） */
  setupWeaponSwitch(callback: () => void): void {
    this.onWeaponSwitch = callback;
  }

  /** 设置元素切换回调（TAB键） */
  setupElementSwitch(callback: () => void): void {
    this.onElementSwitch = callback;
  }

  /** 鼠标滚轮切换元素 */
  setupScrollWheel(callback: (delta: number) => void): void {
    this.scene.input.on('wheel', (_pointer: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      callback(dy > 0 ? 1 : -1);
    });
  }

  /** 暂停键 */
  setupPauseKey(callback: () => void): void {
    if (!this.scene.input.keyboard) return;
    const escKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    escKey.on('down', callback);
    const pKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    pKey.on('down', callback);
  }
}
