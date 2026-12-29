import * as Phaser from 'phaser';
import type { PlayerStats, BlessingConfig, SkillTreePath } from '../types';
import { BLESSINGS } from '../config/blessings';
import { MathUtils } from '../utils/MathUtils';
import { SkillTreeManager, SKILL_TREE_DATA } from './SkillTree';

/**
 * 升级系统 — 管理三选一祝福 + 技能树面板
 * Iter3: 技能树接入升级系统，升级时可选择祝福或分配技能点
 */
export class UpgradeSystem {
  private scene: Phaser.Scene;
  private onUpgradeApplied: (() => void) | null = null;
  private upgradeOverlay: Phaser.GameObjects.Container | null = null;
  private skillTreeOverlay: Phaser.GameObjects.Container | null = null;
  private isPaused = false;
  private skillTreeManager: SkillTreeManager;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.skillTreeManager = new SkillTreeManager();
  }

  /** 获取技能树管理器 */
  getSkillTreeManager(): SkillTreeManager {
    return this.skillTreeManager;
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

    // 升级弹出动画 — 全屏闪光
    const flash = this.scene.add
      .rectangle(0, 0, width, height, 0xffd700, 0.4)
      .setOrigin(0)
      .setDepth(100);
    overlay.add(flash);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      ease: 'Quad.easeOut',
    });

    // 标题 — 从上方弹入
    const title = this.scene.add
      .text(width / 2, height * 0.15, '升级！选择一个祝福', {
        fontSize: '32px',
        color: '#ffd700',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setScale(0);
    overlay.add(title);
    this.scene.tweens.add({
      targets: title,
      scaleX: 1,
      scaleY: 1,
      duration: 400,
      ease: 'Back.easeOut',
    });

    // 技能点显示
    const skillPoints = this.skillTreeManager.getSkillPoints();
    if (skillPoints > 0) {
      const spText = this.scene.add
        .text(width / 2, height * 0.15 + 40, `可用技能点: ${skillPoints}`, {
          fontSize: '18px',
          color: '#ffd700',
        })
        .setOrigin(0.5)
        .setDepth(101);
      overlay.add(spText);

      // 技能树按钮
      const skillBtn = this.scene.add
        .text(width / 2, height * 0.22, '打开技能树', {
          fontSize: '16px',
          color: '#ddccff',
          backgroundColor: '#2a1a4e',
          padding: { x: 16, y: 6 },
        })
        .setOrigin(0.5)
        .setDepth(101);
      overlay.add(skillBtn);

      skillBtn.setInteractive({ useHandCursor: true });
      skillBtn.on('pointerover', () => skillBtn.setStyle({ backgroundColor: '#3a2a6e' }));
      skillBtn.on('pointerout', () => skillBtn.setStyle({ backgroundColor: '#2a1a4e' }));
      skillBtn.on('pointerdown', () => {
        this.closeUpgrade();
        this.showSkillTreePanel(stats, () => {
          // 技能树关闭后重新显示祝福选择
          this.showUpgradeChoices(stats, onSelected);
        });
      });
    }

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
        .setDepth(101)
        .setScale(0)
        .setAlpha(0);
      overlay.add(card);

      // 卡片弹入动画
      this.scene.tweens.add({
        targets: card,
        scaleX: 1,
        scaleY: 1,
        alpha: 0.95,
        duration: 400,
        delay: 200 + i * 120,
        ease: 'Back.easeOut',
      });

      // 名称
      const name = this.scene.add
        .text(x, cardY - 80, blessing.name, {
          fontSize: '20px',
          color: '#ddccff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(102)
        .setAlpha(0);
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
        .setDepth(102)
        .setAlpha(0);
      overlay.add(desc);

      // 图标（用颜色圆代替）
      const icon = this.scene.add
        .image(x, cardY - 40, 'drop_element_rune')
        .setScale(1.2)
        .setTint(0x8a7cf0)
        .setDepth(102)
        .setAlpha(0);
      overlay.add(icon);

      // 文字和图标延迟淡入
      this.scene.tweens.add({
        targets: [name, desc, icon],
        alpha: 1,
        duration: 300,
        delay: 400 + i * 120,
        ease: 'Quad.easeOut',
      });

      // 图标脉冲动画
      this.scene.tweens.add({
        targets: icon,
        scaleX: 1.4,
        scaleY: 1.4,
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      // 交互
      card.setInteractive({ useHandCursor: true });
      card.on('pointerover', () => {
        card.setFillStyle(0x2a2a4e, 1);
        card.setStrokeStyle(3, 0xffd700);
        this.scene.tweens.add({
          targets: card,
          scaleX: 1.05,
          scaleY: 1.05,
          duration: 100,
          ease: 'Quad.easeOut',
        });
      });
      card.on('pointerout', () => {
        card.setFillStyle(0x1a1a2e, 0.95);
        card.setStrokeStyle(2, 0x6a5acd);
        this.scene.tweens.add({
          targets: card,
          scaleX: 1,
          scaleY: 1,
          duration: 100,
          ease: 'Quad.easeOut',
        });
      });
      card.on('pointerdown', () => {
        // 选择特效 — 金色光波扩散
        this.showSelectionEffect(x, cardY);

        this.applyBlessing(stats, blessing);
        // 延迟关闭让特效播放
        this.scene.time.delayedCall(300, () => {
          this.closeUpgrade();
          onSelected(blessing);
        });
      });
    });
  }

  /** 显示技能树面板 */
  showSkillTreePanel(stats: PlayerStats, onClose: () => void): void {
    this.isPaused = true;
    this.scene.physics.world.pause();

    const { width, height } = this.scene.scale;
    const overlay = this.scene.add.container(0, 0);
    this.skillTreeOverlay = overlay;

    const bg = this.scene.add
      .rectangle(0, 0, width, height, 0x000000, 0.85)
      .setOrigin(0)
      .setDepth(100);
    overlay.add(bg);

    // 面板背景
    const panelW = Math.min(width - 40, 720);
    const panelH = Math.min(height - 40, 500);
    const panel = this.scene.add
      .rectangle(width / 2, height / 2, panelW, panelH, 0x1a1a2e, 0.98)
      .setStrokeStyle(2, 0x6a5acd)
      .setDepth(101)
      .setOrigin(0.5);
    overlay.add(panel);

    // 标题
    const title = this.scene.add
      .text(width / 2, height / 2 - panelH / 2 + 30, '技能树', {
        fontSize: '28px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(102);
    overlay.add(title);

    // 技能点
    const sp = this.skillTreeManager.getSkillPoints();
    const spText = this.scene.add
      .text(width / 2, height / 2 - panelH / 2 + 60, `可用技能点: ${sp}`, {
        fontSize: '18px',
        color: '#ffd700',
      })
      .setOrigin(0.5)
      .setDepth(102);
    overlay.add(spText);

    // 三条路径
    const paths: SkillTreePath[] = ['element', 'combat', 'survival'];
    const pathNames: Record<SkillTreePath, string> = {
      element: '元素路线',
      combat: '战斗路线',
      survival: '生存路线',
    };
    const pathColors: Record<SkillTreePath, number> = {
      element: 0x8b5cf6,
      combat: 0xff6b3d,
      survival: 0x22c55e,
    };

    const colWidth = panelW / 3;
    const startY = height / 2 - panelH / 2 + 90;

    paths.forEach((path, colIdx) => {
      const colX = width / 2 - panelW / 2 + colWidth * (colIdx + 0.5);

      // 路径标题
      const pathTitle = this.scene.add
        .text(colX, startY, pathNames[path], {
          fontSize: '16px',
          color: '#' + pathColors[path].toString(16).padStart(6, '0'),
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(102);
      overlay.add(pathTitle);

      // 5层节点
      const nodes = this.skillTreeManager.getNodesByPath(path);
      nodes.forEach((node, tierIdx) => {
        const nodeY = startY + 30 + tierIdx * 65;

        const isAllocated = this.skillTreeManager.isAllocated(node.id);
        const canAlloc = this.skillTreeManager.canAllocate(node.id);

        // 节点背景
        let nodeColor = 0x2a2a3e;
        let borderColor = 0x4a4a6e;
        if (isAllocated) {
          nodeColor = pathColors[path];
          borderColor = pathColors[path];
        } else if (canAlloc) {
          nodeColor = 0x3a3a5e;
          borderColor = 0x8a7cf0;
        }

        const nodeBg = this.scene.add
          .rectangle(colX, nodeY, colWidth - 30, 55, nodeColor, 0.9)
          .setStrokeStyle(2, borderColor)
          .setDepth(102)
          .setOrigin(0.5);
        overlay.add(nodeBg);

        // 节点名
        const nodeName = this.scene.add
          .text(colX, nodeY - 12, node.name, {
            fontSize: '13px',
            color: isAllocated ? '#ffffff' : '#ddccff',
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setDepth(103);
        overlay.add(nodeName);

        // 节点描述
        const nodeDesc = this.scene.add
          .text(colX, nodeY + 6, node.description, {
            fontSize: '11px',
            color: isAllocated ? '#ddccff' : '#888899',
          })
          .setOrigin(0.5)
          .setDepth(103);
        overlay.add(nodeDesc);

        // 交互
        if (canAlloc) {
          nodeBg.setInteractive({ useHandCursor: true });
          nodeBg.on('pointerover', () => {
            nodeBg.setFillStyle(pathColors[path], 0.5);
          });
          nodeBg.on('pointerout', () => {
            nodeBg.setFillStyle(nodeColor, 0.9);
          });
          nodeBg.on('pointerdown', () => {
            this.skillTreeManager.allocate(node.id);
            this.applySkillNodeEffects(stats);
            // 刷新面板
            this.closeSkillTreePanel();
            this.showSkillTreePanel(stats, onClose);
          });
        }

        // 连接线 (到下一层)
        if (tierIdx < nodes.length - 1) {
          const line = this.scene.add
            .rectangle(colX, nodeY + 32, 2, 30, isAllocated ? pathColors[path] : 0x4a4a6e, 0.5)
            .setDepth(101);
          overlay.add(line);
        }
      });
    });

    // 关闭按钮
    const closeBtn = this.scene.add
      .text(width / 2, height / 2 + panelH / 2 - 25, '关闭', {
        fontSize: '18px',
        color: '#ffffff',
        backgroundColor: '#6a5acd',
        padding: { x: 24, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(102);
    overlay.add(closeBtn);

    closeBtn.setInteractive({ useHandCursor: true });
    closeBtn.on('pointerover', () => closeBtn.setStyle({ backgroundColor: '#7a6add' }));
    closeBtn.on('pointerout', () => closeBtn.setStyle({ backgroundColor: '#6a5acd' }));
    closeBtn.on('pointerdown', () => {
      this.closeSkillTreePanel();
      onClose();
    });
  }

  /** 关闭技能树面板 */
  private closeSkillTreePanel(): void {
    if (this.skillTreeOverlay) {
      this.skillTreeOverlay.destroy();
      this.skillTreeOverlay = null;
    }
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

  /** 选择祝福时的金色光波扩散特效 */
  private showSelectionEffect(x: number, y: number): void {
    // 三层光波扩散
    for (let i = 0; i < 3; i++) {
      const wave = this.scene.add.graphics();
      wave.setDepth(103);
      wave.setPosition(x, y);
      wave.lineStyle(3 - i, 0xffd700, 0.9);
      wave.beginPath();
      wave.arc(0, 0, 20, 0, Math.PI * 2);
      wave.strokePath();
      wave.fillStyle(0xffd700, 0.1);
      wave.fillCircle(0, 0, 20);

      this.scene.tweens.add({
        targets: wave,
        scaleX: 4 + i * 2,
        scaleY: 4 + i * 2,
        alpha: 0,
        duration: 600 + i * 100,
        delay: i * 80,
        ease: 'Quad.easeOut',
        onComplete: () => wave.destroy(),
      });
    }

    // 金色粒子爆发
    for (let i = 0; i < 12; i++) {
      const particle = this.scene.add.graphics();
      particle.setDepth(103);
      particle.setPosition(x, y);
      particle.fillStyle(0xffd700, 0.9);
      particle.fillCircle(0, 0, 3);
      particle.fillStyle(0xffffaa, 0.4);
      particle.fillCircle(0, 0, 5);

      const angle = (i / 12) * Math.PI * 2;
      const speed = 100 + Math.random() * 50;

      this.scene.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        scaleX: 0.3,
        scaleY: 0.3,
        duration: 500,
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy(),
      });
    }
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

  /** 应用技能树节点效果到 stats */
  applySkillNodeEffects(stats: PlayerStats): void {
    // 重置基础值并重新叠加 (需要先保存原始值)
    const applied = this.skillTreeManager.getAppliedEffects(stats);
    // 将叠加后的值写回 stats
    stats.maxHp = applied.maxHp;
    stats.hp = applied.hp;
    stats.maxMana = applied.maxMana;
    stats.mana = applied.mana;
    stats.manaRegen = applied.manaRegen;
    stats.cooldownReduction = applied.cooldownReduction;
    stats.pierceBonus = applied.pierceBonus;
    stats.chainBonus = applied.chainBonus;
    stats.reactionDamageBonus = applied.reactionDamageBonus;
    stats.moveSpeed = applied.moveSpeed;

    // 保存分配记录
    stats.skillTreeAllocated = this.skillTreeManager.getAllocated();
    stats.skillPoints = this.skillTreeManager.getSkillPoints();
  }

  /** 从存档恢复技能树 */
  loadFromSave(allocated: Record<string, number>, skillPoints: number): void {
    this.skillTreeManager.setAllocated(allocated);
    this.skillTreeManager.setSkillPoints(skillPoints);
  }

  /** 增加技能点 */
  addSkillPoints(amount: number): void {
    const current = this.skillTreeManager.getSkillPoints();
    this.skillTreeManager.setSkillPoints(current + amount);
  }

  get isUpgradePaused(): boolean {
    return this.isPaused;
  }
}
