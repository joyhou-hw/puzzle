import * as Phaser from 'phaser';

/**
 * 场景天气特效系统
 * 在游戏画面上叠加风、雨、雪、雷、雾、黑夜等动态天气效果
 * 每隔一段时间随机切换天气，或根据波次切换
 */
export class WeatherSystem {
  private scene: Phaser.Scene;
  private currentWeather: WeatherType = 'clear';
  private weatherContainer: Phaser.GameObjects.Container;
  private particles: Phaser.GameObjects.Graphics[] = [];
  private lightningFlash: Phaser.GameObjects.Rectangle | null = null;
  private fogOverlay: Phaser.GameObjects.Rectangle | null = null;
  private darknessOverlay: Phaser.GameObjects.Rectangle | null = null;
  private weatherTimer = 0;
  private weatherInterval = 30000; // 30秒切换一次天气
  private lightningTimer = 0;
  private isPaused = false;

  // 天气类型
  readonly weatherTypes: WeatherType[] = ['clear', 'rain', 'snow', 'fog', 'darkness', 'wind'];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.weatherContainer = scene.add.container(0, 0);
    this.weatherContainer.setDepth(90);
    this.weatherContainer.setScrollFactor(0);
  }

  /**
   * 设置当前天气
   */
  setWeather(weather: WeatherType): void {
    if (this.currentWeather === weather) return;
    this.clearWeather();
    this.currentWeather = weather;

    switch (weather) {
      case 'rain':
        this.startRain();
        break;
      case 'snow':
        this.startSnow();
        break;
      case 'fog':
        this.startFog();
        break;
      case 'darkness':
        this.startDarkness();
        break;
      case 'wind':
        this.startWind();
        break;
      case 'thunder':
        this.startThunder();
        break;
      case 'clear':
      default:
        break;
    }
  }

  /**
   * 随机选择天气
   */
  randomWeather(): void {
    const types = this.weatherTypes.filter(w => w !== this.currentWeather);
    const next = types[Math.floor(Math.random() * types.length)];
    this.setWeather(next);
  }

  /**
   * 更新天气系统
   */
  update(delta: number): void {
    if (this.isPaused) return;

    this.weatherTimer += delta;
    if (this.weatherTimer >= this.weatherInterval) {
      this.weatherTimer = 0;
      this.randomWeather();
    }

    // 更新天气粒子
    this.updateWeatherParticles(delta);

    // 雷暴随机闪电
    if (this.currentWeather === 'thunder') {
      this.lightningTimer -= delta;
      if (this.lightningTimer <= 0) {
        this.triggerLightning();
        this.lightningTimer = 2000 + Math.random() * 4000;
      }
    }
  }

  /**
   * 更新天气粒子动画
   */
  private updateWeatherParticles(delta: number): void {
    const dt = delta / 1000;
    const { width, height } = this.scene.scale;
    const cameraScrollX = this.scene.cameras.main.scrollX;
    const cameraScrollY = this.scene.cameras.main.scrollY;

    for (const p of this.particles) {
      const data = p.getData('weather') as WeatherParticleData | null;
      if (!data) continue;

      // 移动粒子
      p.x += data.vx * dt;
      p.y += data.vy * dt;

      // 风的影响
      if (data.wind) {
        p.x += data.wind * dt;
      }

      // 旋转（雪片等）
      if (data.rotationSpeed) {
        p.rotation += data.rotationSpeed * dt;
      }

      // 超出屏幕则重置到顶部
      if (p.y > cameraScrollY + height + 20) {
        p.y = cameraScrollY - 20;
        p.x = cameraScrollX + Math.random() * width;
      }
      if (p.x > cameraScrollX + width + 20) {
        p.x = cameraScrollX - 20;
      }
      if (p.x < cameraScrollX - 20) {
        p.x = cameraScrollX + width + 20;
      }
    }
  }

  /**
   * 清除当前天气效果
   */
  private clearWeather(): void {
    for (const p of this.particles) {
      p.destroy();
    }
    this.particles = [];

    if (this.lightningFlash) {
      this.lightningFlash.destroy();
      this.lightningFlash = null;
    }
    if (this.fogOverlay) {
      this.fogOverlay.destroy();
      this.fogOverlay = null;
    }
    if (this.darknessOverlay) {
      this.darknessOverlay.destroy();
      this.darknessOverlay = null;
    }
  }

  /**
   * 开始下雨
   */
  private startRain(): void {
    const { width, height } = this.scene.scale;
    const cameraScrollX = this.scene.cameras.main.scrollX;
    const cameraScrollY = this.scene.cameras.main.scrollY;
    const count = 80;

    for (let i = 0; i < count; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(91);
      g.fillStyle(0x88aaff, 0.4);
      g.fillRect(-1, -8, 2, 12);
      g.lineStyle(1, 0x88aaff, 0.5);
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(2, 4);
      g.strokePath();

      g.x = cameraScrollX + Math.random() * width;
      g.y = cameraScrollY + Math.random() * height;

      const data: WeatherParticleData = {
        vx: 20 + Math.random() * 30,
        vy: 400 + Math.random() * 200,
        wind: -30,
      };
      g.setData('weather', data);
      this.particles.push(g);
    }
  }

  /**
   * 开始下雪
   */
  private startSnow(): void {
    const { width, height } = this.scene.scale;
    const cameraScrollX = this.scene.cameras.main.scrollX;
    const cameraScrollY = this.scene.cameras.main.scrollY;
    const count = 60;

    for (let i = 0; i < count; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(91);
      const size = 2 + Math.random() * 4;
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(0, 0, size);
      g.fillStyle(0xffffff, 0.3);
      g.fillCircle(0, 0, size + 2);

      g.x = cameraScrollX + Math.random() * width;
      g.y = cameraScrollY + Math.random() * height;

      const data: WeatherParticleData = {
        vx: (Math.random() - 0.5) * 20,
        vy: 30 + Math.random() * 40,
        wind: 15 + Math.random() * 20,
        rotationSpeed: (Math.random() - 0.5) * 2,
      };
      g.setData('weather', data);
      this.particles.push(g);
    }
  }

  /**
   * 开始雾
   */
  private startFog(): void {
    const { width, height } = this.scene.scale;
    this.fogOverlay = this.scene.add
      .rectangle(0, 0, width, height, 0x888899, 0.15)
      .setOrigin(0)
      .setDepth(92)
      .setScrollFactor(0);

    // 雾气漂浮粒子
    const count = 15;
    const cameraScrollX = this.scene.cameras.main.scrollX;
    const cameraScrollY = this.scene.cameras.main.scrollY;
    for (let i = 0; i < count; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(91);
      g.setAlpha(0.1);
      g.fillStyle(0xcccccc, 0.5);
      g.fillCircle(0, 0, 60 + Math.random() * 80);
      g.x = cameraScrollX + Math.random() * width;
      g.y = cameraScrollY + Math.random() * height;

      const data: WeatherParticleData = {
        vx: 10 + Math.random() * 20,
        vy: -2 + Math.random() * 4,
      };
      g.setData('weather', data);
      this.particles.push(g);
    }
  }

  /**
   * 开始黑夜
   */
  private startDarkness(): void {
    const { width, height } = this.scene.scale;
    this.darknessOverlay = this.scene.add
      .rectangle(0, 0, width, height, 0x000022, 0.45)
      .setOrigin(0)
      .setDepth(92)
      .setScrollFactor(0);

    // 添加一些星星
    const cameraScrollX = this.scene.cameras.main.scrollX;
    const cameraScrollY = this.scene.cameras.main.scrollY;
    const starCount = 30;
    for (let i = 0; i < starCount; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(91);
      const size = 1 + Math.random() * 2;
      g.fillStyle(0xffffff, 0.8 + Math.random() * 0.2);
      g.fillCircle(0, 0, size);
      g.fillStyle(0xffffff, 0.3);
      g.fillCircle(0, 0, size + 1);

      g.x = cameraScrollX + Math.random() * width;
      g.y = cameraScrollY + Math.random() * height * 0.5;

      const data: WeatherParticleData = {
        vx: 0,
        vy: 0,
      };
      g.setData('weather', data);
      this.particles.push(g);

      // 星星闪烁
      this.scene.tweens.add({
        targets: g,
        alpha: 0.3,
        duration: 500 + Math.random() * 1000,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  /**
   * 开始刮风（落叶飞舞）
   */
  private startWind(): void {
    const { width, height } = this.scene.scale;
    const cameraScrollX = this.scene.cameras.main.scrollX;
    const cameraScrollY = this.scene.cameras.main.scrollY;
    const count = 40;

    for (let i = 0; i < count; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(91);
      const colors = [0x88aa44, 0xaabb66, 0x998844, 0x66aa88];
      const color = colors[Math.floor(Math.random() * colors.length)];
      g.fillStyle(color, 0.6);
      g.fillEllipse(0, 0, 6, 3);
      g.lineStyle(0.5, color, 0.4);
      g.strokeEllipse(0, 0, 6, 3);

      g.x = cameraScrollX - 20 + Math.random() * (width + 40);
      g.y = cameraScrollY + Math.random() * height;

      const data: WeatherParticleData = {
        vx: 200 + Math.random() * 150,
        vy: -20 + Math.random() * 40,
        wind: 0,
        rotationSpeed: 2 + Math.random() * 4,
      };
      g.setData('weather', data);
      this.particles.push(g);
    }
  }

  /**
   * 开始雷暴（雨+闪电）
   */
  private startThunder(): void {
    this.startRain();
    this.lightningTimer = 1000;
  }

  /**
   * 触发闪电效果
   */
  private triggerLightning(): void {
    const { width, height } = this.scene.scale;
    if (this.lightningFlash) {
      this.lightningFlash.destroy();
    }
    this.lightningFlash = this.scene.add
      .rectangle(0, 0, width, height, 0xffffff, 0.5)
      .setOrigin(0)
      .setDepth(93)
      .setScrollFactor(0);

    this.scene.tweens.add({
      targets: this.lightningFlash,
      alpha: 0,
      duration: 200,
      onComplete: () => {
        if (this.lightningFlash) {
          this.lightningFlash.destroy();
          this.lightningFlash = null;
        }
      },
    });

    // 屏幕震动
    if (this.scene.cameras?.main) {
      this.scene.cameras.main.shake(100, 0.005);
    }
  }

  /**
   * 暂停/恢复
   */
  setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  /**
   * 获取当前天气
   */
  getCurrentWeather(): WeatherType {
    return this.currentWeather;
  }

  /**
   * 销毁
   */
  destroy(): void {
    this.clearWeather();
    this.weatherContainer.destroy();
  }
}

type WeatherType = 'clear' | 'rain' | 'snow' | 'fog' | 'darkness' | 'wind' | 'thunder';

interface WeatherParticleData {
  vx: number;
  vy: number;
  wind?: number;
  rotationSpeed?: number;
}
