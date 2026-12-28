import type { MoveVector } from '../types';
import { MathUtils } from '../utils/MathUtils';

/**
 * 重力传感器模块（移动端）
 * 使用 DeviceOrientationEvent 的 beta/gamma 计算倾斜
 */
export class TiltSensor {
  private enabled = false;
  private permissionGranted = false;
  private available = false;

  // 零点校准
  private zeroBeta = 0;
  private zeroGamma = 0;

  // 原始值
  private rawBeta = 0;
  private rawGamma = 0;

  // 滤波后值
  private filteredBeta = 0;
  private filteredGamma = 0;

  // 设置
  private sensitivity = 1.0;
  private deadzone = 5; // 度
  private yInvert = false;
  private maxTilt = 45; // 度
  private filterAlpha = 0.2; // 低通滤波系数

  // 回调
  private onUnavailableCallback: (() => void) | null = null;

  constructor() {
    this.checkAvailability();
  }

  /** 检查传感器可用性 */
  private checkAvailability(): void {
    if (typeof window === 'undefined') return;
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    this.available =
      typeof window.DeviceOrientationEvent !== 'undefined' &&
      // iOS 13+ 需要权限
      (typeof DOE.requestPermission === 'function' || !this.isIOS());
  }

  private isIOS(): boolean {
    return /iPad|iPhone|iPod/.test(navigator.userAgent);
  }

  /** 检查安全上下文 */
  static isSecureContext(): boolean {
    if (typeof window === 'undefined') return true;
    return window.isSecureContext || location.protocol === 'https:' || location.hostname === 'localhost';
  }

  /** 请求权限 */
  async requestPermission(): Promise<boolean> {
    if (!this.available) {
      this.onUnavailableCallback?.();
      return false;
    }

    if (!TiltSensor.isSecureContext()) {
      return false;
    }

    // iOS 13+ 需要调用 requestPermission()
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (typeof DOE.requestPermission === 'function') {
      try {
        const response = await DOE.requestPermission();
        if (response === 'granted') {
          this.permissionGranted = true;
          this.startListening();
          return true;
        } else {
          this.onUnavailableCallback?.();
          return false;
        }
      } catch {
        this.onUnavailableCallback?.();
        return false;
      }
    }

    // Android 不需要权限
    this.permissionGranted = true;
    this.startListening();
    return true;
  }

  /** 开始监听 */
  private startListening(): void {
    window.addEventListener('deviceorientation', this.handleOrientation, true);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.enabled = true;
  }

  /** 停止监听 */
  stopListening(): void {
    window.removeEventListener('deviceorientation', this.handleOrientation, true);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.enabled = false;
  }

  private handleOrientation = (event: DeviceOrientationEvent): void => {
    if (event.beta === null || event.gamma === null) return;
    this.rawBeta = event.beta;
    this.rawGamma = event.gamma;
  };

  private handleOrientationChange = (): void => {
    // 屏幕旋转时需要重新校准
    this.calibrate();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.stopListening();
    } else if (this.permissionGranted) {
      this.startListening();
      this.calibrate();
    }
  };

  /** 校准零点 */
  calibrate(): void {
    this.zeroBeta = this.rawBeta;
    this.zeroGamma = this.rawGamma;
    this.filteredBeta = 0;
    this.filteredGamma = 0;
  }

  /** 设置参数 */
  setParams(params: {
    sensitivity?: number;
    deadzone?: number;
    yInvert?: boolean;
    maxTilt?: number;
    filterAlpha?: number;
  }): void {
    if (params.sensitivity !== undefined) this.sensitivity = params.sensitivity;
    if (params.deadzone !== undefined) this.deadzone = params.deadzone;
    if (params.yInvert !== undefined) this.yInvert = params.yInvert;
    if (params.maxTilt !== undefined) this.maxTilt = params.maxTilt;
    if (params.filterAlpha !== undefined) this.filterAlpha = params.filterAlpha;
  }

  /** 计算移动向量（核心逻辑） */
  getMoveVector(): MoveVector {
    if (!this.enabled) return { x: 0, y: 0 };

    // 减去零点
    let beta = this.rawBeta - this.zeroBeta;
    let gamma = this.rawGamma - this.zeroGamma;

    // 死区
    beta = MathUtils.deadzone(beta, this.deadzone);
    gamma = MathUtils.deadzone(gamma, this.deadzone);

    // 低通滤波
    this.filteredBeta = MathUtils.lowPassFilter(this.filteredBeta, beta, this.filterAlpha);
    this.filteredGamma = MathUtils.lowPassFilter(this.filteredGamma, gamma, this.filterAlpha);

    // 限幅
    let fb = MathUtils.clamp(this.filteredBeta, -this.maxTilt, this.maxTilt);
    let fg = MathUtils.clamp(this.filteredGamma, -this.maxTilt, this.maxTilt);

    // 灵敏度映射
    fb = (fb / this.maxTilt) * this.sensitivity;
    fg = (fg / this.maxTilt) * this.sensitivity;

    // Y轴反转
    if (this.yInvert) fb = -fb;

    // 限幅到 [-1, 1]
    fb = MathUtils.clamp(fb, -1, 1);
    fg = MathUtils.clamp(fg, -1, 1);

    // 水平端着手机：gamma → X轴，beta → Y轴
    return { x: fg, y: fb };
  }

  /** 获取瞄准方向（始终返回 null，使用自动瞄准） */
  getAimAngle(): number | null {
    return null; // 重力模式使用自动瞄准
  }

  /** 是否在射击（自动施法） */
  isShooting(): boolean {
    return this.enabled; // 自动施法
  }

  /** 设置不可用回调 */
  onUnavailable(callback: () => void): void {
    this.onUnavailableCallback = callback;
  }

  get isAvailable(): boolean {
    return this.available;
  }

  get isEnabled(): boolean {
    return this.enabled;
  }
}
