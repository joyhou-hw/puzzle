import * as Phaser from 'phaser';
import type { SpellConfig } from '../types';
import { SPELLS, ELEMENT_SPELL_MAP } from '../config/spells';
import { ELEMENTS, getReaction } from '../config/elements';
import type { Player } from '../objects/Player';
import { Projectile } from '../objects/Projectile';
import type { Enemy } from '../objects/Enemy';
import { SpatialHash } from '../utils/SpatialHash';

/**
 * 法术系统 — 管理法术施放、弹道更新、命中检测、元素反应
 */
export class SpellSystem {
  private scene: Phaser.Scene;
  private player: Player;
  private projectiles: Projectile[] = [];
  private projectilePool: Projectile[] = [];
  private maxProjectiles = 400;
  private spatialHash: SpatialHash<Enemy>;

  constructor(
    scene: Phaser.Scene,
    player: Player,
    spatialHash: SpatialHash<Enemy>,
  ) {
    this.scene = scene;
    this.player = player;
    this.spatialHash = spatialHash;
  }

  /** 获取当前元素的法术配置 */
  getCurrentSpell(): SpellConfig {
    const spellId = ELEMENT_SPELL_MAP[this.player.stats.currentElement];
    return SPELLS[spellId];
  }

  /** 施法 */
  cast(angle: number): boolean {
    const spell = this.getCurrentSpell();
    const now = this.scene.time.now;

    // 冷却检查
    const lastCast = this.player.lastCastTime[spell.id] || 0;
    const effectiveCooldown = spell.cooldown * (1 - this.player.stats.cooldownReduction);
    if (now - lastCast < effectiveCooldown) return false;

    // 魔力检查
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
      // 弹道法术
      this.castProjectile(angle, spell, damage, pierce);
    }

    return true;
  }

  /** 弹道法术 */
  private castProjectile(
    angle: number,
    spell: SpellConfig,
    damage: number,
    pierce: number,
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
