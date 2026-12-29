import * as Phaser from 'phaser';
import type { EnemyConfig } from '../types';
import { ENEMIES } from '../config/enemies';
import { Enemy } from '../objects/Enemy';
import type { Player } from '../objects/Player';
import { SpatialHash } from '../utils/SpatialHash';
import { MathUtils } from '../utils/MathUtils';

/**
 * 敌人系统 — 管理敌人生成、AI 更新、死亡处理
 */
export class EnemySystem {
  private scene: Phaser.Scene;
  private player: Player;
  private enemies: Enemy[] = [];
  private enemyPool: Enemy[] = [];
  private maxEnemies = 150;
  private spatialHash: SpatialHash<Enemy>;
  private onEnemyDeath: ((x: number, y: number, config: EnemyConfig) => void) | null = null;
  private onPlayerHit: (() => void) | null = null;

  // 难度倍率
  private hpMultiplier = 1;
  private damageMultiplier = 1;
  private speedMultiplier = 1;
  // 复活倒计时期间敌人是否退避（不攻击玩家）
  private retreating = false;

  constructor(
    scene: Phaser.Scene,
    player: Player,
    spatialHash: SpatialHash<Enemy>,
  ) {
    this.scene = scene;
    this.player = player;
    this.spatialHash = spatialHash;
  }

  /**
   * 设置难度倍率 — 在创建敌人时应用
   * @param hp      敌人HP倍率
   * @param damage  敌人伤害倍率
   * @param speed   敌人速度倍率
   */
  setDifficultyMultiplier(hp: number, damage: number, speed: number): void {
    this.hpMultiplier = hp;
    this.damageMultiplier = damage;
    this.speedMultiplier = speed;
  }

  /** 设置敌人是否退避（复活倒计时期间敌人向地图边缘移动，不攻击玩家） */
  setRetreating(retreating: boolean): void {
    this.retreating = retreating;
  }

  /** 设置死亡回调 */
  setDeathCallback(callback: (x: number, y: number, config: EnemyConfig) => void): void {
    this.onEnemyDeath = callback;
  }

  /** 设置玩家受击回调 */
  setPlayerHitCallback(callback: () => void): void {
    this.onPlayerHit = callback;
  }

  /** 生成敌人 */
  spawn(enemyId: string, x: number, y: number): Enemy | null {
    const config = ENEMIES[enemyId];
    if (!config) return null;

    if (this.enemies.length >= this.maxEnemies) return null;

    // 应用难度倍率，创建调整后的配置副本
    const scaledConfig: EnemyConfig = {
      ...config,
      hp: Math.round(config.hp * this.hpMultiplier),
      damage: Math.round(config.damage * this.damageMultiplier),
      speed: config.speed * this.speedMultiplier,
    };

    // 从对象池获取或创建
    let enemy: Enemy;
    if (this.enemyPool.length > 0) {
      enemy = this.enemyPool.pop()!;
      enemy.reset(x, y, scaledConfig);
    } else {
      enemy = new Enemy(this.scene, x, y, scaledConfig);
    }

    this.enemies.push(enemy);
    return enemy;
  }

  /** 在玩家周围生成敌人 */
  spawnAroundPlayer(enemyId: string, minDist = 300, maxDist = 500): Enemy | null {
    const angle = Math.random() * Math.PI * 2;
    const dist = MathUtils.randomRange(minDist, maxDist);
    const x = this.player.x + Math.cos(angle) * dist;
    const y = this.player.y + Math.sin(angle) * dist;
    return this.spawn(enemyId, x, y);
  }

  /** 更新所有敌人 */
  update(delta: number): void {
    // 重建空间哈希
    this.spatialHash.clear();

    // 退避模式下让敌人向地图边缘移动（不攻击玩家）
    if (this.retreating) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const enemy = this.enemies[i];

        if (!enemy.isAlive()) {
          this.onEnemyDeath?.(enemy.x, enemy.y, enemy.config);
          enemy.deactivate();
          this.enemies.splice(i, 1);
          this.enemyPool.push(enemy);
          continue;
        }

        // 朝远离玩家的方向移动
        const dx = enemy.x - this.player.x;
        const dy = enemy.y - this.player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const body = enemy.sprite.body as Phaser.Physics.Arcade.Body;
        if (dist > 0) {
          body.setVelocity(
            (dx / dist) * enemy.config.speed,
            (dy / dist) * enemy.config.speed,
          );
        }

        this.spatialHash.insert(enemy);
      }
      return;
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];

      if (!enemy.isAlive()) {
        // 死亡处理
        this.onEnemyDeath?.(enemy.x, enemy.y, enemy.config);
        enemy.deactivate();
        this.enemies.splice(i, 1);
        this.enemyPool.push(enemy);
        continue;
      }

      enemy.update(delta, this.player.x, this.player.y);

      // 检查与玩家碰撞
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const dist2 = dx * dx + dy * dy;
      const combinedR = enemy.radius + this.player.radius;
      if (dist2 <= combinedR * combinedR) {
        // 敌人接触玩家造成伤害 (Player.takeDamage 内部有无敌帧检查)
        const tookDamage = this.player.takeDamage(enemy.config.damage);
        if (tookDamage) {
          // 通知场景触发受击视觉联动
          this.onPlayerHit?.();
        }
        // 击退敌人
        const angle = Math.atan2(dy, dx);
        const body = enemy.sprite.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(Math.cos(angle) * 150, Math.sin(angle) * 150);
      }

      // 插入空间哈希
      this.spatialHash.insert(enemy);
    }
  }

  /** 触发分裂 */
  splitEnemy(enemy: Enemy): void {
    if (!enemy.config.splitInto || !enemy.config.splitCount) return;
    for (let i = 0; i < enemy.config.splitCount; i++) {
      const angle = (i / enemy.config.splitCount) * Math.PI * 2;
      const dist = 20;
      const x = enemy.x + Math.cos(angle) * dist;
      const y = enemy.y + Math.sin(angle) * dist;
      this.spawn(enemy.config.splitInto, x, y);
    }
  }

  /** 获取所有活着的敌人 */
  getEnemies(): Enemy[] {
    return this.enemies;
  }

  /** 获取最近敌人 */
  getNearestEnemy(x: number, y: number, maxDist = Infinity): Enemy | null {
    const nearby = this.spatialHash.queryNearby(x, y);
    let nearest: Enemy | null = null;
    let minDist = maxDist * maxDist;

    for (const enemy of nearby) {
      if (!enemy.isAlive()) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dist2 = dx * dx + dy * dy;
      if (dist2 < minDist) {
        minDist = dist2;
        nearest = enemy;
      }
    }

    return nearest;
  }

  /** 清除玩家附近的敌人 — 复活时给喘息空间 */
  clearNearbyEnemies(x: number, y: number, radius: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (!enemy.isAlive()) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= radius) {
        enemy.deactivate();
        this.enemies.splice(i, 1);
        this.enemyPool.push(enemy);
      }
    }
  }

  /** 获取敌人数量 */
  getEnemyCount(): number {
    return this.enemies.length;
  }

  /** 清理 */
  destroy(): void {
    for (const enemy of this.enemies) {
      enemy.destroy();
    }
    for (const enemy of this.enemyPool) {
      enemy.destroy();
    }
    this.enemies = [];
    this.enemyPool = [];
  }
}
