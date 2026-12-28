import * as Phaser from 'phaser';
import { Player } from '../objects/Player';
import { Enemy } from '../objects/Enemy';
import { KeyboardMouse } from '../input/KeyboardMouse';
import { TouchJoystick } from '../input/TouchJoystick';
import { TiltSensor } from '../input/TiltSensor';
import { SpellSystem } from '../systems/SpellSystem';
import { EnemySystem } from '../systems/EnemySystem';
import { WaveSystem } from '../systems/WaveSystem';
import { DropSystem } from '../systems/DropSystem';
import { UpgradeSystem } from '../systems/UpgradeSystem';
import { HUDManager } from '../systems/HUDManager';
import { SaveManager } from '../systems/SaveManager';
import { SpatialHash } from '../utils/SpatialHash';
import { ELEMENT_ORDER } from '../config/elements';

/**
 * 游戏主场景 — 核心游戏循环
 */
export class GameScene extends Phaser.Scene {
  private player!: Player;
  private keyboardMouse!: KeyboardMouse;
  private touchJoystick!: TouchJoystick;
  private tiltSensor!: TiltSensor;
  private spellSystem!: SpellSystem;
  private enemySystem!: EnemySystem;
  private waveSystem!: WaveSystem;
  private dropSystem!: DropSystem;
  private upgradeSystem!: UpgradeSystem;
  private hudManager!: HUDManager;
  private spatialHash!: SpatialHash<Enemy>;
  private worldBounds!: Phaser.Geom.Rectangle;
  private isPaused = false;
  private isGameOver = false;
  private currentControlMode: 'keyboard' | 'touch' | 'tilt' = 'keyboard';
  private isMobile = false;
  private bgTile!: Phaser.GameObjects.TileSprite;
  private autoCastTimer = 0;
  private worldWidth = 2400;
  private worldHeight = 1800;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    // 重置状态标志（scene.restart 不会重新实例化类，需要手动重置）
    this.isPaused = false;
    this.isGameOver = false;
    this.autoCastTimer = 0;

    // 确保物理世界处于运行状态
    this.physics.world.resume();

    // 世界尺寸大于屏幕，实现摄像机边界滚动
    this.worldWidth = Math.max(width * 2, 2400);
    this.worldHeight = Math.max(height * 2, 1800);

    // 世界边界
    this.worldBounds = new Phaser.Geom.Rectangle(0, 0, this.worldWidth, this.worldHeight);
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);

    // 背景铺满整个世界
    this.bgTile = this.add.tileSprite(0, 0, this.worldWidth, this.worldHeight, 'bg_tile').setOrigin(0).setAlpha(0.3);

    // 空间哈希
    this.spatialHash = new SpatialHash<Enemy>(64);

    // 创建玩家
    this.player = new Player(this, this.worldWidth / 2, this.worldHeight / 2);
    this.player.updateVisual();

    // 检测移动端
    this.isMobile = /Android|iPhone|iPad|iPod|Mobile|Tablet|OpenHarmony|HarmonyOS/i.test(navigator.userAgent);

    // 初始化输入
    this.initInput();

    // 初始化系统
    this.spellSystem = new SpellSystem(this, this.player, this.spatialHash);
    this.enemySystem = new EnemySystem(this, this.player, this.spatialHash);
    this.dropSystem = new DropSystem(this, this.player);
    this.upgradeSystem = new UpgradeSystem(this);
    this.hudManager = new HUDManager(this, this.player);

    // 波次系统
    this.waveSystem = new WaveSystem(this, this.enemySystem);
    this.waveSystem.setCallbacks({
      onWaveStart: (wave) => {
        this.showWaveAnnouncement(`波次 ${wave}`);
      },
      onWaveEnd: (wave) => {
        this.showWaveAnnouncement(`波次 ${wave} 完成！`);
      },
    });

    // 敌人死亡回调
    this.enemySystem.setDeathCallback((x, y, _config) => {
      this.dropSystem.spawnFromEnemy(x, y);
      this.waveSystem.recordKill();
    });

    // 升级回调
    this.events.on('player_leveled_up', () => {
      this.showUpgradeChoices();
    });

    // 时缓事件
    this.events.on('time_slow_activated', (_factor: number, duration: number) => {
      this.time.timeScale = 0.4;
      this.time.delayedCall(duration, () => {
        this.time.timeScale = 1;
      });
    });

    // 相机跟随玩家，设置边界确保不显示地图外区域
    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1);
    this.cameras.main.setZoom(1);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);

    // 开始第一波
    this.waveSystem.startFirstWave();

    // 加载设置
    const settings = SaveManager.getSettings();
    this.applySettings(settings);
  }

  /** 初始化输入 */
  private initInput(): void {
    if (this.isMobile) {
      // 移动端：尝试重力控制，fallback 到触控
      this.tiltSensor = new TiltSensor();
      this.touchJoystick = new TouchJoystick(this);

      if (this.tiltSensor.isAvailable) {
        this.currentControlMode = 'tilt';
        // 需要用户交互才能请求权限，先显示提示
        this.showTiltPermissionPrompt();
      } else {
        this.currentControlMode = 'touch';
      }
    } else {
      // 桌面端：键盘鼠标
      this.keyboardMouse = new KeyboardMouse(this);
      this.currentControlMode = 'keyboard';

      // 滚轮切换元素
      this.keyboardMouse.setupScrollWheel((delta) => {
        this.cycleElement(delta);
      });

      // 暂停键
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
        // 设置超时回退：如果2秒内没收到传感器数据，自动切换到触控摇杆
        this.tiltSensor.onUnavailable(() => {
          console.warn('[GameScene] 重力传感器不可用，回退到触控摇杆');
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

  /** 显示传感器不可用提示 */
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

  /** 显示校准提示 */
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

  /** 显示波次公告 */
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
    const currentIdx = ELEMENT_ORDER.indexOf(this.player.stats.currentElement);
    let nextIdx = currentIdx + direction;
    if (nextIdx < 0) nextIdx = ELEMENT_ORDER.length - 1;
    if (nextIdx >= ELEMENT_ORDER.length) nextIdx = 0;
    this.player.switchElement(ELEMENT_ORDER[nextIdx]);
  }

  /** 切换到指定索引元素 */
  private switchToElement(index: number): void {
    if (index >= 0 && index < ELEMENT_ORDER.length) {
      this.player.switchElement(ELEMENT_ORDER[index]);
    }
  }

  /** 切换暂停 */
  private togglePause(): void {
    if (this.isGameOver) return;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      // 只暂停物理世界，不暂停场景，否则暂停菜单按钮无法点击
      this.physics.world.pause();
      this.showPauseMenu();
    }
  }

  /** 显示暂停菜单 */
  private showPauseMenu(): void {
    const { width, height } = this.scale;

    const overlay = this.add.container(0, 0).setDepth(100);
    const bg = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0).setDepth(100);
    overlay.add(bg);

    const title = this.add
      .text(width / 2, height * 0.3, '暂停', {
        fontSize: '36px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(101);
    overlay.add(title);

    const resumeBtn = this.add
      .text(width / 2, height * 0.45, '继续游戏', {
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#6a5acd',
        padding: { x: 30, y: 10 },
      })
      .setOrigin(0.5)
      .setDepth(101);
    overlay.add(resumeBtn);

    const quitBtn = this.add
      .text(width / 2, height * 0.55, '返回主菜单', {
        fontSize: '18px',
        color: '#888888',
      })
      .setOrigin(0.5)
      .setDepth(101);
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

  /** 显示升级选择 */
  private showUpgradeChoices(): void {
    this.upgradeSystem.showUpgradeChoices(this.player.stats, () => {
      // 祝福选择完成
    });
  }

  /** 游戏结束 */
  private gameOver(): void {
    this.isGameOver = true;
    // 只暂停物理世界，不暂停场景，否则按钮无法点击
    this.physics.world.pause();

    const { width, height } = this.scale;

    const overlay = this.add.container(0, 0).setDepth(100);
    const bg = this.add.rectangle(0, 0, width, height, 0x000000, 0.8).setOrigin(0).setDepth(100);
    overlay.add(bg);

    const title = this.add
      .text(width / 2, height * 0.25, '游戏结束', {
        fontSize: '48px',
        color: '#ff4466',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(101);
    overlay.add(title);

    const stats = this.add
      .text(
        width / 2,
        height * 0.4,
        `生存波次：${this.waveSystem.wave}\n击杀数：${this.waveSystem.kills}\n等级：${this.player.stats.level}`,
        {
          fontSize: '20px',
          color: '#ffffff',
          align: 'center',
        },
      )
      .setOrigin(0.5)
      .setDepth(101);
    overlay.add(stats);

    // 保存最高分
    SaveManager.updateHighScore(this.waveSystem.wave, this.waveSystem.kills);

    const highScore = SaveManager.getHighScore();
    const hsText = this.add
      .text(width / 2, height * 0.55, `最高波次：${highScore.maxWave}  最高击杀：${highScore.maxKills}`, {
        fontSize: '16px',
        color: '#8a7cf0',
      })
      .setOrigin(0.5)
      .setDepth(101);
    overlay.add(hsText);

    const restartBtn = this.add
      .text(width / 2, height * 0.68, '重新开始', {
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#6a5acd',
        padding: { x: 30, y: 10 },
      })
      .setOrigin(0.5)
      .setDepth(101);
    overlay.add(restartBtn);

    const menuBtn = this.add
      .text(width / 2, height * 0.78, '返回主菜单', {
        fontSize: '18px',
        color: '#888888',
      })
      .setOrigin(0.5)
      .setDepth(101);
    overlay.add(menuBtn);

    restartBtn.setInteractive({ useHandCursor: true });
    restartBtn.on('pointerdown', () => {
      this.scene.restart();
    });

    menuBtn.setInteractive({ useHandCursor: true });
    menuBtn.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });
  }

  /** 应用设置 */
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
    if (this.isPaused || this.isGameOver) return;
    // 升级面板打开时跳过游戏更新（但输入仍可用以点击卡片）
    if (this.upgradeSystem.isUpgradePaused) return;

    // 更新背景平铺
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.5;
    this.bgTile.tilePositionY = this.cameras.main.scrollY * 0.5;

    // 处理输入
    this.handleInput(delta);

    // 更新玩家
    this.player.update(delta);

    // 更新波次
    this.waveSystem.update(delta);

    // 更新敌人系统（含空间哈希重建）
    this.enemySystem.update(delta);

    // 更新法术系统（弹道 + 碰撞）
    this.spellSystem.update(delta, this.worldBounds, this.enemySystem.getEnemies());

    // 更新掉落系统
    this.dropSystem.update(delta);
    this.dropSystem.updateTimeSlow(delta);

    // 更新 HUD
    this.hudManager.update(this.waveSystem.wave, this.waveSystem.kills, this.waveSystem.getRemainingTime());

    // 检查游戏结束
    if (this.player.stats.hp <= 0 && !this.isGameOver) {
      this.gameOver();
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
      // 重力模式自动瞄准最近敌人
      aimAngle = null;
      // 自动施法
      isFiring = true;
    }

    // 应用移动
    this.player.setVelocity(moveX * this.player.stats.moveSpeed, moveY * this.player.stats.moveSpeed);

    // 处理施法
    if (isFiring) {
      if (aimAngle === null) {
        // 自动瞄准最近敌人
        const nearest = this.enemySystem.getNearestEnemy(this.player.x, this.player.y, 600);
        if (nearest) {
          aimAngle = Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x);
        }
      }

      if (aimAngle !== null) {
        this.spellSystem.cast(aimAngle);
      }
    }

    // 移动端元素切换按钮（后续添加）
  }

  /** 场景关闭时清理 */
  shutdown(): void {
    if (this.spellSystem) this.spellSystem.destroy();
    if (this.enemySystem) this.enemySystem.destroy();
    if (this.dropSystem) this.dropSystem.destroy();
    if (this.hudManager) this.hudManager.destroy();
    if (this.tiltSensor) this.tiltSensor.stopListening();
    if (this.player) this.player.destroy();
  }
}
