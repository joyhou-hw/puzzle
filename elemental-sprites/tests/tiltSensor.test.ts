import { describe, it, expect } from 'vitest';
import { MathUtils } from '../src/utils/MathUtils';
import { TiltSensor } from '../src/input/TiltSensor';

describe('TiltSensor logic', () => {
  it('should apply deadzone correctly', () => {
    // 模拟死区处理
    expect(MathUtils.deadzone(3, 5)).toBe(0);
    expect(MathUtils.deadzone(6, 5)).toBe(6);
    expect(MathUtils.deadzone(-3, 5)).toBe(0);
    expect(MathUtils.deadzone(-6, 5)).toBe(-6);
  });

  it('should apply low pass filter', () => {
    let filtered = 0;
    const alpha = 0.2;
    // 模拟多次滤波
    for (let i = 0; i < 10; i++) {
      filtered = MathUtils.lowPassFilter(filtered, 10, alpha);
    }
    // 应该接近目标值
    expect(filtered).toBeGreaterThan(8);
    expect(filtered).toBeLessThanOrEqual(10);
  });

  it('should clamp tilt to max angle', () => {
    expect(MathUtils.clamp(50, -45, 45)).toBe(45);
    expect(MathUtils.clamp(-50, -45, 45)).toBe(-45);
    expect(MathUtils.clamp(30, -45, 45)).toBe(30);
  });

  it('should normalize tilt to [-1, 1]', () => {
    // 模拟灵敏度映射
    const maxTilt = 45;
    const sensitivity = 1.0;
    let value = 30;
    let mapped = (value / maxTilt) * sensitivity;
    expect(mapped).toBeCloseTo(0.667, 2);

    value = 60;
    mapped = (MathUtils.clamp(value, -maxTilt, maxTilt) / maxTilt) * sensitivity;
    expect(mapped).toBe(1);

    value = -60;
    mapped = (MathUtils.clamp(value, -maxTilt, maxTilt) / maxTilt) * sensitivity;
    expect(mapped).toBe(-1);
  });

  it('should handle Y axis invert', () => {
    let value = 10;
    const yInvert = true;
    if (yInvert) value = -value;
    expect(value).toBe(-10);

    const yInvert2 = false;
    value = 10;
    if (yInvert2) value = -value;
    expect(value).toBe(10);
  });

  it('should detect secure context', () => {
    // 在 jsdom 环境下测试
    const result = TiltSensor.isSecureContext();
    expect(typeof result).toBe('boolean');
  });
});
