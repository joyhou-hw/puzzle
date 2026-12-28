/**
 * 数学工具函数
 */
export class MathUtils {
  /** 限制值在 [min, max] 范围内 */
  static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /** 线性插值 */
  static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  /** 角度转弧度 */
  static deg2rad(deg: number): number {
    return (deg * Math.PI) / 180;
  }

  /** 弧度转角度 */
  static rad2deg(rad: number): number {
    return (rad * 180) / Math.PI;
  }

  /** 两点间距离 */
  static distance(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /** 两点间距离平方（避免 sqrt，用于比较） */
  static distanceSq(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  }

  /** 角度差，归一化到 [-PI, PI] */
  static angleDiff(a: number, b: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  /** 死区处理 */
  static deadzone(value: number, threshold: number): number {
    if (Math.abs(value) < threshold) return 0;
    return value;
  }

  /** 低通滤波（指数移动平均） */
  static lowPassFilter(
    current: number,
    target: number,
    alpha: number,
  ): number {
    return current + (target - current) * alpha;
  }

  /** 归一化向量 */
  static normalize(x: number, y: number): { x: number; y: number } {
    const len = Math.sqrt(x * x + y * y);
    if (len === 0) return { x: 0, y: 0 };
    return { x: x / len, y: y / len };
  }

  /** 随机数 [min, max) */
  static randomRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  /** 随机整数 [min, max] */
  static randomInt(min: number, max: number): number {
    return Math.floor(min + Math.random() * (max - min + 1));
  }

  /** 从数组中随机选取 */
  static randomChoice<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /** 洗牌算法 */
  static shuffle<T>(arr: T[]): T[] {
    const result = [...arr];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}
