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
  }
}
