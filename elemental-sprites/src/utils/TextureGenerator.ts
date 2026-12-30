import * as Phaser from 'phaser';

/**
 * 程序生成纹理 — 无需外部素材文件
 */
export class TextureGenerator {
  /**
   * 生成发光圆形纹理
   */
  static createGlowCircle(
    scene: Phaser.Scene,
    key: string,
    radius: number,
    color: number,
    glowAlpha = 0.3,
  ): void {
    if (scene.textures.exists(key)) return;

    const gfx = scene.make.graphics({ x: 0, y: 0 }, false);
    const size = radius * 4;
    const center = size / 2;

    // 外发光
    gfx.fillStyle(color, glowAlpha * 0.3);
    gfx.fillCircle(center, center, radius * 2);

    gfx.fillStyle(color, glowAlpha * 0.5);
    gfx.fillCircle(center, center, radius * 1.5);

    // 主体
    gfx.fillStyle(color, 1);
    gfx.fillCircle(center, center, radius);

    // 高光
    gfx.fillStyle(0xffffff, 0.4);
    gfx.fillCircle(center - radius * 0.3, center - radius * 0.3, radius * 0.4);

    gfx.generateTexture(key, size, size);
    gfx.destroy();
  }

  /**
   * 生成玩家精灵纹理（发光圆 + 元素核心）
   */
  static createPlayerTexture(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;

    const gfx = scene.make.graphics({ x: 0, y: 0 }, false);
    const size = 64;
    const center = size / 2;
    const radius = 14;

    // 外圈光晕
    gfx.fillStyle(0x8a7cf0, 0.15);
    gfx.fillCircle(center, center, radius * 2.2);

    gfx.fillStyle(0x8a7cf0, 0.3);
    gfx.fillCircle(center, center, radius * 1.6);

    // 主体
    gfx.fillStyle(0x6a5acd, 1);
    gfx.fillCircle(center, center, radius);

    // 内核
    gfx.fillStyle(0xddccff, 1);
    gfx.fillCircle(center, center, radius * 0.5);

    // 高光
    gfx.fillStyle(0xffffff, 0.6);
    gfx.fillCircle(center - radius * 0.3, center - radius * 0.3, radius * 0.3);

    gfx.generateTexture(key, size, size);
    gfx.destroy();
  }

  /**
   * 生成敌人纹理
   */
  static createEnemyTexture(
    scene: Phaser.Scene,
    key: string,
    color: number,
    radius: number,
  ): void {
    if (scene.textures.exists(key)) return;

    const gfx = scene.make.graphics({ x: 0, y: 0 }, false);
    const size = radius * 4;
    const center = size / 2;

    // 发光
    gfx.fillStyle(color, 0.2);
    gfx.fillCircle(center, center, radius * 1.8);

    // 主体
    gfx.fillStyle(color, 1);
    gfx.fillCircle(center, center, radius);

    // 暗色内圈
    gfx.fillStyle(0x000000, 0.3);
    gfx.fillCircle(center, center, radius * 0.6);

    gfx.generateTexture(key, size, size);
    gfx.destroy();
  }

  /**
   * 生成弹道拖尾纹理
   */
  static createProjectileTexture(
    scene: Phaser.Scene,
    key: string,
    color: number,
    radius: number,
  ): void {
    if (scene.textures.exists(key)) return;

    const gfx = scene.make.graphics({ x: 0, y: 0 }, false);
    const size = radius * 6;
    const center = size / 2;

    // 发光
    gfx.fillStyle(color, 0.15);
    gfx.fillCircle(center, center, radius * 3);

    gfx.fillStyle(color, 0.3);
    gfx.fillCircle(center, center, radius * 2);

    gfx.fillStyle(color, 1);
    gfx.fillCircle(center, center, radius);

    gfx.fillStyle(0xffffff, 0.8);
    gfx.fillCircle(center, center, radius * 0.5);

    gfx.generateTexture(key, size, size);
    gfx.destroy();
  }

  /**
   * 生成掉落物纹理
   */
  static createDropTexture(
    scene: Phaser.Scene,
    key: string,
    color: number,
  ): void {
    if (scene.textures.exists(key)) return;

    const gfx = scene.make.graphics({ x: 0, y: 0 }, false);
    const size = 40;
    const center = size / 2;
    const radius = 8;

    // 发光
    gfx.fillStyle(color, 0.2);
    gfx.fillCircle(center, center, radius * 2.5);

    gfx.fillStyle(color, 0.4);
    gfx.fillCircle(center, center, radius * 1.5);

    // 菱形主体
    gfx.fillStyle(color, 1);
    gfx.beginPath();
    gfx.moveTo(center, center - radius);
    gfx.lineTo(center + radius, center);
    gfx.lineTo(center, center + radius);
    gfx.lineTo(center - radius, center);
    gfx.closePath();
    gfx.fillPath();

    // 高光
    gfx.fillStyle(0xffffff, 0.6);
    gfx.fillCircle(center - 2, center - 2, radius * 0.3);

    gfx.generateTexture(key, size, size);
    gfx.destroy();
  }

  /**
   * 生成背景纹理
   */
  static createBackgroundTexture(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;

    const gfx = scene.make.graphics({ x: 0, y: 0 }, false);
    const size = 256;

    // 深色背景
    gfx.fillStyle(0x0e0e1e, 1);
    gfx.fillRect(0, 0, size, size);

    // 法阵纹理
    gfx.lineStyle(1, 0x2a2a4a, 0.5);
    for (let i = 0; i < size; i += 32) {
      gfx.beginPath();
      gfx.moveTo(i, 0);
      gfx.lineTo(i, size);
      gfx.moveTo(0, i);
      gfx.lineTo(size, i);
      gfx.strokePath();
    }

    gfx.generateTexture(key, size, size);
    gfx.destroy();
  }

  /**
   * 生成所有游戏纹理
   */
  static generateAll(scene: Phaser.Scene): void {
    this.createBackgroundTexture(scene, 'bg_tile');

    // 玩家
    this.createPlayerTexture(scene, 'player');

    // 全部14元素弹道纹理
    this.createProjectileTexture(scene, 'projectile_fire', 0xff6b3d, 10);
    this.createProjectileTexture(scene, 'projectile_water', 0x4db8ff, 8);
    this.createProjectileTexture(scene, 'projectile_wind', 0x7dffae, 7);
    this.createProjectileTexture(scene, 'projectile_lightning', 0xffee4d, 6);
    this.createProjectileTexture(scene, 'projectile_ice', 0x88ddff, 8);
    this.createProjectileTexture(scene, 'projectile_light', 0xfff8dc, 8);
    this.createProjectileTexture(scene, 'projectile_dark', 0x6a0dad, 8);
    this.createProjectileTexture(scene, 'projectile_earth', 0xc8a060, 9);
    this.createProjectileTexture(scene, 'projectile_metal', 0xdaa520, 7);
    this.createProjectileTexture(scene, 'projectile_life', 0xff5577, 8);
    this.createProjectileTexture(scene, 'projectile_chaos', 0xff00ff, 8);
    this.createProjectileTexture(scene, 'projectile_wither', 0x8b0000, 9);
    this.createProjectileTexture(scene, 'projectile_soul', 0x9932cc, 8);
    this.createProjectileTexture(scene, 'projectile_blood', 0xcc1100, 8);

    // 敌人
    this.createEnemyTexture(scene, 'enemy_shadow_walker', 0x6a4c93, 16);
    this.createEnemyTexture(scene, 'enemy_swift_wraith', 0x4a7c59, 12);
    this.createEnemyTexture(scene, 'enemy_corrupt_slime', 0x8b5e3c, 20);
    this.createEnemyTexture(scene, 'enemy_slime_split', 0xa07050, 12);
    this.createEnemyTexture(scene, 'enemy_corrupt_wizard', 0x9b2d30, 18);

    // 掉落物 — 基础类型
    this.createDropTexture(scene, 'drop_mana_crystal', 0x8a7cf0);
    this.createDropTexture(scene, 'drop_element_rune', 0xffd700);
    this.createDropTexture(scene, 'drop_life_essence', 0xff5577);
    this.createDropTexture(scene, 'drop_magnet', 0x4488ff);
    this.createDropTexture(scene, 'drop_time_slow', 0xaa88ff);
    this.createDropTexture(scene, 'drop_element_dust', 0x88aaff);

    // 掉落物 — 装备类型 (不同颜色区分稀有度)
    this.createDropTexture(scene, 'drop_gear_normal', 0xcccccc);
    this.createDropTexture(scene, 'drop_gear_magic', 0x4488ff);
    this.createDropTexture(scene, 'drop_gear_rare', 0xaa44ff);
    this.createDropTexture(scene, 'drop_gear_epic', 0xff8800);
    this.createDropTexture(scene, 'drop_gear_legendary', 0xff2244);

    // 掉落物 — 能力核心
    this.createDropTexture(scene, 'drop_ability_core', 0x00ff88);

    // 掉落物 — 道具类型
    this.createDropTexture(scene, 'drop_powerup_full_heal', 0xffd700);
    this.createDropTexture(scene, 'drop_powerup_invincible', 0x4488ff);
    this.createDropTexture(scene, 'drop_powerup_screen_clear', 0xffffff);
    this.createDropTexture(scene, 'drop_powerup_invisibility', 0x9966ff);
    this.createDropTexture(scene, 'drop_powerup_freeze_all', 0x66ccff);
    this.createDropTexture(scene, 'drop_powerup_tornado', 0x00ffaa);
    this.createDropTexture(scene, 'drop_powerup_charge', 0xff6633);
    this.createDropTexture(scene, 'drop_powerup_meteor', 0xff4422);
    this.createDropTexture(scene, 'drop_powerup_black_hole', 0x660099);

    // 敌人弹幕
    this.createProjectileTexture(scene, 'enemy_bolt', 0xff4444, 6);

    // 爆炸效果 — 全部14种元素
    this.createGlowCircle(scene, 'explosion_fire', 40, 0xff6b3d, 0.5);
    this.createGlowCircle(scene, 'explosion_water', 30, 0x4db8ff, 0.5);
    this.createGlowCircle(scene, 'explosion_wind', 28, 0x7dffae, 0.5);
    this.createGlowCircle(scene, 'explosion_lightning', 35, 0xffee4d, 0.5);
    this.createGlowCircle(scene, 'explosion_ice', 32, 0x88ddff, 0.5);
    this.createGlowCircle(scene, 'explosion_light', 34, 0xfff8dc, 0.5);
    this.createGlowCircle(scene, 'explosion_dark', 33, 0x6a0dad, 0.5);
    this.createGlowCircle(scene, 'explosion_earth', 36, 0xc8a060, 0.5);
    this.createGlowCircle(scene, 'explosion_metal', 30, 0xdaa520, 0.5);
    this.createGlowCircle(scene, 'explosion_life', 34, 0xff5577, 0.5);
    this.createGlowCircle(scene, 'explosion_chaos', 38, 0xff00ff, 0.5);
    this.createGlowCircle(scene, 'explosion_wither', 36, 0x8b0000, 0.5);
    this.createGlowCircle(scene, 'explosion_soul', 32, 0x9932cc, 0.5);
    this.createGlowCircle(scene, 'explosion_blood', 36, 0xcc1100, 0.5);
    this.createGlowCircle(scene, 'explosion_generic', 25, 0xffffff, 0.5);

    // 派生核心球体贴图 — 从4种已有贴图偏色生成10种
    this.deriveCoreTextures(scene);
  }

  /**
   * 从4种已有核心球体贴图 (fire/water/wind/lightning) 派生出其余10种元素的核心球体贴图
   *
   * 派生策略:
   * - 选择颜色最接近的源贴图
   * - 使用 Canvas 像素操作进行色相偏移 (hue rotation)
   * - 对暗色元素额外降低亮度
   * - 对亮色元素额外提升亮度
   */
  static deriveCoreTextures(scene: Phaser.Scene): void {
    // 源贴图 → 目标元素 映射 (选择最相似的源)
    const derivations: Array<{
      target: string;
      source: string;
      sourceColor: number;
      targetColor: number;
      brightness: number; // 亮度调整: 1=不变, <1=变暗, >1=变亮
    }> = [
      // ice: 基于water, 向青色偏移
      { target: 'ice', source: 'water', sourceColor: 0x4db8ff, targetColor: 0x88ddff, brightness: 1.15 },
      // light: 基于lightning, 向暖白色偏移
      { target: 'light', source: 'lightning', sourceColor: 0xffee4d, targetColor: 0xfff8dc, brightness: 1.1 },
      // dark: 基于fire, 向暗紫色偏移, 大幅变暗
      { target: 'dark', source: 'fire', sourceColor: 0xff6b3d, targetColor: 0x6a0dad, brightness: 0.45 },
      // earth: 基于fire, 向棕色偏移, 适当变暗
      { target: 'earth', source: 'fire', sourceColor: 0xff6b3d, targetColor: 0xc8a060, brightness: 0.7 },
      // metal: 基于lightning, 向金色偏移
      { target: 'metal', source: 'lightning', sourceColor: 0xffee4d, targetColor: 0xdaa520, brightness: 0.85 },
      // life: 基于fire, 向粉红色偏移
      { target: 'life', source: 'fire', sourceColor: 0xff6b3d, targetColor: 0xff5577, brightness: 0.95 },
      // chaos: 基于fire, 向品红色偏移
      { target: 'chaos', source: 'fire', sourceColor: 0xff6b3d, targetColor: 0xff00ff, brightness: 0.9 },
      // wither: 基于fire, 向暗红色偏移, 大幅变暗
      { target: 'wither', source: 'fire', sourceColor: 0xff6b3d, targetColor: 0x8b0000, brightness: 0.4 },
      // soul: 基于water, 向紫色偏移
      { target: 'soul', source: 'water', sourceColor: 0x4db8ff, targetColor: 0x9932cc, brightness: 0.65 },
      // blood: 基于fire, 向深红色偏移, 适当变暗
      { target: 'blood', source: 'fire', sourceColor: 0xff6b3d, targetColor: 0xcc1100, brightness: 0.55 },
    ];

    for (const d of derivations) {
      const targetKey = `core_${d.target}`;
      if (scene.textures.exists(targetKey)) continue; // 已有贴图则跳过

      const sourceKey = `core_${d.source}`;
      if (!scene.textures.exists(sourceKey)) continue; // 源贴图不存在则跳过

      this.createDerivedTexture(scene, sourceKey, targetKey, d.sourceColor, d.targetColor, d.brightness);
    }
  }

  /**
   * 通过色相偏移和亮度调整从源贴图派生新贴图
   */
  private static createDerivedTexture(
    scene: Phaser.Scene,
    sourceKey: string,
    targetKey: string,
    sourceColor: number,
    targetColor: number,
    brightness: number,
  ): void {
    const sourceTexture = scene.textures.get(sourceKey);
    const sourceImage = sourceTexture.getSourceImage() as HTMLImageElement | HTMLCanvasElement;

    // 获取源图像尺寸
    let width: number;
    let height: number;
    if (sourceImage instanceof HTMLImageElement) {
      width = sourceImage.naturalWidth || 64;
      height = sourceImage.naturalHeight || 64;
    } else {
      width = sourceImage.width || 64;
      height = sourceImage.height || 64;
    }

    // 创建临时 canvas 提取源像素
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return;

    // 将源纹理绘制到临时 canvas
    if (sourceImage instanceof HTMLImageElement) {
      tempCtx.drawImage(sourceImage, 0, 0);
    } else {
      tempCtx.drawImage(sourceImage, 0, 0);
    }

    const imageData = tempCtx.getImageData(0, 0, width, height);
    const data = imageData.data;

    // 计算源色 → 目标色的色相偏移量
    const sourceHSL = this.rgbToHsl(
      (sourceColor >> 16) & 0xff,
      (sourceColor >> 8) & 0xff,
      sourceColor & 0xff,
    );
    const targetHSL = this.rgbToHsl(
      (targetColor >> 16) & 0xff,
      (targetColor >> 8) & 0xff,
      targetColor & 0xff,
    );
    const hueShift = targetHSL[0] - sourceHSL[0];

    // 遍历每个像素, 进行色相偏移 + 亮度调整
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      if (a === 0) continue; // 透明像素跳过

      // RGB → HSL
      const hsl = this.rgbToHsl(r, g, b);

      // 色相偏移
      hsl[0] = (hsl[0] + hueShift + 1) % 1;

      // 亮度调整
      hsl[2] = Math.min(1, hsl[2] * brightness);

      // HSL → RGB
      const rgb = this.hslToRgb(hsl[0], hsl[1], hsl[2]);
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
      // alpha 保持不变
    }

    // 将处理后的像素写回 canvas
    tempCtx.putImageData(imageData, 0, 0);

    // 注册为新纹理
    scene.textures.addCanvas(targetKey, tempCanvas);
  }

  /** RGB → HSL 转换 */
  private static rgbToHsl(r: number, g: number, b: number): [number, number, number] {
    r /= 255;
    g /= 255;
    b /= 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        case b:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }

    return [h, s, l];
  }

  /** HSL → RGB 转换 */
  private static hslToRgb(h: number, s: number, l: number): [number, number, number] {
    let r: number;
    let g: number;
    let b: number;

    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p: number, q: number, t: number): number => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };

      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }

    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }
}
