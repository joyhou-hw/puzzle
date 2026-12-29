import type { WaveConfig } from '../types';

// 波次配置 — 数据驱动 (小朋友友好难度: 敌人更少, 间隔更长)
export function generateWaveConfig(wave: number): WaveConfig {
  const isEliteWave = wave % 5 === 0;
  const baseDuration = 30000; // 30s per wave
  const baseSpawnInterval = Math.max(600, 2000 - wave * 40);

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
    countMultiplier: 1 + wave * 0.15,
    eliteChance: isEliteWave ? 0.2 : 0.03,
  };
}

// 生成波次需要刷的敌人数量 (小朋友难度: 数量减半)
export function getWaveEnemyCount(wave: number): number {
  return Math.floor(5 + wave * 2.5);
}

// 生成间隔（波次内）— 更慢的生成速度
export function getSpawnInterval(wave: number): number {
  return Math.max(500, 1800 - wave * 35);
}
