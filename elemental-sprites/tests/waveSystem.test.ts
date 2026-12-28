import { describe, it, expect } from 'vitest';
import { generateWaveConfig, getWaveEnemyCount, getSpawnInterval } from '../src/config/waves';

describe('WaveSystem', () => {
  it('should generate wave config with increasing difficulty', () => {
    const wave1 = generateWaveConfig(1);
    const wave5 = generateWaveConfig(5);
    const wave10 = generateWaveConfig(10);

    // 后续波次数量倍率更高
    expect(wave5.countMultiplier).toBeGreaterThan(wave1.countMultiplier);
    expect(wave10.countMultiplier).toBeGreaterThan(wave5.countMultiplier);
  });

  it('should decrease spawn interval as wave increases', () => {
    const interval1 = getSpawnInterval(1);
    const interval10 = getSpawnInterval(10);

    expect(interval10).toBeLessThan(interval1);
  });

  it('should have minimum spawn interval', () => {
    const interval = getSpawnInterval(100);
    expect(interval).toBeGreaterThanOrEqual(300);
  });

  it('should increase enemy count with wave', () => {
    const count1 = getWaveEnemyCount(1);
    const count10 = getWaveEnemyCount(10);

    expect(count10).toBeGreaterThan(count1);
  });

  it('should include elite waves every 5 waves', () => {
    const wave5 = generateWaveConfig(5);
    const wave10 = generateWaveConfig(10);
    const wave7 = generateWaveConfig(7);

    expect(wave5.eliteChance).toBeGreaterThan(0.1);
    expect(wave10.eliteChance).toBeGreaterThan(0.1);
    expect(wave7.eliteChance).toBeLessThan(wave5.eliteChance);
  });

  it('should unlock enemy types progressively', () => {
    const wave1 = generateWaveConfig(1);
    const wave5 = generateWaveConfig(5);
    const wave10 = generateWaveConfig(10);

    expect(wave1.enemyPool.length).toBeLessThanOrEqual(wave5.enemyPool.length);
    expect(wave5.enemyPool.length).toBeLessThanOrEqual(wave10.enemyPool.length);
  });
});
