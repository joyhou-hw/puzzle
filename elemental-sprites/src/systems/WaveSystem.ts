import * as Phaser from 'phaser';
import type { WaveConfig } from '../types';
import { generateWaveConfig, getWaveEnemyCount, getSpawnInterval } from '../config/waves';
import { MathUtils } from '../utils/MathUtils';
import type { EnemySystem } from './EnemySystem';

/**
 * 波次系统 — 管理波次生成与难度递增
 */
export class WaveSystem {
  private scene: Phaser.Scene;
  private enemySystem: EnemySystem;
  private currentWave = 0;
  private waveTimer = 0;
  private spawnTimer = 0;
  private enemiesSpawnedThisWave = 0;
  private enemiesToSpawnThisWave = 0;
  private currentConfig: WaveConfig | null = null;
  private waveActive = false;
  private onWaveStart: ((wave: number) => void) | null = null;
  private onWaveEnd: ((wave: number) => void) | null = null;
  private totalKills = 0;

  constructor(scene: Phaser.Scene, enemySystem: EnemySystem) {
    this.scene = scene;
    this.enemySystem = enemySystem;
  }

  /** 设置回调 */
  setCallbacks(params: {
    onWaveStart?: (wave: number) => void;
    onWaveEnd?: (wave: number) => void;
  }): void {
    this.onWaveStart = params.onWaveStart || null;
    this.onWaveEnd = params.onWaveEnd || null;
  }

  /** 开始第一波 */
  startFirstWave(): void {
    this.startNextWave();
  }

  /** 开始下一波 */
  private startNextWave(): void {
    this.currentWave++;
    this.currentConfig = generateWaveConfig(this.currentWave);
    this.enemiesSpawnedThisWave = 0;
    this.enemiesToSpawnThisWave = getWaveEnemyCount(this.currentWave);
    this.waveTimer = 0;
    this.spawnTimer = 0;
    this.waveActive = true;
    this.onWaveStart?.(this.currentWave);
  }

  /** 更新波次 */
  update(delta: number): void {
    if (!this.waveActive || !this.currentConfig) return;

    this.waveTimer += delta;
    this.spawnTimer += delta;

    const spawnInterval = getSpawnInterval(this.currentWave);

    // 生成敌人
    if (
      this.enemiesSpawnedThisWave < this.enemiesToSpawnThisWave &&
      this.spawnTimer >= spawnInterval
    ) {
      this.spawnTimer = 0;
      const enemyId = MathUtils.randomChoice(this.currentConfig.enemyPool);
      this.enemySystem.spawnAroundPlayer(enemyId);
      this.enemiesSpawnedThisWave++;
    }

    // 波次结束条件：所有敌人已生成且全部被击杀，或波次时间到
    const allSpawned = this.enemiesSpawnedThisWave >= this.enemiesToSpawnThisWave;
    const noEnemiesLeft = this.enemySystem.getEnemyCount() === 0;
    const timeUp = this.waveTimer >= this.currentConfig.duration;

    if ((allSpawned && noEnemiesLeft) || timeUp) {
      this.waveActive = false;
      this.onWaveEnd?.(this.currentWave);

      // 短暂延迟后开始下一波
      this.scene.time.delayedCall(2000, () => {
        this.startNextWave();
      });
    }
  }

  /** 记录击杀 */
  recordKill(): void {
    this.totalKills++;
  }

  get wave(): number {
    return this.currentWave;
  }

  get kills(): number {
    return this.totalKills;
  }

  get isActive(): boolean {
    return this.waveActive;
  }

  /** 获取波次剩余时间 */
  getRemainingTime(): number {
    if (!this.currentConfig) return 0;
    return Math.max(0, this.currentConfig.duration - this.waveTimer);
  }

  /** 获取波次进度 */
  getProgress(): number {
    if (this.enemiesToSpawnThisWave === 0) return 0;
    return this.enemiesSpawnedThisWave / this.enemiesToSpawnThisWave;
  }
}
