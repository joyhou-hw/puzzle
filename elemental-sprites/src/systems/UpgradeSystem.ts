import * as Phaser from 'phaser';
import type { PlayerStats, BlessingConfig } from '../types';
import { BLESSINGS } from '../config/blessings';
import { MathUtils } from '../utils/MathUtils';

/**
 * 升级系统 — 管理三选一祝福
 */
export class UpgradeSystem {
  private scene: Phaser.Scene;
  private onUpgradeApplied: (() => void) | null = null;
  private upgradeOverlay: Phaser.GameObjects.Container | null = null;
  private isPaused = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** 设置升级应用回调 */
  setApplyCallback(callback: () => void): void {
    this.onUpgradeApplied = callback;
  }

  /** 显示三选一祝福选择 */
  showUpgradeChoices(stats: PlayerStats, onSelected: (blessing: BlessingConfig) => void): void {
    this.isPaused = true;
    // 只暂停物理世界，不暂停场景，否则卡片无法点击
    this.scene.physics.world.pause();

    const { width, height } = this.scene.scale;

    // 遮罩
    const overlay = this.scene.add.container(0, 0);
    this.upgradeOverlay = overlay;

    const bg = this.scene.add
      .rectangle(0, 0, width, height, 0x000000, 0.8)
      .setOrigin(0)
      .setDepth(100);
    overlay.add(bg);

    // 标题
    const title = this.scene.add
      .text(width / 2, height * 0.2, '升级！选择一个祝福', {
        fontSize: '32px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(101);
    overlay.add(title);

    // 随机抽取 3 个祝福
    const choices = MathUtils.shuffle(BLESSINGS).slice(0, 3);
    const cardWidth = 180;
    const cardHeight = 240;
    const spacing = 20;
    const totalWidth = cardWidth * 3 + spacing * 2;
    const startX = (width - totalWidth) / 2 + cardWidth / 2;
    const cardY = height * 0.5;

    choices.forEach((blessing, i) => {
      const x = startX + i * (cardWidth + spacing);

      // 卡片背景
      const card = this.scene.add
        .rectangle(x, cardY, cardWidth, cardHeight, 0x1a1a2e, 0.95)
        .setStrokeStyle(2, 0x6a5acd)
        .setDepth(101);
      overlay.add(card);

      // 名称
      const name = this.scene.add
        .text(x, cardY - 80, blessing.name, {
          fontSize: '20px',
          color: '#ddccff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(102);
      overlay.add(name);

      // 描述
      const desc = this.scene.add
        .text(x, cardY + 10, blessing.description, {
          fontSize: '14px',
          color: '#aaaaaa',
          align: 'center',
          wordWrap: { width: cardWidth - 20 },
        })
        .setOrigin(0.5)
        .setDepth(102);
      overlay.add(desc);

      // 图标（用颜色圆代替）
      const icon = this.scene.add
        .image(x, cardY - 40, 'drop_element_rune')
        .setScale(1.2)
        .setTint(0x8a7cf0)
        .setDepth(102);
      overlay.add(icon);

      // 交互
      card.setInteractive({ useHandCursor: true });
      card.on('pointerover', () => {
        card.setFillStyle(0x2a2a4e, 1);
        card.setStrokeStyle(3, 0x8a7cf0);
      });
      card.on('pointerout', () => {
        card.setFillStyle(0x1a1a2e, 0.95);
        card.setStrokeStyle(2, 0x6a5acd);
      });
      card.on('pointerdown', () => {
        this.applyBlessing(stats, blessing);
        this.closeUpgrade();
        onSelected(blessing);
      });
    });
  }

  /** 关闭升级界面 */
  private closeUpgrade(): void {
    if (this.upgradeOverlay) {
      this.upgradeOverlay.destroy();
      this.upgradeOverlay = null;
    }
    this.isPaused = false;
    this.scene.physics.world.resume();
  }

  /** 应用祝福效果 */
  applyBlessing(stats: PlayerStats, blessing: BlessingConfig): void {
    const e = blessing.effect;

    if (e.elementAffinity) {
      stats.elementAffinity[e.elementAffinity.element] += e.elementAffinity.amount;
    }
    if (e.pierceBonus) {
      stats.pierceBonus += e.pierceBonus;
    }
    if (e.chainBonus) {
      stats.chainBonus += e.chainBonus;
    }
    if (e.cooldownReduction) {
      stats.cooldownReduction = Math.min(0.7, stats.cooldownReduction + e.cooldownReduction);
    }
    if (e.manaRegenBonus) {
      stats.manaRegen *= 1 + e.manaRegenBonus;
    }
    if (e.moveSpeedBonus) {
      stats.moveSpeed *= 1 + e.moveSpeedBonus;
    }
    if (e.pickupRangeBonus) {
      stats.pickupRange *= 1 + e.pickupRangeBonus;
    }
    if (e.reactionDamageBonus) {
      stats.reactionDamageBonus += e.reactionDamageBonus;
    }

    this.onUpgradeApplied?.();
  }

  get isUpgradePaused(): boolean {
    return this.isPaused;
  }
}
