import * as Phaser from 'phaser';
import { Player } from '../objects/Player';
import { Enemy } from '../objects/Enemy';
import { KeyboardMouse } from '../input/KeyboardMouse';
import { TouchJoystick } from '../input/TouchJoystick';
import { TiltSensor } from '../input/TiltSensor';
import { SpellSystem } from '../systems/SpellSystem';
import { BulletSystem } from '../systems/BulletSystem';
import { EnemySystem } from '../systems/EnemySystem';
import { WaveSystem } from '../systems/WaveSystem';
import { DropSystem } from '../systems/DropSystem';
import { UpgradeSystem } from '../systems/UpgradeSystem';
import { PowerUpSystem } from '../systems/PowerUpSystem';
import { HUDManager } from '../systems/HUDManager';
import { SaveManager } from '../systems/SaveManager';
import { SpatialHash } from '../utils/SpatialHash';
import { ELEMENT_ORDER, ELEMENTS } from '../config/elements';
import { SatelliteSystem } from '../objects/ElementSatellite';
import { ParticleSystem } from '../effects/ParticleSystem';
import { SpriteStateController } from '../objects/SpriteStateController';
import { GearSystem } from '../systems/GearSystem';
import { AbilitySystem } from '../systems/AbilitySystem';
import { CharacterSystem } from '../systems/CharacterSystem';
import { EquipmentPanel } from '../ui/EquipmentPanel';
import { getDifficultyConfig } from '../config/difficulty';
import type { DifficultyConfig } from '../config/difficulty';
import { BLESSINGS } from '../config/blessings';
import { BULLET_TYPE_ORDER } from '../config/bullet-types';
import type { BulletType } from '../config/bullet-types';
import { SKILL_TREE_DATA } from '../systems/SkillTree';
import { MathUtils } from '../utils/MathUtils';
import type { ElementType, DifficultyLevel } from '../types';

/**
 * 游戏主场景 — 核心游戏循环
 * Iter1~5 合并: 精灵视觉 + 卫星系统 + 粒子系统 + 装备/能力/技能/角色集成
 */
export class GameScene extends Phaser.Scene {
  private player!: Player;
  private keyboardMouse!: KeyboardMouse;
  private touchJoystick!: TouchJoystick;
  private tiltSensor!: TiltSensor;
  private spellSystem!: SpellSystem;
  private bulletSystem!: BulletSystem;
  private enemySystem!: EnemySystem;
  private waveSystem!: WaveSystem;
  private dropSystem!: DropSystem;
  private upgradeSystem!: UpgradeSystem;
  private powerUpSystem!: PowerUpSystem;
  private hudManager!: HUDManager;
  private spatialHash!: SpatialHash<Enemy>;
  private worldBounds!: Phaser.Geom.Rectangle;
  private isPaused = false;
  private isGameOver = false;
  private currentControlMode: 'keyboard' | 'touch' | 'tilt' = 'keyboard';
  private isMobile = false;
  private bgTile!: Phaser.GameObjects.TileSprite;
  private bgImage!: Phaser.GameObjects.Image;
  private autoCastTimer = 0;
  private worldWidth = 2400;
  private worldHeight = 1800;

  // Iter2: 卫星系统 + 粒子系统
  private satelliteSystem!: SatelliteSystem;
  private particleSystem!: ParticleSystem;

  // 精灵状态动效联动总控
  private spriteStateController!: SpriteStateController;

  // Iter4~5: 装备 + 能力 + 角色
  private gearSystem!: GearSystem;
  private abilitySystem!: AbilitySystem;
  private characterSystem!: CharacterSystem;
  private equipmentPanel!: EquipmentPanel;

  // 元素解锁状态
  private unlockedElements: Set<ElementType> = new Set(['fire']);

  // 子弹类型HUD显示
  private bulletTypeText!: Phaser.GameObjects.Text;

  // 死亡复活: 保留进度，不需重新开始
  private deathCount = 0;

  // 难度与场景数据
  private difficulty: DifficultyLevel = 'normal';
  private mapId: string = 'crystal_grassland';
  private loadSave = false;
  private difficultyConfig!: DifficultyConfig;

  // 自动切换子弹计时器
  private autoBulletTimer = 0;
  private autoBulletInterval = 15000; // 15秒

  // 自动复活倒计时
  private reviveCountdownTimer = 0;
  private reviveCountdownOverlay: Phaser.GameObjects.Container | null = null;

  // 满蓝/低血量触发冷却
  private fullManaCooldown = 0;
  private lowHpTriggered = false;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // ── 1. 接收场景数据 ──
    const data = this.scene.settings.data as { difficulty?: string; mapId?: string; loadSave?: boolean };
    this.difficulty = (data.difficulty || 'normal') as DifficultyLevel;
    this.mapId = data.mapId || 'crystal_grassland';
    this.loadSave = data.loadSave || false;
    this.difficultyConfig = getDifficultyConfig(this.difficulty);

    // 重置状态
    this.isPaused = false;
    this.isGameOver = false;
    this.autoCastTimer = 0;
    this.autoBulletTimer = 0;
    this.reviveCountdownTimer = 0;
    this.unlockedElements = new Set(['fire']);

    this.physics.world.resume();

    // 世界尺寸
    this.worldWidth = Math.max(width * 2, 2400);
    this.worldHeight = Math.max(height * 2, 1800);
    this.worldBounds = new Phaser.Geom.Rectangle(0, 0, this.worldWidth, this.worldHeight);
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);

    // 背景 — 优先使用贴图背景，回退到 tileSprite
    const mapBgKeys = [
      'map_crystal_grassland_bg', 'map_frost_tundra_bg', 'map_lava_abyss_bg',
      'map_lunar_crater_bg', 'map_pixel_wilderness_bg', 'map_rocky_canyon_bg',
      'map_scorching_desert_bg',
    ];
    // 根据波次选择地图 (每10波切换)
    const mapIndex = Math.floor((this.waveSystem?.wave ?? 1) / 10) % mapBgKeys.length;
    const bgKey = mapBgKeys[mapIndex];

    if (this.textures.exists(bgKey)) {
      // 使用贴图背景
      this.bgImage = this.add.image(this.worldWidth / 2, this.worldHeight / 2, bgKey);
      const scaleX = this.worldWidth / this.bgImage.width;
      const scaleY = this.worldHeight / this.bgImage.height;
      this.bgImage.setScale(scaleX, scaleY).setDepth(-1).setAlpha(0.6);
      // 背景瓦片层 (叠加效果)
      this.bgTile = this.add.tileSprite(0, 0, this.worldWidth, this.worldHeight, 'bg_tile').setOrigin(0).setAlpha(0.15).setDepth(-1);
    } else {
      // 回退: 使用纯 tileSprite
      this.bgTile = this.add.tileSprite(0, 0, this.worldWidth, this.worldHeight, 'bg_tile').setOrigin(0).setAlpha(0.3);
    }

    // 空间哈希
    this.spatialHash = new SpatialHash<Enemy>(64);

    // 创建玩家
    this.player = new Player(this, this.worldWidth / 2, this.worldHeight / 2);
    this.player.updateVisual();

    // ── 2. 应用难度参数到玩家 ──
    this.player.stats.maxHp += this.difficultyConfig.playerHpBonus;
    this.player.stats.hp = this.player.stats.maxHp;
    this.player.stats.manaRegen += this.difficultyConfig.playerManaRegenBonus;

    // 检测移动端
    this.isMobile = /Android|iPhone|iPad|iPod|Mobile|Tablet|OpenHarmony|HarmonyOS/i.test(navigator.userAgent);

    // 初始化输入
    this.initInput();

    // 初始化系统
    this.spellSystem = new SpellSystem(this, this.player, this.spatialHash);
    this.bulletSystem = new BulletSystem(this);
    this.spellSystem.setBulletSystem(this.bulletSystem);
    this.enemySystem = new EnemySystem(this, this.player, this.spatialHash);

    // Iter4: 装备系统 (需先于 DropSystem 创建)
    this.gearSystem = new GearSystem();

    this.dropSystem = new DropSystem(this, this.player, this.gearSystem);
    this.upgradeSystem = new UpgradeSystem(this);

    // ── 3. 应用难度参数到敌人系统 ──
    this.enemySystem.setDifficultyMultiplier(
      this.difficultyConfig.enemyHpMultiplier,
      this.difficultyConfig.enemyDamageMultiplier,
      this.difficultyConfig.enemySpeedMultiplier,
    );

    // ── 4. 应用难度参数到掉落系统 ──
    this.dropSystem.setDropRateMultiplier(this.difficultyConfig.dropRateMultiplier);
    this.dropSystem.setExpMultiplier(this.difficultyConfig.expMultiplier);

    // 道具效果系统 (需在 DropSystem 之后创建，监听 powerup_collected 事件)
    this.powerUpSystem = new PowerUpSystem(this, this.player, this.enemySystem);

    this.hudManager = new HUDManager(this, this.player);

    // Iter2: 卫星系统 + 粒子系统
    this.satelliteSystem = new SatelliteSystem(this);
    this.particleSystem = new ParticleSystem(this);

    // 精灵状态动效联动总控
    this.spriteStateController = new SpriteStateController(
      this,
      this.player,
      this.player.getMagicCircle(),
      this.satelliteSystem,
      this.particleSystem,
    );

    // Iter5: 能力系统
    this.abilitySystem = new AbilitySystem();

    // Iter1: 角色系统
    this.characterSystem = new CharacterSystem();

    // 初始卫星 (火元素)
    this.satelliteSystem.setActiveElements(['fire']);

    // 波次系统
    this.waveSystem = new WaveSystem(this, this.enemySystem);
    this.waveSystem.setCallbacks({
      onWaveStart: (wave) => {
        this.showWaveAnnouncement(`波次 ${wave}`);
        this.checkElementUnlock(wave);
        this.updateMapBackground(wave);
      },
      onWaveEnd: (wave) => {
        this.showWaveAnnouncement(`波次 ${wave} 完成！`);
      },
    });

    // 敌人死亡回调
    this.enemySystem.setDeathCallback((x, y, config) => {
      this.dropSystem.spawnFromEnemy(x, y);
      this.waveSystem.recordKill();

      // 死亡粒子爆发
      this.particleSystem.emitBurst(x, y, (config as any).color || 0xff4444, 8, 60);

      // Iter5: 能力核心掉落 (BOSS 25%, 精英 10%)
      const tier = (config as any).tier || 1;
      if (tier >= 2) {
        const dropChance = tier >= 3 ? 0.25 : 0.10;
        if (Math.random() < dropChance) {
          this.dropSystem.spawn('ability_core', x, y);
        }
      }
    });

    // 玩家受击回调 — 触发受击视觉联动
    this.enemySystem.setPlayerHitCallback(() => {
      this.spriteStateController.triggerEvent('hit');
    });

    // 升级回调
    this.events.on('player_leveled_up', () => {
      this.player.triggerLevelUpVisual();
      this.spriteStateController.triggerEvent('levelup');
      this.upgradeSystem.addSkillPoints(1);
      this.showUpgradeChoices();
    });

    // 时缓事件
    this.events.on('time_slow_activated', (_factor: number, duration: number) => {
      this.time.timeScale = 0.4;
      this.time.delayedCall(duration, () => {
        this.time.timeScale = 1;
      });
    });

    // 装备栏 UI 面板
    this.equipmentPanel = new EquipmentPanel(this, this.gearSystem);
    this.equipmentPanel.create();

    // B 键切换装备面板
    if (this.input.keyboard) {
      const bKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
      bKey.on('down', () => {
        this.equipmentPanel.toggle();
      });
    }

    // 装备掉落事件 — 可在此扩展通知/提示等逻辑
    this.events.on('gear_dropped', (_gear: unknown) => {
      // 装备已添加到背包，面板刷新在 EquipmentPanel 内部监听
    });

    // 能力核心拾取事件
    this.events.on('ability_core_collected', (_abilityId: string | undefined, _x: number, _y: number) => {
      // 可在此扩展能力核心拾取逻辑
    });

    // 相机
    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
    this.cameras.main.setZoom(1);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);

    // 子弹类型HUD显示 (固定在屏幕上)
    this.bulletTypeText = this.add
      .text(width / 2, height - 80, '子弹: 普通弹', {
        fontSize: '16px',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
        backgroundColor: '#00000088',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(50)
      .setScrollFactor(0);

    // 开始第一波
    this.waveSystem.startFirstWave();

    // ── 10. 存档载入 ──
    if (this.loadSave) {
      this.loadGameProgress();
    }

    // 加载设置
    const settings = SaveManager.getSettings();
    this.applySettings(settings);
  }

  /** 检查元素解锁 */
  private checkElementUnlock(wave: number): void {
    let newElements: ElementType[] = [];
    for (const el of ELEMENT_ORDER) {
      const config = ELEMENTS[el];
      if (config.unlockWave <= wave && !this.unlockedElements.has(el)) {
        this.unlockedElements.add(el);
        newElements.push(el);
      }
    }

    if (newElements.length > 0) {
      // 更新卫星系统
      const activeElements = [this.player.stats.currentElement, ...newElements].slice(0, 3);
      this.satelliteSystem.setActiveElements(activeElements);

      // 更新玩家解锁列表
      this.player.stats.unlockedElements = Array.from(this.unlockedElements);

      // 显示解锁提示
      const names = newElements.map((e) => ELEMENTS[e].name).join('、');
      this.showWaveAnnouncement(`解锁元素: ${names}`);
    }
  }

  /** 根据波次切换地图背景 */
  private updateMapBackground(wave: number): void {
    const mapBgKeys = [
      'map_crystal_grassland_bg', 'map_frost_tundra_bg', 'map_lava_abyss_bg',
      'map_lunar_crater_bg', 'map_pixel_wilderness_bg', 'map_rocky_canyon_bg',
      'map_scorching_desert_bg',
    ];
    const mapIndex = Math.floor((wave - 1) / 10) % mapBgKeys.length;
    const bgKey = mapBgKeys[mapIndex];

    if (this.textures.exists(bgKey)) {
      if (this.bgImage) {
        this.bgImage.setTexture(bgKey);
        const scaleX = this.worldWidth / this.bgImage.width;
        const scaleY = this.worldHeight / this.bgImage.height;
        this.bgImage.setScale(scaleX, scaleY);
      } else {
        this.bgImage = this.add.image(this.worldWidth / 2, this.worldHeight / 2, bgKey);
        const scaleX = this.worldWidth / this.bgImage.width;
        const scaleY = this.worldHeight / this.bgImage.height;
        this.bgImage.setScale(scaleX, scaleY).setDepth(-1).setAlpha(0.6);
      }
    }
  }

  /** 初始化输入 */
  private initInput(): void {
    if (this.isMobile) {
      this.tiltSensor = new TiltSensor();
      this.touchJoystick = new TouchJoystick(this);

      if (this.tiltSensor.isAvailable) {
        this.currentControlMode = 'tilt';
        this.showTiltPermissionPrompt();
      } else {
        this.currentControlMode = 'touch';
      }
    } else {
      this.keyboardMouse = new KeyboardMouse(this);
      this.currentControlMode = 'keyboard';

      this.keyboardMouse.setupScrollWheel((delta) => {
        this.cycleElement(delta);
      });

      this.keyboardMouse.setupPauseKey(() => {
        this.togglePause();
      });
    }
  }

  /** 显示重力权限请求提示 */
  private showTiltPermissionPrompt(): void {
    const { width, height } = this.scale;

    const overlay = this.add.container(0, 0);
    const bg = this.add.rectangle(0, 0, width, height, 0x000000, 0.85).setOrigin(0).setDepth(200);
    const panel = this.add.rectangle(width / 2, height / 2, 320, 220, 0x1a1a2e).setStrokeStyle(2, 0x6a5acd).setDepth(201);
    const title = this.add
      .text(width / 2, height / 2 - 70, '重力控制', {
        fontSize: '24px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(201);
    const desc = this.add
      .text(width / 2, height / 2 - 20, '水平端着手机，倾斜移动\n需要授权使用传感器', {
        fontSize: '14px',
        color: '#aaaaaa',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(201);

    const enableBtn = this.add
      .text(width / 2, height / 2 + 40, '启用重力控制', {
        fontSize: '18px',
        color: '#ffffff',
        backgroundColor: '#6a5acd',
        padding: { x: 20, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(201);

    const fallbackBtn = this.add
      .text(width / 2, height / 2 + 80, '使用触控摇杆', {
        fontSize: '14px',
        color: '#888888',
      })
      .setOrigin(0.5)
      .setDepth(201);

    overlay.add([bg, panel, title, desc, enableBtn, fallbackBtn]);

    enableBtn.setInteractive({ useHandCursor: true });
    enableBtn.on('pointerdown', async () => {
      const granted = await this.tiltSensor.requestPermission();
      if (granted) {
        overlay.destroy();
        this.tiltSensor.onUnavailable(() => {
          this.currentControlMode = 'touch';
          this.showFallbackNotice();
        });
        this.tiltSensor.calibrate();
        this.showCalibrationPrompt();
      } else {
        overlay.destroy();
        this.currentControlMode = 'touch';
      }
    });

    fallbackBtn.setInteractive({ useHandCursor: true });
    fallbackBtn.on('pointerdown', () => {
      overlay.destroy();
      this.currentControlMode = 'touch';
    });
  }

  private showFallbackNotice(): void {
    const { width, height } = this.scale;
    const notice = this.add
      .text(width / 2, height * 0.3, '重力传感器不可用\n已切换为触控摇杆', {
        fontSize: '16px',
        color: '#ff9800',
        align: 'center',
        backgroundColor: '#000000',
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(200);

    this.time.delayedCall(2500, () => notice.destroy());
  }

  private showCalibrationPrompt(): void {
    const { width, height } = this.scale;
    const text = this.add
      .text(width / 2, height / 2, '保持水平端姿\n校准中...', {
        fontSize: '20px',
        color: '#8a7cf0',
        align: 'center',
        backgroundColor: '#000000',
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setDepth(200);

    this.time.delayedCall(1500, () => {
      text.destroy();
    });
  }

  private showWaveAnnouncement(text: string): void {
    const { width, height } = this.scale;
    const announcement = this.add
      .text(width / 2, height * 0.3, text, {
        fontSize: '36px',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(50)
      .setAlpha(0)
      .setScrollFactor(0);

    this.tweens.add({
      targets: announcement,
      alpha: 1,
      duration: 300,
      yoyo: true,
      hold: 1000,
      onComplete: () => announcement.destroy(),
    });
  }

  /** 切换元素 */
  private cycleElement(direction: number): void {
    // 只在已解锁元素中切换
    const unlocked = ELEMENT_ORDER.filter((e) => this.unlockedElements.has(e));
    const currentIdx = unlocked.indexOf(this.player.stats.currentElement);
    let nextIdx = currentIdx + direction;
    if (nextIdx < 0) nextIdx = unlocked.length - 1;
    if (nextIdx >= unlocked.length) nextIdx = 0;
    const oldElement = this.player.stats.currentElement;
    const newElement = unlocked[nextIdx];
    this.player.switchElement(newElement);
    this.updateSatelliteElements();
    this.spriteStateController.triggerEvent('switch', { oldElement, newElement });
  }

  /** 切换到指定索引元素 */
  private switchToElement(index: number): void {
    const unlocked = ELEMENT_ORDER.filter((e) => this.unlockedElements.has(e));
    if (index >= 0 && index < unlocked.length) {
      const oldElement = this.player.stats.currentElement;
      const newElement = unlocked[index];
      if (oldElement !== newElement) {
        this.player.switchElement(newElement);
        this.updateSatelliteElements();
        this.spriteStateController.triggerEvent('switch', { oldElement, newElement });
      }
    }
  }

  /** 更新卫星元素 (当前元素 + 最近解锁的2个) */
  private updateSatelliteElements(): void {
    const unlocked = ELEMENT_ORDER.filter((e) => this.unlockedElements.has(e));
    const current = this.player.stats.currentElement;
    const others = unlocked.filter((e) => e !== current).slice(-2);
    const active = [current, ...others].slice(0, 3);
    this.satelliteSystem.setActiveElements(active);
  }

  private togglePause(): void {
    if (this.isGameOver) return;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.physics.world.pause();
      this.showPauseMenu();
    }
  }

  private showPauseMenu(): void {
    const { width, height } = this.scale;

    const overlay = this.add.container(0, 0).setDepth(100);
    overlay.setScrollFactor(0);
    const bg = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setDepth(100).setScrollFactor(0);
    overlay.add(bg);

    const title = this.add
      .text(width / 2, height * 0.3, '暂停', {
        fontSize: '36px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(title);

    const resumeBtn = this.add
      .text(width / 2, height * 0.45, '继续游戏', {
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#6a5acd',
        padding: { x: 30, y: 10 },
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(resumeBtn);

    const quitBtn = this.add
      .text(width / 2, height * 0.55, '返回主菜单', {
        fontSize: '18px',
        color: '#888888',
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(quitBtn);

    resumeBtn.setInteractive({ useHandCursor: true });
    resumeBtn.on('pointerdown', () => {
      overlay.destroy();
      this.isPaused = false;
      this.physics.world.resume();
    });

    quitBtn.setInteractive({ useHandCursor: true });
    quitBtn.on('pointerdown', () => {
      overlay.destroy();
      this.scene.stop();
      this.scene.start('MenuScene');
    });
  }

  private showUpgradeChoices(): void {
    // ── 5. 自动选择升级 ──
    if (this.difficultyConfig.autoSelectUpgrades) {
      // 自动随机选择一个祝福
      const blessings = MathUtils.shuffle(BLESSINGS);
      const blessing = blessings[0];
      this.upgradeSystem.applyBlessing(this.player.stats, blessing);

      // 自动分配技能点
      const stm = this.upgradeSystem.getSkillTreeManager();
      while (stm.getSkillPoints() > 0) {
        let allocated = false;
        for (const nodeId of Object.keys(SKILL_TREE_DATA)) {
          if (stm.canAllocate(nodeId)) {
            stm.allocate(nodeId);
            this.upgradeSystem.applySkillNodeEffects(this.player.stats);
            allocated = true;
            break;
          }
        }
        if (!allocated) break; // 没有可分配的节点，退出循环
      }

      // 显示全屏提示
      this.showAutoSelectEffect(`获得${blessing.name}！`);
      return;
    }

    this.upgradeSystem.showUpgradeChoices(this.player.stats, () => {
      // 祝福选择完成
    });
  }

  /**
   * ── 7. 全屏特效提示 ──
   * 全屏半透明闪光 + 大字提示(48px)从中心缩放出现 + 2秒后淡出消失 + 粒子效果
   */
  private showAutoSelectEffect(text: string): void {
    const { width, height } = this.scale;

    // 全屏半透明闪光
    const flash = this.add
      .rectangle(0, 0, width, height, 0xffffff, 0.3)
      .setOrigin(0)
      .setDepth(199)
      .setScrollFactor(0);

    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      ease: 'Quad.easeOut',
      onComplete: () => flash.destroy(),
    });

    // 大字提示 (48px) — 从中心缩放出现
    const bigText = this.add
      .text(width / 2, height / 2, text, {
        fontSize: '48px',
        color: '#ffd700',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(200)
      .setScrollFactor(0)
      .setScale(0);

    this.tweens.add({
      targets: bigText,
      scale: 1,
      duration: 300,
      ease: 'Back.easeOut',
      onComplete: () => {
        // 2秒后淡出消失
        this.tweens.add({
          targets: bigText,
          alpha: 0,
          y: height / 2 - 30,
          duration: 500,
          delay: 1500,
          ease: 'Quad.easeIn',
          onComplete: () => bigText.destroy(),
        });
      },
    });

    // 粒子效果 — 从中心向外扩散
    const particleCount = 16;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const speed = 120 + Math.random() * 80;
      const particle = this.add
        .circle(width / 2, height / 2, 4, 0xffd700, 0.9)
        .setDepth(201)
        .setScrollFactor(0);

      this.tweens.add({
        targets: particle,
        x: width / 2 + Math.cos(angle) * speed,
        y: height / 2 + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0.2,
        duration: 800,
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy(),
      });
    }
  }

  private gameOver(): void {
    this.isGameOver = true;
    this.physics.world.pause();
    this.deathCount++;

    // 停止 SpriteStateController
    this.spriteStateController.setActive(false);

    // 触发死亡视觉
    this.spriteStateController.triggerEvent('death');

    // 重置相机
    this.cameras.main.shake(0, 0);
    this.cameras.main.setZoom(1);

    // ── 9. 专家难度死亡掉落 ──
    if (this.difficultyConfig.dropItemsOnDeath) {
      this.dropItemsOnDeath();
    }

    // ── 8. 自动复活 ──
    if (this.difficultyConfig.autoRevive && this.difficultyConfig.reviveCountdown > 0) {
      this.showAutoReviveCountdown();
      return;
    }

    const { width, height } = this.scale;

    const overlay = this.add.container(0, 0).setDepth(100);
    overlay.setScrollFactor(0);
    const bg = this.add
      .rectangle(0, 0, width, height, 0x000000, 0.85)
      .setOrigin(0)
      .setDepth(100)
      .setScrollFactor(0);
    overlay.add(bg);

    const title = this.add
      .text(width / 2, height * 0.2, '你倒下了！', {
        fontSize: '42px',
        color: '#ff4466',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(title);

    const stats = this.add
      .text(
        width / 2,
        height * 0.33,
        `当前波次：${this.waveSystem.wave}\n等级：${this.player.stats.level}\n击杀数：${this.waveSystem.kills}\n死亡次数：${this.deathCount}`,
        {
          fontSize: '18px',
          color: '#ffffff',
          align: 'center',
        },
      )
      .setOrigin(0.5)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(stats);

    const hint = this.add
      .text(width / 2, height * 0.5, '你的装备和力量都会保留！', {
        fontSize: '16px',
        color: '#8a7cf0',
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(hint);

    // 复活按钮 — 保留所有进度，原地复活
    const reviveBtnBg = this.add
      .rectangle(width / 2, height * 0.62, 320, 70, 0x6a5acd, 0.9)
      .setStrokeStyle(3, 0x9a8aff)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(reviveBtnBg);

    const reviveBtn = this.add
      .text(width / 2, height * 0.62, '复活继续！', {
        fontSize: '32px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(102)
      .setScrollFactor(0);
    overlay.add(reviveBtn);

    // 返回主菜单按钮
    const menuBtnBg = this.add
      .rectangle(width / 2, height * 0.78, 200, 50, 0x333333, 0.8)
      .setStrokeStyle(2, 0x666666)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(menuBtnBg);

    const menuBtn = this.add
      .text(width / 2, height * 0.78, '返回主菜单', {
        fontSize: '20px',
        color: '#aaaaaa',
      })
      .setOrigin(0.5)
      .setDepth(102)
      .setScrollFactor(0);
    overlay.add(menuBtn);

    // 两个按钮都可点击
    reviveBtnBg.setInteractive({ useHandCursor: true });
    reviveBtn.setInteractive({ useHandCursor: true });
    const reviveAction = () => {
      overlay.destroy();

      // 复活: 恢复满血满蓝，保留所有进度
      this.player.revive();

      // 触发复活视觉
      this.spriteStateController.setActive(true);
      this.spriteStateController.triggerEvent('revive');

      // 清除附近敌人，给小朋友喘息空间
      this.enemySystem.clearNearbyEnemies(this.player.x, this.player.y, 200);

      // 恢复游戏
      this.isGameOver = false;
      this.physics.world.resume();
    };
    reviveBtnBg.on('pointerdown', reviveAction);
    reviveBtn.on('pointerdown', reviveAction);

    menuBtnBg.setInteractive({ useHandCursor: true });
    menuBtn.setInteractive({ useHandCursor: true });
    const menuAction = () => {
      overlay.destroy();
      this.scene.stop();
      this.scene.start('MenuScene');
    };
    menuBtnBg.on('pointerdown', menuAction);
    menuBtn.on('pointerdown', menuAction);
  }

  /**
   * ── 8. 自动复活倒计时 ──
   * 显示倒计时"X秒后自动复活..."，倒计时结束后自动复活
   * 倒计时期间敌人向地图边缘移动（不攻击玩家）
   */
  private showAutoReviveCountdown(): void {
    const { width, height } = this.scale;
    this.reviveCountdownTimer = this.difficultyConfig.reviveCountdown;

    // 让敌人退避（向远离玩家方向移动，不攻击）
    this.enemySystem.setRetreating(true);

    const overlay = this.add.container(0, 0).setDepth(100);
    overlay.setScrollFactor(0);
    this.reviveCountdownOverlay = overlay;

    const bg = this.add
      .rectangle(0, 0, width, height, 0x000000, 0.7)
      .setOrigin(0)
      .setDepth(100)
      .setScrollFactor(0);
    overlay.add(bg);

    const title = this.add
      .text(width / 2, height * 0.35, '你倒下了！', {
        fontSize: '36px',
        color: '#ff4466',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(title);

    const countdownText = this.add
      .text(width / 2, height * 0.5, '', {
        fontSize: '32px',
        color: '#ffd700',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(101)
      .setScrollFactor(0);
    overlay.add(countdownText);

    // 倒计时更新
    const updateCountdown = () => {
      if (this.reviveCountdownTimer <= 0) {
        // 倒计时结束，自动复活
        if (this.reviveCountdownOverlay) {
          this.reviveCountdownOverlay.destroy();
          this.reviveCountdownOverlay = null;
        }
        this.enemySystem.setRetreating(false);

        // 复活
        this.player.revive();
        this.spriteStateController.setActive(true);
        this.spriteStateController.triggerEvent('revive');
        this.enemySystem.clearNearbyEnemies(this.player.x, this.player.y, 200);
        this.isGameOver = false;
        this.physics.world.resume();
        return;
      }

      const seconds = Math.ceil(this.reviveCountdownTimer / 1000);
      countdownText.setText(`${seconds}秒后自动复活...`);

      this.time.delayedCall(100, updateCountdown);
    };

    // 不暂停物理世界，让敌人可以退避移动
    this.isGameOver = true;
    updateCountdown();
  }

  /**
   * ── 9. 专家难度死亡掉落 ──
   * 死亡时随机掉落1-2个背包中的装备到地上
   */
  private dropItemsOnDeath(): void {
    const inventory = this.gearSystem.getInventory();
    if (inventory.length === 0) return;

    const dropCount = Math.min(inventory.length, 1 + Math.floor(Math.random() * 2));
    const shuffled = MathUtils.shuffle(inventory);

    // 掉落物ID到稀有度的映射
    const rarityDropMap: Record<string, string> = {
      normal: 'gear_normal',
      magic: 'gear_magic',
      rare: 'gear_rare',
      epic: 'gear_epic',
      legendary: 'gear_legendary',
    };

    for (let i = 0; i < dropCount; i++) {
      const gear = shuffled[i];
      // 从背包中移除
      this.gearSystem.removeFromInventory(gear);

      // 在玩家附近随机位置掉落到地上
      const offsetX = (Math.random() - 0.5) * 100;
      const offsetY = (Math.random() - 0.5) * 100;
      const dropId = rarityDropMap[gear.rarity] || 'gear_normal';
      this.dropSystem.spawn(dropId, this.player.x + offsetX, this.player.y + offsetY);

      // 通过事件通知装备系统
      this.events.emit('gear_dropped', gear);
    }
  }

  /**
   * ── 10. 存档载入 ──
   * 读取 SaveManager.loadGameProgress()
   * 恢复: unlockedElements, inventory, abilities, skillTreeAllocated
   * 恢复: player.stats.level, skill points
   */
  private loadGameProgress(): void {
    const progress = SaveManager.loadGameProgress();
    if (!progress) return;

    // 恢复已解锁元素
    if (progress.unlockedElements && progress.unlockedElements.length > 0) {
      this.unlockedElements = new Set(progress.unlockedElements);
      this.player.stats.unlockedElements = Array.from(this.unlockedElements);

      // 更新卫星系统
      const activeElements = [this.player.stats.currentElement, ...Array.from(this.unlockedElements)].slice(0, 3);
      this.satelliteSystem.setActiveElements(activeElements);
    }

    // 恢复背包
    if (progress.inventory) {
      for (const gear of progress.inventory) {
        this.gearSystem.addToInventory(gear);
      }
    }

    // 恢复能力
    if (progress.acquiredAbilities) {
      this.player.stats.abilities = [];
      // 能力ID列表保存到 stats 中供后续使用
      this.player.stats.activeAbilities = progress.activeAbilities;
    }

    // 恢复技能树分配
    if (progress.skillTreeAllocated) {
      this.upgradeSystem.loadFromSave(progress.skillTreeAllocated, 0);
      // 重新应用技能树效果
      this.upgradeSystem.applySkillNodeEffects(this.player.stats);
    }

    // 恢复多角色存档中的等级信息
    if (progress.characters) {
      const charSave = progress.characters;
      const activeSlot = charSave.activeSlot;
      if (charSave.characters[activeSlot]) {
        this.player.stats.level = charSave.sharedLevel;
        this.player.stats.exp = charSave.sharedExp;
        this.player.stats.expToNext = Math.floor(50 * Math.pow(1.3, charSave.sharedLevel - 1));
        this.upgradeSystem.addSkillPoints(charSave.sharedSkillPoints);
      }
    }
  }

  private applySettings(settings: ReturnType<typeof SaveManager.getSettings>): void {
    if (this.tiltSensor) {
      this.tiltSensor.setParams({
        sensitivity: settings.tiltSensitivity,
        deadzone: settings.tiltDeadzone,
        yInvert: settings.tiltYInvert,
      });
    }
  }

  /** 主更新循环 */
  update(_time: number, delta: number): void {
    if (this.isPaused) return;

    // 自动复活倒计时期间仍需更新（敌人退避等）
    if (this.isGameOver) {
      if (this.reviveCountdownTimer > 0) {
        this.reviveCountdownTimer -= delta;
        // 更新背景
        this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.5;
        this.bgTile.tilePositionY = this.cameras.main.scrollY * 0.5;
        // 更新敌人系统（退避模式）
        this.enemySystem.update(delta);
        // 更新粒子系统
        this.particleSystem.update(
          delta,
          this.satelliteSystem.getVisibleSatellites(),
          this.player.x,
          this.player.y,
          ELEMENTS[this.player.stats.currentElement].color,
        );
        return;
      }
      return;
    }
    if (this.upgradeSystem.isUpgradePaused) return;

    // ── 6. 自动切换子弹类型 ──
    if (this.difficultyConfig.autoSelectBullets) {
      this.autoBulletTimer += delta;
      if (this.autoBulletTimer >= this.autoBulletInterval) {
        this.autoBulletTimer = 0;
        // 随机选择一个不同于当前的子弹类型
        const otherTypes = BULLET_TYPE_ORDER.filter((t) => t !== this.bulletSystem.getBulletType());
        if (otherTypes.length > 0) {
          const newType = otherTypes[Math.floor(Math.random() * otherTypes.length)] as BulletType;
          this.bulletSystem.setBulletType(newType);
          const config = this.bulletSystem.getBulletTypeConfig();
          this.showAutoSelectEffect(`子弹切换：${config.name}！`);
        }
      }
    }

    // 更新背景
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.5;
    this.bgTile.tilePositionY = this.cameras.main.scrollY * 0.5;

    // 处理输入
    this.handleInput(delta);

    // 更新玩家
    this.player.update(delta);

    // 更新精灵状态动效联动总控 (低血量脉冲等持续效果)
    this.spriteStateController.update(delta);

    // 更新卫星系统
    this.satelliteSystem.update(delta, this.player.x, this.player.y);

    // 更新粒子系统 (卫星拖尾 + 环境粒子)
    this.particleSystem.update(
      delta,
      this.satelliteSystem.getVisibleSatellites(),
      this.player.x,
      this.player.y,
      ELEMENTS[this.player.stats.currentElement].color,
    );

    // 更新波次
    this.waveSystem.update(delta);

    // 更新敌人系统
    this.enemySystem.update(delta);

    // 更新法术系统
    this.spellSystem.update(delta, this.worldBounds, this.enemySystem.getEnemies());

    // 更新子弹系统（处理TAB键切换）
    this.bulletSystem.update(delta);

    // 更新子弹类型HUD显示
    this.updateBulletTypeHUD();

    // 更新掉落系统
    this.dropSystem.update(delta);
    this.dropSystem.updateTimeSlow(delta);

    // 更新道具效果系统
    this.powerUpSystem.update(delta);

    // Iter5: 更新能力系统冷却
    this.abilitySystem.updateCooldowns(delta);

    // Iter5: 被动能力 — 生命再生
    this.applyPassiveAbilities(delta);

    // 更新 HUD
    this.hudManager.update(this.waveSystem.wave, this.waveSystem.kills, this.waveSystem.getRemainingTime());

    // 检查满蓝 — 触发满蓝视觉 (5秒冷却，避免每帧触发)
    if (this.player.stats.mana >= this.player.stats.maxMana) {
      if (this.fullManaCooldown <= 0) {
        this.spriteStateController.triggerEvent('fullmana');
        this.fullManaCooldown = 5000;
      }
    } else {
      this.fullManaCooldown = 0; // 蓝量下降后立即重置冷却
    }

    // 检查低血量 — 触发低血量持续视觉（只触发一次）
    const hpRatio = this.player.stats.hp / this.player.stats.maxHp;
    if (hpRatio < 0.3 && hpRatio > 0 && !this.lowHpTriggered) {
      this.spriteStateController.triggerEvent('lowhp');
      this.lowHpTriggered = true;
    } else if (hpRatio >= 0.3 && this.lowHpTriggered) {
      this.lowHpTriggered = false;
    }

    // 满蓝冷却倒计时
    if (this.fullManaCooldown > 0) {
      this.fullManaCooldown -= delta;
    }

    // 检查游戏结束
    if (this.player.stats.hp <= 0 && !this.isGameOver) {
      this.spriteStateController.triggerEvent('death');
      this.gameOver();
    }
  }

  /** 应用被动能力效果 */
  private applyPassiveAbilities(delta: number): void {
    const passiveStats = this.abilitySystem.getPassiveStats();

    // 生命再生
    if (passiveStats['hpRegen']) {
      this.player.heal(passiveStats['hpRegen'] * (delta / 1000));
    }
  }

  /** 更新子弹类型HUD显示 */
  private updateBulletTypeHUD(): void {
    if (!this.bulletTypeText) return;
    const config = this.bulletSystem.getBulletTypeConfig();
    const colorHex = '#' + config.color.toString(16).padStart(6, '0');
    const bulletTypeStr = `子弹: ${config.name} [TAB切换]`;
    if (this.bulletTypeText.text !== bulletTypeStr) {
      this.bulletTypeText.setText(bulletTypeStr);
      this.bulletTypeText.setColor(colorHex);
    }
  }

  /** 处理输入 */
  private handleInput(_delta: number): void {
    let moveX = 0;
    let moveY = 0;
    let aimAngle: number | null = null;
    let isFiring = false;
    let elementSwitch: number | null = null;

    if (this.currentControlMode === 'keyboard' && this.keyboardMouse) {
      this.keyboardMouse.update();
      const move = this.keyboardMouse.getMoveVector();
      moveX = move.x;
      moveY = move.y;
      aimAngle = this.keyboardMouse.getAimAngle(this.player.x, this.player.y);
      isFiring = this.keyboardMouse.isShooting();
      elementSwitch = this.keyboardMouse.checkElementSwitch();

      if (elementSwitch !== null) {
        this.switchToElement(elementSwitch);
      }
    } else if (this.currentControlMode === 'touch' && this.touchJoystick) {
      this.touchJoystick.update();
      const move = this.touchJoystick.getMoveVector();
      moveX = move.x;
      moveY = move.y;
      aimAngle = this.touchJoystick.getAimAngle(this.player.x, this.player.y);
      isFiring = this.touchJoystick.isShooting();
    } else if (this.currentControlMode === 'tilt' && this.tiltSensor) {
      const move = this.tiltSensor.getMoveVector();
      moveX = move.x;
      moveY = move.y;
      aimAngle = null;
      isFiring = true;
    }

    // 应用移动
    this.player.setVelocity(moveX * this.player.stats.moveSpeed, moveY * this.player.stats.moveSpeed);

    // 触发移动视觉联动
    this.spriteStateController.triggerEvent('move', {
      vx: moveX * this.player.stats.moveSpeed,
      vy: moveY * this.player.stats.moveSpeed,
    });

    // 处理施法
    if (isFiring) {
      if (aimAngle === null) {
        const nearest = this.enemySystem.getNearestEnemy(this.player.x, this.player.y, 600);
        if (nearest) {
          aimAngle = Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x);
        }
      }

      if (aimAngle !== null) {
        const casted = this.spellSystem.cast(aimAngle);
        if (casted) {
          this.spriteStateController.triggerEvent('cast');
        }
      }
    }
  }

  /** 场景关闭时清理 */
  shutdown(): void {
    if (this.spriteStateController) this.spriteStateController.dispose();
    if (this.spellSystem) this.spellSystem.destroy();
    if (this.bulletSystem) this.bulletSystem.destroy();
    if (this.enemySystem) this.enemySystem.destroy();
    if (this.dropSystem) this.dropSystem.destroy();
    if (this.powerUpSystem) this.powerUpSystem.destroy();
    if (this.hudManager) this.hudManager.destroy();
    if (this.satelliteSystem) this.satelliteSystem.destroy();
    if (this.particleSystem) this.particleSystem.destroy();
    if (this.equipmentPanel) this.equipmentPanel.destroy();
    if (this.tiltSensor) this.tiltSensor.stopListening();
    if (this.player) this.player.destroy();
  }
}
