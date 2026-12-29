import * as Phaser from 'phaser';
import { GearSystem, GEAR_RARITY_CONFIG, SLOT_NAMES } from '../systems/GearSystem';
import type { GearSlot, GearItem, GearRarity } from '../types';

// ============================================================
// 装备栏 UI 面板 — Graphics 占位渲染，显示装备槽位与背包
// ============================================================

/** 全部装备槽位（面板显示顺序） */
const PANEL_SLOTS: GearSlot[] = [
  'weapon',
  'robe',
  'accessory1',
  'accessory2',
  'sigil',
  'boots',
];

/** 槽位图标内尺寸 */
const SLOT_SIZE = 56;
/** 槽位间距 */
const SLOT_GAP = 8;
/** 背包条目高度 */
const INV_ITEM_HEIGHT = 40;
/** 背包条目间距 */
const INV_ITEM_GAP = 4;
/** 背包每页最大条目数 */
const INV_PAGE_SIZE = 8;

/**
 * 装备栏面板
 *
 * - 左侧：6 个装备槽位（weapon/robe/accessory1/accessory2/sigil/boots）
 * - 右侧：背包物品列表（可翻页）
 * - 点击背包物品 → 装备到对应槽位
 * - 点击已装备槽位 → 卸下
 * - 按 B 键切换显示/隐藏
 * - 所有图标用 Graphics 绘制，不同稀有度不同边框颜色
 */
export class EquipmentPanel {
  private scene: Phaser.Scene;
  private gearSystem: GearSystem;

  /** 面板根容器 */
  private container!: Phaser.GameObjects.Container;
  /** 面板背景 Graphics */
  private panelBg!: Phaser.GameObjects.Graphics;
  /** 面板标题文本 */
  private titleText!: Phaser.GameObjects.Text;
  /** 背包页码文本 */
  private pageText!: Phaser.GameObjects.Text;

  /** 槽位容器（每个槽位包含 Graphics + Text） */
  private slotGraphics: Phaser.GameObjects.Graphics[] = [];
  private slotLabels: Phaser.GameObjects.Text[] = [];
  private slotNames: Phaser.GameObjects.Text[] = [];
  /** 背包条目容器 */
  private invItemGraphics: Phaser.GameObjects.Graphics[] = [];
  private invItemTexts: Phaser.GameObjects.Text[] = [];

  /** 翻页按钮 */
  private prevBtn!: Phaser.GameObjects.Text;
  private nextBtn!: Phaser.GameObjects.Text;
  /** 关闭按钮 */
  private closeBtn!: Phaser.GameObjects.Text;

  /** 是否可见 */
  private visible = false;
  /** 当前背包页码 */
  private currentPage = 0;

  /** 槽位区域（用于点击检测，存坐标） */
  private slotHitAreas: { x: number; y: number; w: number; h: number; slot: GearSlot }[] = [];
  /** 背包条目区域（用于点击检测） */
  private invHitAreas: { x: number; y: number; w: number; h: number; item: GearItem }[] = [];

  /** 面板尺寸 */
  private panelWidth = 680;
  private panelHeight = 520;

  constructor(scene: Phaser.Scene, gearSystem: GearSystem) {
    this.scene = scene;
    this.gearSystem = gearSystem;
  }

  /** 创建面板 UI */
  create(): void {
    const { width, height } = this.scene.scale;

    this.container = this.scene.add.container(0, 0).setDepth(90).setScrollFactor(0).setVisible(false);

    // 半透明遮罩
    const overlay = this.scene.add
      .rectangle(0, 0, width, height, 0x000000, 0.5)
      .setOrigin(0)
      .setDepth(89)
      .setScrollFactor(0)
      .setVisible(false);
    overlay.setName('equipOverlay');
    this.container.add(overlay);

    // 面板背景
    this.panelBg = this.scene.add.graphics().setScrollFactor(0);
    this.container.add(this.panelBg);

    const panelX = (width - this.panelWidth) / 2;
    const panelY = (height - this.panelHeight) / 2;

    this.drawPanelBackground(panelX, panelY);

    // 标题
    this.titleText = this.scene.add
      .text(panelX + this.panelWidth / 2, panelY + 24, '装备栏', {
        fontSize: '22px',
        color: '#ddccff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.container.add(this.titleText);

    // 关闭按钮
    this.closeBtn = this.scene.add
      .text(panelX + this.panelWidth - 20, panelY + 24, '[X]', {
        fontSize: '18px',
        color: '#ff6666',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.hide());
    this.container.add(this.closeBtn);

    // 装备槽位区标题
    const slotsTitle = this.scene.add
      .text(panelX + 20, panelY + 56, '装备槽位', {
        fontSize: '14px',
        color: '#aaaaaa',
      })
      .setScrollFactor(0);
    this.container.add(slotsTitle);

    // 创建6个槽位
    this.createSlots(panelX, panelY + 80);

    // 背包区标题
    const invTitle = this.scene.add
      .text(panelX + 300, panelY + 56, '背包', {
        fontSize: '14px',
        color: '#aaaaaa',
      })
      .setScrollFactor(0);
    this.container.add(invTitle);

    // 创建背包列表区域
    this.createInventoryArea(panelX + 290, panelY + 80);

    // 翻页按钮
    this.prevBtn = this.scene.add
      .text(panelX + 300, panelY + this.panelHeight - 30, '< 上一页', {
        fontSize: '14px',
        color: '#8a7cf0',
      })
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    this.prevBtn.on('pointerdown', () => this.prevPage());
    this.container.add(this.prevBtn);

    this.nextBtn = this.scene.add
      .text(panelX + this.panelWidth - 120, panelY + this.panelHeight - 30, '下一页 >', {
        fontSize: '14px',
        color: '#8a7cf0',
      })
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    this.nextBtn.on('pointerdown', () => this.nextPage());
    this.container.add(this.nextBtn);

    // 页码
    this.pageText = this.scene.add
      .text(panelX + this.panelWidth / 2, panelY + this.panelHeight - 30, '1/1', {
        fontSize: '14px',
        color: '#888888',
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.container.add(this.pageText);

    // 监听装备掉落事件，自动刷新
    this.scene.events.on('gear_dropped', this.refresh, this);

    // 初始刷新
    this.refresh();
  }

  /** 绘制面板背景 */
  private drawPanelBackground(x: number, y: number): void {
    this.panelBg.clear();

    // 主面板背景
    this.panelBg.fillStyle(0x1a1a2e, 0.95);
    this.panelBg.fillRoundedRect(x, y, this.panelWidth, this.panelHeight, 12);

    // 边框
    this.panelBg.lineStyle(2, 0x6a5acd, 1);
    this.panelBg.strokeRoundedRect(x, y, this.panelWidth, this.panelHeight, 12);

    // 分隔线（槽位区 | 背包区）
    const dividerX = x + 280;
    this.panelBg.lineStyle(1, 0x444466, 0.8);
    this.panelBg.beginPath();
    this.panelBg.moveTo(dividerX, y + 50);
    this.panelBg.lineTo(dividerX, y + this.panelHeight - 20);
    this.panelBg.strokePath();
  }

  /** 创建6个装备槽位 */
  private createSlots(panelX: number, startY: number): void {
    this.slotGraphics = [];
    this.slotLabels = [];
    this.slotNames = [];
    this.slotHitAreas = [];

    const colCount = 2;
    for (let i = 0; i < PANEL_SLOTS.length; i++) {
      const slot = PANEL_SLOTS[i];
      const col = i % colCount;
      const row = Math.floor(i / colCount);
      const sx = panelX + 30 + col * (SLOT_SIZE + SLOT_GAP + 90);
      const sy = startY + row * (SLOT_SIZE + SLOT_GAP + 10);

      // 槽位背景 Graphics
      const gfx = this.scene.add.graphics().setScrollFactor(0);
      this.container.add(gfx);
      this.slotGraphics.push(gfx);

      // 槽位名称
      const nameText = this.scene.add
        .text(sx + SLOT_SIZE + 8, sy + 4, SLOT_NAMES[slot], {
          fontSize: '12px',
          color: '#aaaaaa',
        })
        .setScrollFactor(0);
      this.container.add(nameText);
      this.slotNames.push(nameText);

      // 槽位装备名称（装备后显示）
      const label = this.scene.add
        .text(sx + SLOT_SIZE + 8, sy + 20, '', {
          fontSize: '11px',
          color: '#dddddd',
          wordWrap: { width: 80 },
        })
        .setScrollFactor(0);
      this.container.add(label);
      this.slotLabels.push(label);

      // 记录点击区域
      this.slotHitAreas.push({ x: sx, y: sy, w: SLOT_SIZE, h: SLOT_SIZE, slot });

      // 设置交互区域
      const hitZone = this.scene.add
        .zone(sx + SLOT_SIZE / 2, sy + SLOT_SIZE / 2, SLOT_SIZE, SLOT_SIZE)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', () => this.onSlotClick(slot));
      this.container.add(hitZone);
    }
  }

  /** 创建背包列表区域 */
  private createInventoryArea(startX: number, startY: number): void {
    this.invItemGraphics = [];
    this.invItemTexts = [];
    this.invHitAreas = [];

    for (let i = 0; i < INV_PAGE_SIZE; i++) {
      const iy = startY + i * (INV_ITEM_HEIGHT + INV_ITEM_GAP);

      const gfx = this.scene.add.graphics().setScrollFactor(0);
      this.container.add(gfx);
      this.invItemGraphics.push(gfx);

      const text = this.scene.add
        .text(startX + 50, iy + 8, '', {
          fontSize: '12px',
          color: '#dddddd',
          wordWrap: { width: 280 },
        })
        .setScrollFactor(0);
      this.container.add(text);
      this.invItemTexts.push(text);

      // 交互区域
      const itemWidth = this.panelWidth - 310;
      const hitZone = this.scene.add
        .zone(startX + itemWidth / 2, iy + INV_ITEM_HEIGHT / 2, itemWidth, INV_ITEM_HEIGHT)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });
      this.container.add(hitZone);
    }
  }

  /** 刷新面板显示 */
  refresh(): void {
    this.drawSlots();
    this.drawInventory();
    this.updatePageInfo();
  }

  /** 绘制装备槽位 */
  private drawSlots(): void {
    const equipped = this.gearSystem.getEquipped();

    for (let i = 0; i < PANEL_SLOTS.length; i++) {
      const slot = PANEL_SLOTS[i];
      const gfx = this.slotGraphics[i];
      const label = this.slotLabels[i];
      const area = this.slotHitAreas[i];

      gfx.clear();

      const item = equipped[slot];

      if (item) {
        // 已装备 — 用稀有度颜色边框
        const rarityColor = GEAR_RARITY_CONFIG[item.rarity].color;
        this.drawGearIcon(gfx, area.x, area.y, SLOT_SIZE, item.rarity, rarityColor);

        // 显示装备名称
        label.setText(item.name);
        label.setColor('#' + rarityColor.toString(16).padStart(6, '0'));
      } else {
        // 空槽位 — 灰色虚框
        gfx.fillStyle(0x2a2a3e, 0.6);
        gfx.fillRoundedRect(area.x, area.y, SLOT_SIZE, SLOT_SIZE, 6);
        gfx.lineStyle(2, 0x444466, 0.8);
        gfx.strokeRoundedRect(area.x, area.y, SLOT_SIZE, SLOT_SIZE, 6);

        // 空标识
        gfx.fillStyle(0x555566, 0.5);
        gfx.fillCircle(area.x + SLOT_SIZE / 2, area.y + SLOT_SIZE / 2, 4);

        label.setText('— 空 —');
        label.setColor('#666677');
      }
    }
  }

  /** 绘制单个装备图标（Graphics 占位） */
  private drawGearIcon(
    gfx: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    size: number,
    rarity: GearRarity,
    color: number,
  ): void {
    const cx = x + size / 2;
    const cy = y + size / 2;

    // 背景填充
    gfx.fillStyle(0x222238, 0.9);
    gfx.fillRoundedRect(x, y, size, size, 6);

    // 根据槽位画不同形状（占位图标）
    gfx.fillStyle(color, 0.3);
    gfx.fillRoundedRect(x + 4, y + 4, size - 8, size - 8, 4);

    // 稀有度边框
    gfx.lineStyle(3, color, 1);
    gfx.strokeRoundedRect(x, y, size, size, 6);

    // 中心图标形状（根据稀有度区分）
    gfx.fillStyle(color, 0.8);
    const iconR = size * 0.22;
    switch (rarity) {
      case 'normal':
        // 圆形
        gfx.fillCircle(cx, cy, iconR);
        break;
      case 'magic':
        // 菱形
        gfx.beginPath();
        gfx.moveTo(cx, cy - iconR);
        gfx.lineTo(cx + iconR, cy);
        gfx.lineTo(cx, cy + iconR);
        gfx.lineTo(cx - iconR, cy);
        gfx.closePath();
        gfx.fillPath();
        break;
      case 'rare':
        // 六边形
        gfx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(a) * iconR;
          const py = cy + Math.sin(a) * iconR;
          if (i === 0) gfx.moveTo(px, py);
          else gfx.lineTo(px, py);
        }
        gfx.closePath();
        gfx.fillPath();
        break;
      case 'epic':
        // 五角星
        gfx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const r = i % 2 === 0 ? iconR : iconR * 0.5;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) gfx.moveTo(px, py);
          else gfx.lineTo(px, py);
        }
        gfx.closePath();
        gfx.fillPath();
        break;
      case 'legendary':
        // 双圆环 + 中心点
        gfx.fillStyle(color, 0.6);
        gfx.fillCircle(cx, cy, iconR * 1.2);
        gfx.fillStyle(0xffffff, 0.9);
        gfx.fillCircle(cx, cy, iconR * 0.7);
        gfx.fillStyle(color, 1);
        gfx.fillCircle(cx, cy, iconR * 0.3);
        break;
    }

    // 高光
    gfx.fillStyle(0xffffff, 0.2);
    gfx.fillCircle(cx - size * 0.15, cy - size * 0.15, size * 0.08);
  }

  /** 绘制背包列表 */
  private drawInventory(): void {
    const inventory = this.gearSystem.getInventory();
    this.invHitAreas = [];

    const { width, height } = this.scene.scale;
    const panelX = (width - this.panelWidth) / 2;
    const startY = panelX + 0; // not used directly

    const invStartX = panelX + 300;
    const invStartY = (height - this.panelHeight) / 2 + 80;

    // 清空所有条目
    for (let i = 0; i < INV_PAGE_SIZE; i++) {
      const gfx = this.invItemGraphics[i];
      const text = this.invItemTexts[i];
      gfx.clear();
      text.setText('');
    }

    // 计算当前页条目
    const startIdx = this.currentPage * INV_PAGE_SIZE;
    const endIdx = Math.min(startIdx + INV_PAGE_SIZE, inventory.length);

    for (let i = startIdx; i < endIdx; i++) {
      const item = inventory[i];
      const displayIdx = i - startIdx;
      const gfx = this.invItemGraphics[displayIdx];
      const text = this.invItemTexts[displayIdx];

      const iy = invStartY + displayIdx * (INV_ITEM_HEIGHT + INV_ITEM_GAP);
      const itemWidth = this.panelWidth - 310;

      const rarityColor = GEAR_RARITY_CONFIG[item.rarity].color;

      // 背景条
      gfx.fillStyle(0x222238, 0.8);
      gfx.fillRoundedRect(invStartX, iy, itemWidth, INV_ITEM_HEIGHT, 4);

      // 稀有度边框
      gfx.lineStyle(2, rarityColor, 0.8);
      gfx.strokeRoundedRect(invStartX, iy, itemWidth, INV_ITEM_HEIGHT, 4);

      // 左侧小图标方块
      this.drawGearIcon(gfx, invStartX + 4, iy + 4, INV_ITEM_HEIGHT - 8, item.rarity, rarityColor);

      // 文本：名称 + 槽位 + 词缀概要
      const affixSummary = item.affixes.map((a) => a.name).join(', ');
      const rarityName = GEAR_RARITY_CONFIG[item.rarity].name;
      const slotName = SLOT_NAMES[item.slot];
      text.setText(`${item.name}\n[${rarityName}·${slotName}] ${affixSummary}`);
      text.setColor('#' + rarityColor.toString(16).padStart(6, '0'));
      text.setPosition(invStartX + 46, iy + 4);

      // 记录点击区域
      this.invHitAreas.push({
        x: invStartX,
        y: iy,
        w: itemWidth,
        h: INV_ITEM_HEIGHT,
        item,
      });
    }

    // 重新绑定点击事件 — 使用 zone 的方式需要更新
    this.setupInventoryClickHandlers();
  }

  /** 设置背包条目点击处理 */
  private setupInventoryClickHandlers(): void {
    // 移除旧的事件监听器（通过查找所有 zone 并重新绑定）
    // 由于 zone 是在 createInventoryArea 中创建的，这里需要动态绑定当前页的物品
    const zones = this.container.list.filter(
      (obj) => obj instanceof Phaser.GameObjects.Zone,
    ) as Phaser.GameObjects.Zone[];

    // 背包条目 zone 从第6个开始（前6个是槽位 zone）
    for (let i = 0; i < INV_PAGE_SIZE; i++) {
      const zone = zones[6 + i];
      if (!zone) continue;

      zone.removeAllListeners('pointerdown');

      if (i < this.invHitAreas.length) {
        const item = this.invHitAreas[i].item;
        zone.on('pointerdown', () => this.onInventoryItemClick(item));
      }
    }
  }

  /** 点击装备槽位 — 卸下装备 */
  private onSlotClick(slot: GearSlot): void {
    const equipped = this.gearSystem.getEquipped();
    if (equipped[slot]) {
      this.gearSystem.unequip(slot);
      this.refresh();
    }
  }

  /** 点击背包物品 — 装备到对应槽位 */
  private onInventoryItemClick(item: GearItem): void {
    this.gearSystem.equip(item);
    this.refresh();
  }

  /** 上一页 */
  private prevPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.refresh();
    }
  }

  /** 下一页 */
  private nextPage(): void {
    const inventory = this.gearSystem.getInventory();
    const maxPage = Math.max(0, Math.ceil(inventory.length / INV_PAGE_SIZE) - 1);
    if (this.currentPage < maxPage) {
      this.currentPage++;
      this.refresh();
    }
  }

  /** 更新页码显示 */
  private updatePageInfo(): void {
    const inventory = this.gearSystem.getInventory();
    const maxPage = Math.max(0, Math.ceil(inventory.length / INV_PAGE_SIZE) - 1);
    this.pageText.setText(`${this.currentPage + 1}/${maxPage + 1}`);
  }

  /** 切换显示/隐藏 */
  toggle(): void {
    if (this.visible) {
      this.hide();
    } else {
      this.show();
    }
  }

  /** 显示面板 */
  show(): void {
    this.visible = true;
    this.container.setVisible(true);
    this.currentPage = 0;
    this.refresh();
  }

  /** 隐藏面板 */
  hide(): void {
    this.visible = false;
    this.container.setVisible(false);
  }

  /** 是否可见 */
  isVisible(): boolean {
    return this.visible;
  }

  /** 销毁 */
  destroy(): void {
    this.scene.events.off('gear_dropped', this.refresh, this);
    this.container.destroy(true);
  }
}
