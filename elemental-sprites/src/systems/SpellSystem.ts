import * as Phaser from 'phaser';
import type { SpellConfig } from '../types';
import { SPELLS, ELEMENT_SPELL_MAP } from '../config/spells';
import { ELEMENTS, getReaction } from '../config/elements';
import type { Player } from '../objects/Player';
import { Projectile } from '../objects/Projectile';
import type { Enemy } from '../objects/Enemy';
import { SpatialHash } from '../utils/SpatialHash';
import { BulletSystem } from './BulletSystem';
import {
  SHOTGUN_CONFIG,
  SPLASH_CONFIG,
  CANNON_CONFIG,
  BULLET_TYPES,
} from '../config/bullet-types';

/**
 * 法术系统 — 管理法术施放、弹道更新、命中检测、元素反应
 */
export class SpellSystem {
  private scene: Phaser.Scene;
  private player: Player;
  private projectiles: Projectile[] = [];
  private projectilePool: Projectile[] = [];
  private maxProjectiles = 150;
  private spatialHash: SpatialHash<Enemy>;
  private bulletSystem: BulletSystem | null = null;

  constructor(
    scene: Phaser.Scene,
    player: Player,
    spatialHash: SpatialHash<Enemy>,
  ) {
    this.scene = scene;
    this.player = player;
    this.spatialHash = spatialHash;
  }

  /** 设置子弹系统 */
  setBulletSystem(bs: BulletSystem): void {
    this.bulletSystem = bs;
  }

  /** 获取当前元素的法术配置 */
  getCurrentSpell(): SpellConfig {
    const spellId = ELEMENT_SPELL_MAP[this.player.stats.currentElement];
    return SPELLS[spellId];
  }

  /** 施法 */
  cast(angle: number): boolean {
    // 如果有BulletSystem，获取修改后的法术配置
    const baseSpell = this.getCurrentSpell();
    const spell = this.bulletSystem
      ? this.bulletSystem.getModifiedSpell(baseSpell)
      : baseSpell;

    const now = this.scene.time.now;

    // 冷却检查（使用修改后的冷却时间，最低200ms防止无限发射）
    const lastCast = this.player.lastCastTime[spell.id] || 0;
    const effectiveCooldown = Math.max(200, spell.cooldown * (1 - this.player.stats.cooldownReduction));
    if (now - lastCast < effectiveCooldown) return false;

    // 魔力检查（使用修改后的法力消耗）
    if (!this.player.spendMana(spell.manaCost)) return false;

    this.player.lastCastTime[spell.id] = now;

    // 触发施法视觉联动
    this.player.triggerCastVisual();

    // 计算伤害（元素亲和加成）
    const affinity = this.player.stats.elementAffinity[spell.element] || 1.0;
    const damage = spell.damage * affinity;

    // 穿透
    const pierce = spell.pierce + this.player.stats.pierceBonus;

    if (spell.speed === 0) {
      // 即时命中法术（闪电链）
      this.castInstant(angle, spell, damage);
    } else {
      // 弹道法术 — 根据子弹类型发射
      this.castProjectileByType(angle, spell, damage, pierce);
    }

    return true;
  }

  /** 根据子弹类型发射弹道 */
  private castProjectileByType(
    angle: number,
    spell: SpellConfig,
    damage: number,
    pierce: number,
  ): void {
    const bulletType = this.bulletSystem
      ? this.bulletSystem.getBulletType()
      : 'normal';

    if (bulletType === 'shotgun') {
      // 散弹: 扇形发射5颗子弹，角度间隔0.15弧度
      this.castShotgun(angle, spell, damage, pierce);
    } else {
      // 其他类型: 单颗子弹
      this.castProjectile(angle, spell, damage, pierce, bulletType);
    }
  }

  /** 散弹: 扇形发射多颗子弹 */
  private castShotgun(
    angle: number,
    spell: SpellConfig,
    damage: number,
    pierce: number,
  ): void {
    const count = SHOTGUN_CONFIG.count;
    const spread = SHOTGUN_CONFIG.spread;
    const startAngle = angle - spread / 2;
    const bulletType = 'shotgun';

    for (let i = 0; i < count; i++) {
      const bulletAngle = startAngle + (i * SHOTGUN_CONFIG.angleStep);
      this.castProjectile(bulletAngle, spell, damage, pierce, bulletType);
    }
  }

  /** 弹道法术 — 发射单颗子弹 */
  private castProjectile(
    angle: number,
    spell: SpellConfig,
    damage: number,
    pierce: number,
    bulletType?: string,
  ): void {
    const proj = this.getProjectile();
    if (!proj) return;

    const offsetX = Math.cos(angle) * 20;
    const offsetY = Math.sin(angle) * 20;

    proj.fire(
      this.player.x + offsetX,
      this.player.y + offsetY,
      angle,
      spell,
      damage,
      pierce,
      bulletType,
    );
    this.projectiles.push(proj);
  }

  /** 即时命中法术（闪电链） */
  private castInstant(
    _angle: number,
    spell: SpellConfig,
    damage: number,
  ): void {
    // 找到最近的敌人开始连锁
    const range = spell.special?.chainRange || 150;
    const chainCount = spell.chainCount + this.player.stats.chainBonus;

    // 在玩家周围搜索
    const nearbyEnemies = this.spatialHash.queryCircle(this.player.x, this.player.y, range);

    if (nearbyEnemies.length === 0) return;

    // 选最近敌人
    let target = nearbyEnemies[0];
    let minDist = Infinity;
    const hitSet = new Set<Enemy>();

    for (const enemy of nearbyEnemies) {
      const dist = (enemy.x - this.player.x) ** 2 + (enemy.y - this.player.y) ** 2;
      if (dist < minDist) {
        minDist = dist;
        target = enemy;
      }
    }

    this.drawLightning(this.player.x, this.player.y, target.x, target.y);

    // 连锁
    let currentTarget = target;
    for (let i = 0; i < chainCount && currentTarget; i++) {
      if (currentTarget.isAlive() && !hitSet.has(currentTarget)) {
        hitSet.add(currentTarget);
        this.dealDamage(currentTarget, spell, damage);
        this.scene.cameras.main.shake(50, 0.003);

        // 寻找下一个目标
        const nextEnemies = this.spatialHash.queryCircle(
          currentTarget.x,
          currentTarget.y,
          range,
        );
        let nextTarget: Enemy | null = null;
        let nextMinDist = Infinity;
        for (const e of nextEnemies) {
          if (hitSet.has(e) || !e.isAlive()) continue;
          const d = (e.x - currentTarget.x) ** 2 + (e.y - currentTarget.y) ** 2;
          if (d < nextMinDist) {
            nextMinDist = d;
            nextTarget = e;
          }
        }

        if (nextTarget) {
          this.drawLightning(currentTarget.x, currentTarget.y, nextTarget.x, nextTarget.y);
          currentTarget = nextTarget;
        } else {
          break;
        }
      }
    }
  }

  /** 绘制闪电 */
  private drawLightning(x1: number, y1: number, x2: number, y2: number): void {
    const gfx = this.scene.add.graphics();
    gfx.lineStyle(3, ELEMENTS.lightning.color, 1);
    gfx.setDepth(8);

    // 锯齿状闪电
    const segments = 5;
    const points: Phaser.Math.Vector2[] = [];
    points.push(new Phaser.Math.Vector2(x1, y1));

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const x = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 20;
      const y = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 20;
      points.push(new Phaser.Math.Vector2(x, y));
    }

    points.push(new Phaser.Math.Vector2(x2, y2));

    for (let i = 0; i < points.length - 1; i++) {
      gfx.lineBetween(
        points[i].x,
        points[i].y,
        points[i + 1].x,
        points[i + 1].y,
      );
    }

    // 发光
    gfx.lineStyle(8, ELEMENTS.lightning.color, 0.3);
    for (let i = 0; i < points.length - 1; i++) {
      gfx.lineBetween(
        points[i].x,
        points[i].y,
        points[i + 1].x,
        points[i + 1].y,
      );
    }

    this.scene.tweens.add({
      targets: gfx,
      alpha: 0,
      duration: 200,
      onComplete: () => gfx.destroy(),
    });
  }

  /** 对敌人造成伤害并处理元素反应 */
  dealDamage(enemy: Enemy, spell: SpellConfig, damage: number): void {
    enemy.takeDamage(damage);

    // 元素效果
    if (spell.special?.burn) {
      enemy.attachElement(spell.element, spell.special.burn.duration);
    }
    if (spell.special?.slow) {
      enemy.attachElement(spell.element, spell.special.slow.duration);
      enemy.applySlow(spell.special.slow.factor, spell.special.slow.duration);
    }
    if (spell.special?.knockback) {
      const angle = Math.atan2(
        enemy.y - this.player.y,
        enemy.x - this.player.x,
      );
      const body = enemy.sprite.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(
        Math.cos(angle) * 200,
        Math.sin(angle) * 200,
      );
    }

    // 元素反应
    const attached = enemy.getAttachedElement();
    if (attached && attached.element !== spell.element) {
      const reaction = getReaction(attached.element, spell.element);
      if (reaction) {
        const reactionDamage =
          damage * reaction.damageMultiplier * (1 + this.player.stats.reactionDamageBonus);
        enemy.takeDamage(reactionDamage);
        enemy.consumeAttachedElement();

        // 反应特效
        this.showReactionEffect(enemy.x, enemy.y, spell.element, reaction.name);
      }
    } else if (!attached || attached.element === spell.element) {
      // 附着元素
      const duration = spell.special?.burn?.duration || spell.special?.slow?.duration || 3000;
      enemy.attachElement(spell.element, duration);
    }

    // 爆炸效果
    if (spell.radius > 0 && spell.speed > 0) {
      this.showExplosion(enemy.x, enemy.y, spell);
    }

    // 飘字
    this.showFloatingText(enemy.x, enemy.y - 20, Math.floor(damage).toString(), '#' + spell.color.toString(16).padStart(6, '0'));
  }

  /** 显示反应效果 */
  private showReactionEffect(x: number, y: number, element: string, name: string): void {
    const color = ELEMENTS[element as keyof typeof ELEMENTS]?.color || 0xffffff;
    const text = this.scene.add
      .text(x, y - 30, name, {
        fontSize: '18px',
        color: '#' + color.toString(16).padStart(6, '0'),
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.scene.tweens.add({
      targets: text,
      y: y - 60,
      alpha: 0,
      duration: 800,
      onComplete: () => text.destroy(),
    });

    this.scene.cameras.main.shake(100, 0.005);
  }

  /** 显示爆炸效果 */
  private showExplosion(x: number, y: number, spell: SpellConfig): void {
    const explosionKey = `explosion_${spell.element}`;
    const explosion = this.scene.add.image(x, y, explosionKey).setDepth(6);
    explosion.setScale(0.3);

    this.scene.tweens.add({
      targets: explosion,
      scale: 1.5,
      alpha: 0,
      duration: 300,
      onComplete: () => explosion.destroy(),
    });
  }

  /** 显示飘字 */
  private showFloatingText(x: number, y: number, text: string, color: string): void {
    const t = this.scene.add
      .text(x, y, text, {
        fontSize: '14px',
        color: color,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.scene.tweens.add({
      targets: t,
      y: y - 30,
      alpha: 0,
      duration: 600,
      onComplete: () => t.destroy(),
    });
  }

  /** 火炮爆炸AOE — 对范围内所有敌人造成伤害 */
  private cannonExplosion(
    x: number,
    y: number,
    spell: SpellConfig,
    damage: number,
  ): void {
    const radius = CANNON_CONFIG.explosionRadius;

    // 搜索爆炸范围内的所有敌人
    const enemies = this.spatialHash.queryCircle(x, y, radius);
    for (const enemy of enemies) {
      if (!enemy.isAlive()) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dist2 = dx * dx + dy * dy;
      if (dist2 <= radius * radius) {
        // AOE伤害（距离衰减: 越远伤害越低）
        const dist = Math.sqrt(dist2);
        const falloff = 1 - (dist / radius) * 0.5; // 最低50%伤害
        const aoeDamage = damage * CANNON_CONFIG.aoeDamageFactor * falloff;
        this.dealDamage(enemy, spell, aoeDamage);
      }
    }

    // 爆炸视觉特效
    this.showCannonExplosion(x, y, radius);
  }

  /** 火炮爆炸视觉特效 */
  private showCannonExplosion(x: number, y: number, radius: number): void {
    const gfx = this.scene.add.graphics();
    gfx.setDepth(7);

    // 外环
    gfx.lineStyle(3, BULLET_TYPES.cannon.color, 0.9);
    gfx.strokeCircle(x, y, radius);
    // 内填充
    gfx.fillStyle(BULLET_TYPES.cannon.color, 0.3);
    gfx.fillCircle(x, y, radius * 0.7);
    // 中心闪光
    gfx.fillStyle(0xffffff, 0.6);
    gfx.fillCircle(x, y, radius * 0.3);

    this.scene.tweens.add({
      targets: gfx,
      alpha: 0,
      duration: 400,
      onComplete: () => gfx.destroy(),
    });

    this.scene.cameras.main.shake(80, 0.005);
  }

  /** 溅射裂变 — 击中后创建2颗小弹追踪附近敌人 */
  private splashSplit(
    x: number,
    y: number,
    spell: SpellConfig,
    damage: number,
  ): void {
    const seekRange = SPLASH_CONFIG.seekRange;
    const splitCount = SPLASH_CONFIG.splitCount;
    const splitDamage = damage * SPLASH_CONFIG.splitDamageFactor;

    // 搜索附近的敌人
    const nearbyEnemies = this.spatialHash
      .queryCircle(x, y, seekRange)
      .filter((e) => e.isAlive())
      .sort((a, b) => {
        const da = (a.x - x) ** 2 + (a.y - y) ** 2;
        const db = (b.x - x) ** 2 + (b.y - y) ** 2;
        return da - db;
      });

    // 创建裂变小弹
    for (let i = 0; i < splitCount; i++) {
      let targetX: number;
      let targetY: number;

      if (i < nearbyEnemies.length) {
        // 追踪第i近的敌人
        targetX = nearbyEnemies[i].x;
        targetY = nearbyEnemies[i].y;
      } else {
        // 没有足够目标，随机方向
        const randomAngle = Math.random() * Math.PI * 2;
        targetX = x + Math.cos(randomAngle) * 100;
        targetY = y + Math.sin(randomAngle) * 100;
      }

      const angle = Math.atan2(targetY - y, targetX - x);
      const proj = this.getProjectile();
      if (!proj) break;

      // 创建裂变小弹的配置（小弹不再次裂变）
      const splitSpell: SpellConfig = {
        ...spell,
        damage: Math.round(splitDamage),
        projectileRadius: Math.max(4, spell.projectileRadius * 0.6),
        special: undefined, // 小弹不再触发特殊效果
      };

      proj.fire(x, y, angle, splitSpell, splitDamage, 0, 'splash_split');
      this.projectiles.push(proj);
    }

    // 裂变视觉特效
    this.showSplashEffect(x, y);
  }

  /** 溅射裂变视觉特效 */
  private showSplashEffect(x: number, y: number): void {
    const gfx = this.scene.add.graphics();
    gfx.setDepth(7);

    gfx.lineStyle(2, BULLET_TYPES.splash.color, 0.7);
    gfx.strokeCircle(x, y, 15);
    gfx.fillStyle(BULLET_TYPES.splash.color, 0.2);
    gfx.fillCircle(x, y, 10);

    this.scene.tweens.add({
      targets: gfx,
      alpha: 0,
      scale: 2,
      duration: 300,
      onComplete: () => gfx.destroy(),
    });
  }

  /** 从对象池获取弹道 */
  private getProjectile(): Projectile | null {
    if (this.projectilePool.length > 0) {
      return this.projectilePool.pop()!;
    }
    if (this.projectiles.length + this.projectilePool.length >= this.maxProjectiles) {
      return null;
    }
    // 动态创建
    return new Projectile(this.scene);
  }

  /** 更新所有弹道 */
  update(delta: number, worldBounds: Phaser.Geom.Rectangle, _enemies: Enemy[]): void {
    // 重建空间哈希（敌人在此帧可能已更新位置）
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (!proj.isAlive()) {
        this.projectiles.splice(i, 1);
        this.projectilePool.push(proj);
        continue;
      }

      proj.update(delta, worldBounds);

      if (!proj.isAlive()) {
        this.projectiles.splice(i, 1);
        this.projectilePool.push(proj);
        continue;
      }

      // 碰撞检测（使用空间哈希）
      const nearby = this.spatialHash.queryCircle(proj.x, proj.y, proj.radius);
      for (const enemy of nearby) {
        if (!enemy.isAlive() || proj.hasHit(enemy)) continue;

        const dx = enemy.x - proj.x;
        const dy = enemy.y - proj.y;
        const dist2 = dx * dx + dy * dy;
        const combinedR = enemy.radius + proj.radius;
        if (dist2 <= combinedR * combinedR) {
          this.dealDamage(enemy, proj.config, proj.damage);

          // 火炮类型: 击中第一个目标后爆炸AOE
          if (proj.bulletType === 'cannon') {
            this.cannonExplosion(enemy.x, enemy.y, proj.config, proj.damage);
            proj.deactivate();
            this.projectiles.splice(i, 1);
            this.projectilePool.push(proj);
            break;
          }

          // 溅射类型: 击中后裂变2颗小弹追踪附近敌人（裂变小弹不再裂变）
          if (proj.bulletType === 'splash') {
            this.splashSplit(proj.x, proj.y, proj.config, proj.damage);
          }

          proj.registerHit(enemy);
          if (!proj.isAlive()) {
            this.projectiles.splice(i, 1);
            this.projectilePool.push(proj);
          }
          break;
        }
      }
    }
  }

  /** 获取弹道数量 */
  getProjectileCount(): number {
    return this.projectiles.length;
  }

  /** 清理 */
  destroy(): void {
    for (const proj of this.projectiles) {
      proj.destroy();
    }
    for (const proj of this.projectilePool) {
      proj.destroy();
    }
    this.projectiles = [];
    this.projectilePool = [];
  }
}
