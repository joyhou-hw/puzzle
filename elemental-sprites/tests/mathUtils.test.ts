import { describe, it, expect } from 'vitest';
import { MathUtils } from '../src/utils/MathUtils';

describe('MathUtils', () => {
  it('should clamp values', () => {
    expect(MathUtils.clamp(5, 0, 10)).toBe(5);
    expect(MathUtils.clamp(-1, 0, 10)).toBe(0);
    expect(MathUtils.clamp(11, 0, 10)).toBe(10);
  });

  it('should lerp', () => {
    expect(MathUtils.lerp(0, 10, 0.5)).toBe(5);
    expect(MathUtils.lerp(0, 10, 0)).toBe(0);
    expect(MathUtils.lerp(0, 10, 1)).toBe(10);
  });

  it('should apply deadzone', () => {
    expect(MathUtils.deadzone(3, 5)).toBe(0);
    expect(MathUtils.deadzone(6, 5)).toBe(6);
    expect(MathUtils.deadzone(-3, 5)).toBe(0);
    expect(MathUtils.deadzone(-6, 5)).toBe(-6);
  });

  it('should apply low pass filter', () => {
    expect(MathUtils.lowPassFilter(0, 10, 0.5)).toBe(5);
    expect(MathUtils.lowPassFilter(5, 10, 0.5)).toBe(7.5);
    expect(MathUtils.lowPassFilter(0, 10, 0)).toBe(0);
    expect(MathUtils.lowPassFilter(0, 10, 1)).toBe(10);
  });

  it('should normalize vectors', () => {
    const n = MathUtils.normalize(3, 4);
    expect(n.x).toBeCloseTo(0.6);
    expect(n.y).toBeCloseTo(0.8);
  });

  it('should handle zero normalization', () => {
    const n = MathUtils.normalize(0, 0);
    expect(n.x).toBe(0);
    expect(n.y).toBe(0);
  });

  it('should calculate distance', () => {
    expect(MathUtils.distance(0, 0, 3, 4)).toBe(5);
    expect(MathUtils.distanceSq(0, 0, 3, 4)).toBe(25);
  });
});
