import type { MoveVector } from '../types';
import { MathUtils } from '../utils/MathUtils';

/**
 * 重力传感器模块（移动端）
 * 使用 DeviceOrientationEvent 的 beta/gamma 计算倾斜
 *
 * 注意：鸿蒙系统浏览器的传感器支持情况：
 * - 系统浏览器不提供网页传感器授权链路，deviceorientation 事件不触发
 * - 应用内 ArkWeb 需要宿主声明权限并配置 onPermissionRequest
 * - 因此需要传感器可用性检测 + 超时回退到触控摇杆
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

  // 传感器数据接收检测
  private hasReceivedData = false;
  private dataCheckTimer: number | null = null;
  private readonly dataCheckTimeout = 2000; // 2秒内没收到数据则判定不可用

  // 回调
  private onUnavailableCallback: (() => void) | null = null;

  constructor() {
    this.checkAvailability();
  }

  /** 检查传感器可用性 */
  private checkAvailability(): void {
    if (typeof window === 'undefined') return;

    // 鸿蒙系统浏览器不支持 deviceorientation 事件
    const isHarmonyOS = /OpenHarmony|HarmonyOS|Harmony/i.test(navigator.userAgent);
    if (isHarmonyOS) {
      this.available = false;
      return;
    }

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

    // Android / 鸿蒙 不需要权限
    this.permissionGranted = true;
    this.startListening();

    // 鸿蒙等系统浏览器可能不触发 deviceorientation 事件
    // 设置超时检测：如果 2 秒内没收到传感器数据，回调通知不可用
    this.hasReceivedData = false;
    this.dataCheckTimer = window.setTimeout(() => {
      if (!this.hasReceivedData) {
        console.warn('[TiltSensor] 传感器未响应，可能不支持（鸿蒙系统浏览器）');
        this.stopListening();
        this.permissionGranted = false;
        this.onUnavailableCallback?.();
      }
    }, this.dataCheckTimeout);

    return true;
  }

  /** 开始监听 */
  private startListening(): void {
    window.addEventListener('deviceorientation', this.handleOrientation, true);
    window.addEventListener('deviceorientationabsolute', this.handleOrientation, true);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.enabled = true;
  }

  /** 停止监听 */
  stopListening(): void {
    window.removeEventListener('deviceorientation', this.handleOrientation, true);
    window.removeEventListener('deviceorientationabsolute', this.handleOrientation, true);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.enabled = false;

    // 清理超时定时器
    if (this.dataCheckTimer !== null) {
      clearTimeout(this.dataCheckTimer);
      this.dataCheckTimer = null;
    }
  }

  private handleOrientation = (event: DeviceOrientationEvent): void => {
    if (event.beta === null || event.gamma === null) return;

    // 标记已收到数据（用于超时检测）
    if (!this.hasReceivedData) {
      this.hasReceivedData = true;
      if (this.dataCheckTimer !== null) {
        clearTimeout(this.dataCheckTimer);
        this.dataCheckTimer = null;
      }
    }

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

  /** 是否真正在接收传感器数据 */
  get isReceivingData(): boolean {
    return this.hasReceivedData;
  }
}
