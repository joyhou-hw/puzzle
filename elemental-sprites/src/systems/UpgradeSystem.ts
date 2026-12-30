import * as Phaser from 'phaser';
import type { PlayerStats, BlessingConfig, SkillTreePath } from '../types';
import { BLESSINGS } from '../config/blessings';
import { MathUtils } from '../utils/MathUtils';
import { SkillTreeManager, SKILL_TREE_DATA } from './SkillTree';

/**
 * 升级系统 — 管理三选一祝福 + 技能树面板
 *
 * 重要：
 * 1. 所有UI元素必须 setScrollFactor(0)，否则相机偏移后面板跑到世界坐标中
 * 2. 不使用 Container 包装可交互元素 — Container 会干扰 Phaser 输入系统
 *    导致子元素的 setInteractive 失效（卡片无法点击）
 * 3. setInteractive 必须在元素可见(alpha>0)后调用，alpha=0 时输入注册可能失效
 */
export class UpgradeSystem {
  private scene: Phaser.Scene;
  private onUpgradeApplied: (() => void) | null = null;
  private upgradeObjects: Phaser.GameObjects.GameObject[] = [];
  private skillTreeObjects: Phaser.GameObjects.GameObject[] = [];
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
    this.scene.physics.world.pause();

    const { width, height } = this.scene.scale;
    this.upgradeObjects = [];

    // 遮罩背景 — 直接添加到场景，不用 Container
    const bg = this.scene.add
      .rectangle(0, 0, width, height, 0x000000, 0.8)
      .setOrigin(0)
      .setDepth(100)
      .setScrollFactor(0);
    this.upgradeObjects.push(bg);

    // 全屏闪光
    const flash = this.scene.add
      .rectangle(0, 0, width, height, 0xffd700, 0.4)
      .setOrigin(0)
      .setDepth(100)
      .setScrollFactor(0);
    this.upgradeObjects.push(flash);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      ease: 'Quad.easeOut',
    });

    // 标题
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
      .setScrollFactor(0)
      .setScale(0);
    this.upgradeObjects.push(title);
    this.scene.tweens.add({
      targets: title,
      scaleX: 1,
      scaleY: 1,
      duration: 400,
      ease: 'Back.easeOut',
    });

    // 技能点 + 技能树按钮
    const skillPoints = this.skillTreeManager.getSkillPoints();
    if (skillPoints > 0) {
      const spText = this.scene.add
        .text(width / 2, height * 0.15 + 40, `可用技能点: ${skillPoints}`, {
          fontSize: '18px',
          color: '#ffd700',
        })
        .setOrigin(0.5)
        .setDepth(101)
        .setScrollFactor(0);
      this.upgradeObjects.push(spText);

      const skillBtn = this.scene.add
        .text(width / 2, height * 0.22, '打开技能树', {
          fontSize: '16px',
          color: '#ddccff',
          backgroundColor: '#2a1a4e',
          padding: { x: 16, y: 6 },
        })
        .setOrigin(0.5)
        .setDepth(101)
        .setScrollFactor(0);
      this.upgradeObjects.push(skillBtn);

      skillBtn.setInteractive({ useHandCursor: true });
      skillBtn.on('pointerover', () => skillBtn.setStyle({ backgroundColor: '#3a2a6e' }));
      skillBtn.on('pointerout', () => skillBtn.setStyle({ backgroundColor: '#2a1a4e' }));
      skillBtn.on('pointerdown', () => {
        this.closeUpgrade();
        this.showSkillTreePanel(stats, () => {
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

      // 卡片背景 — 初始可见，用 scale 动画弹入
      const card = this.scene.add
        .rectangle(x, cardY, cardWidth, cardHeight, 0x1a1a2e, 0.95)
        .setStrokeStyle(2, 0x6a5acd)
        .setDepth(101)
        .setScrollFactor(0)
        .setScale(0);
      this.upgradeObjects.push(card);

      // 名称
      const nameText = this.scene.add
        .text(x, cardY - 80, blessing.name, {
          fontSize: '20px',
          color: '#ddccff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(102)
        .setScrollFactor(0)
        .setAlpha(0);
      this.upgradeObjects.push(nameText);

      // 描述
      const descText = this.scene.add
        .text(x, cardY + 10, blessing.description, {
          fontSize: '14px',
          color: '#aaaaaa',
          align: 'center',
          wordWrap: { width: cardWidth - 20 },
        })
        .setOrigin(0.5)
        .setDepth(102)
        .setScrollFactor(0)
        .setAlpha(0);
      this.upgradeObjects.push(descText);

      // 图标
      const icon = this.scene.add
        .image(x, cardY - 40, 'drop_element_rune')
        .setScale(1.2)
        .setTint(0x8a7cf0)
        .setDepth(102)
        .setScrollFactor(0)
        .setAlpha(0);
      this.upgradeObjects.push(icon);

      // 卡片弹入动画 — scale 从 0 到 1
      const enterDelay = 200 + i * 120;
      this.scene.tweens.add({
        targets: card,
        scaleX: 1,
        scaleY: 1,
        duration: 400,
        delay: enterDelay,
        ease: 'Back.easeOut',
      });

      // 文字和图标淡入
      this.scene.tweens.add({
        targets: [nameText, descText, icon],
        alpha: 1,
        duration: 300,
        delay: 400 + i * 120,
        ease: 'Quad.easeOut',
      });

      // 图标脉冲
      this.scene.tweens.add({
        targets: icon,
        scaleX: 1.4,
        scaleY: 1.4,
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      // 交互 — 在弹入动画完成后设置，避免 scale=0 时 hitArea 异常
      this.scene.time.delayedCall(enterDelay + 450, () => {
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
          // 选择特效
          this.showSelectionEffect(x, cardY);
          this.applyBlessing(stats, blessing);
          this.scene.time.delayedCall(300, () => {
            this.closeUpgrade();
            onSelected(blessing);
          });
        });
      });
    });
  }

  /** 显示技能树面板 */
  showSkillTreePanel(stats: PlayerStats, onClose: () => void): void {
    this.isPaused = true;
    this.scene.physics.world.pause();

    const { width, height } = this.scene.scale;
    this.skillTreeObjects = [];

    const bg = this.scene.add
      .rectangle(0, 0, width, height, 0x000000, 0.85)
      .setOrigin(0)
      .setDepth(100)
      .setScrollFactor(0);
    this.skillTreeObjects.push(bg);

    // 面板背景
    const panelW = Math.min(width - 40, 720);
    const panelH = Math.min(height - 40, 500);
    const panel = this.scene.add
      .rectangle(width / 2, height / 2, panelW, panelH, 0x1a1a2e, 0.98)
      .setStrokeStyle(2, 0x6a5acd)
      .setDepth(101)
      .setScrollFactor(0)
      .setOrigin(0.5);
    this.skillTreeObjects.push(panel);

    // 标题
    const title = this.scene.add
      .text(width / 2, height / 2 - panelH / 2 + 30, '技能树', {
        fontSize: '28px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(102)
      .setScrollFactor(0);
    this.skillTreeObjects.push(title);

    // 技能点
    const sp = this.skillTreeManager.getSkillPoints();
    const spText = this.scene.add
      .text(width / 2, height / 2 - panelH / 2 + 60, `可用技能点: ${sp}`, {
        fontSize: '18px',
        color: '#ffd700',
      })
      .setOrigin(0.5)
      .setDepth(102)
      .setScrollFactor(0);
    this.skillTreeObjects.push(spText);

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

      const pathTitle = this.scene.add
        .text(colX, startY, pathNames[path], {
          fontSize: '16px',
          color: '#' + pathColors[path].toString(16).padStart(6, '0'),
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(102)
        .setScrollFactor(0);
      this.skillTreeObjects.push(pathTitle);

      const nodes = this.skillTreeManager.getNodesByPath(path);
      nodes.forEach((node, tierIdx) => {
        const nodeY = startY + 30 + tierIdx * 65;
        const isAllocated = this.skillTreeManager.isAllocated(node.id);
        const canAlloc = this.skillTreeManager.canAllocate(node.id);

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
          .setScrollFactor(0)
          .setOrigin(0.5);
        this.skillTreeObjects.push(nodeBg);

        const nodeName = this.scene.add
          .text(colX, nodeY - 12, node.name, {
            fontSize: '13px',
            color: isAllocated ? '#ffffff' : '#ddccff',
            fontStyle: 'bold',
          })
          .setOrigin(0.5)
          .setDepth(103)
          .setScrollFactor(0);
        this.skillTreeObjects.push(nodeName);

        const nodeDesc = this.scene.add
          .text(colX, nodeY + 6, node.description, {
            fontSize: '11px',
            color: isAllocated ? '#ddccff' : '#888899',
          })
          .setOrigin(0.5)
          .setDepth(103)
          .setScrollFactor(0);
        this.skillTreeObjects.push(nodeDesc);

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
            this.closeSkillTreePanel();
            this.showSkillTreePanel(stats, onClose);
          });
        }

        // 连接线
        if (tierIdx < nodes.length - 1) {
          const line = this.scene.add
            .rectangle(colX, nodeY + 32, 2, 30, isAllocated ? pathColors[path] : 0x4a4a6e, 0.5)
            .setDepth(101)
            .setScrollFactor(0);
          this.skillTreeObjects.push(line);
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
      .setDepth(102)
      .setScrollFactor(0);
    this.skillTreeObjects.push(closeBtn);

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
    for (const obj of this.skillTreeObjects) {
      if (obj instanceof Phaser.GameObjects.Text || obj instanceof Phaser.GameObjects.Rectangle || obj instanceof Phaser.GameObjects.Image) {
        if (obj.input) obj.disableInteractive();
      }
      obj.destroy();
    }
    this.skillTreeObjects = [];
  }

  /** 关闭升级界面 */
  private closeUpgrade(): void {
    for (const obj of this.upgradeObjects) {
      if (obj instanceof Phaser.GameObjects.Text || obj instanceof Phaser.GameObjects.Rectangle || obj instanceof Phaser.GameObjects.Image) {
        if (obj.input) obj.disableInteractive();
      }
      obj.destroy();
    }
    this.upgradeObjects = [];
    this.isPaused = false;
    this.scene.physics.world.resume();
  }

  /** 选择祝福时的金色光波扩散特效 */
  private showSelectionEffect(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const wave = this.scene.add.graphics().setScrollFactor(0);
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

    for (let i = 0; i < 12; i++) {
      const particle = this.scene.add.graphics().setScrollFactor(0);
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
    const applied = this.skillTreeManager.getAppliedEffects(stats);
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
