import type { WaveConfig } from '../types';

// 波次配置 — 数据驱动
export function generateWaveConfig(wave: number): WaveConfig {
  const isEliteWave = wave % 5 === 0;
  const baseDuration = 30000; // 30s per wave
  const baseSpawnInterval = Math.max(400, 1500 - wave * 30);

  let enemyPool: string[];
  if (wave < 3) {
    enemyPool = ['shadow_walker'];
  } else if (wave < 6) {
    enemyPool = ['shadow_walker', 'swift_wraith'];
  } else if (wave < 10) {
    enemyPool = ['shadow_walker', 'swift_wraith', 'corrupt_slime'];
  } else {
    enemyPool = ['shadow_walker', 'swift_wraith', 'corrupt_slime', 'corrupt_wizard'];
  }

  return {
    wave,
    duration: baseDuration,
    spawnInterval: baseSpawnInterval,
    enemyPool,
    countMultiplier: 1 + wave * 0.3,
    eliteChance: isEliteWave ? 0.3 : 0.05,
  };
}

// 生成波次需要刷的敌人数量
export function getWaveEnemyCount(wave: number): number {
  return Math.floor(10 + wave * 5);
}

// 生成间隔（波次内）
export function getSpawnInterval(wave: number): number {
  return Math.max(300, 1200 - wave * 25);
}
