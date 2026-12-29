import * as Phaser from 'phaser';
import type { SpellConfig } from '../types';
import {
  BULLET_TYPES,
  BULLET_TYPE_ORDER,
  PIERCE_CONFIG,
  SHOTGUN_CONFIG,
  type BulletType,
  type BulletTypeConfig,
} from '../config/bullet-types';

/**
 * 子弹系统 — 管理当前子弹类型和切换
 *
 * 功能:
 *  - 管理当前子弹类型（默认 normal）
 *  - TAB 键切换子弹类型（normal -> pierce -> shotgun -> splash -> cannon -> normal）
 *  - getModifiedSpell() 根据当前子弹类型修改法术属性
 */
export class BulletSystem {
  private scene: Phaser.Scene;
  private currentBulletType: BulletType = 'normal';
  private tabKey: Phaser.Input.Keyboard.Key | null = null;
  private tabCooldown = 0; // 防止TAB连按
  private tabCooldownMs = 300;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    // 监听 TAB 键
    if (this.scene.input.keyboard) {
      this.tabKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
      // 阻止 TAB 默认行为（浏览器切换焦点）
      this.scene.input.keyboard.addCapture([Phaser.Input.Keyboard.KeyCodes.TAB]);
    }
  }

  /** 设置当前子弹类型 */
  setBulletType(type: BulletType): void {
    this.currentBulletType = type;
  }

  /** 获取当前子弹类型 */
  getBulletType(): BulletType {
    return this.currentBulletType;
  }

  /** 获取当前子弹类型配置 */
  getBulletTypeConfig(): BulletTypeConfig {
    return BULLET_TYPES[this.currentBulletType];
  }

  /** 切换到下一个子弹类型（TAB键） */
  cycleBulletType(): void {
    const currentIdx = BULLET_TYPE_ORDER.indexOf(this.currentBulletType);
    const nextIdx = (currentIdx + 1) % BULLET_TYPE_ORDER.length;
    this.currentBulletType = BULLET_TYPE_ORDER[nextIdx];
  }

  /**
   * 根据当前子弹类型修改法术属性
   * 返回修改后的 SpellConfig（深拷贝，不影响原始配置）
   */
  getModifiedSpell(spell: SpellConfig): SpellConfig {
    const bulletConfig = BULLET_TYPES[this.currentBulletType];

    // 深拷贝法术配置
    const modified: SpellConfig = {
      ...spell,
      special: spell.special ? { ...spell.special } : undefined,
    };

    // 应用子弹类型倍率
    modified.damage = Math.round(spell.damage * bulletConfig.damage);
    modified.cooldown = Math.round(spell.cooldown * bulletConfig.cooldown);
    modified.manaCost = Math.round(spell.manaCost * bulletConfig.manaCost);

    // 根据子弹类型设置特殊属性
    switch (this.currentBulletType) {
      case 'pierce':
        // 穿甲弹: 穿透5个目标
        modified.pierce = PIERCE_CONFIG.pierceCount;
        break;

      case 'shotgun':
        // 散弹: 发射5颗子弹（projectileCount设置）
        modified.projectileCount = SHOTGUN_CONFIG.count;
        break;

      case 'splash':
        // 溅射弹: 标记为splash类型，击中后裂变
        modified.special = {
          ...modified.special,
          splitOnHit: {
            count: 2,
            damageFactor: 0.5,
          },
        };
        break;

      case 'cannon':
        // 火炮: 标记为cannon类型，击中后AOE爆炸
        modified.special = {
          ...modified.special,
          explodeOnDeath: {
            radius: 80,
            damage: Math.round(spell.damage * bulletConfig.damage),
          },
        };
        break;

      case 'normal':
      default:
        // 普通子弹不做额外修改
        break;
    }

    return modified;
  }

  /** 更新（处理TAB键切换） */
  update(delta: number): void {
    // 冷却递减
    if (this.tabCooldown > 0) {
      this.tabCooldown -= delta;
    }

    // TAB键切换
    if (this.tabKey && Phaser.Input.Keyboard.JustDown(this.tabKey) && this.tabCooldown <= 0) {
      this.cycleBulletType();
      this.tabCooldown = this.tabCooldownMs;
    }
  }

  /** 销毁 */
  destroy(): void {
    if (this.tabKey && this.scene.input.keyboard) {
      this.scene.input.keyboard.removeKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    }
  }
}
