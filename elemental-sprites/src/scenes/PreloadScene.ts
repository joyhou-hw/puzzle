import * as Phaser from 'phaser';
import { TextureGenerator } from '../utils/TextureGenerator';
import type { ElementType } from '../types';

/**
 * 预加载场景 — 加载所有图片素材 + 生成程序化纹理
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  preload(): void {
    const { width, height } = this.scale;

    // 加载进度条
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.add
      .text(width / 2, height / 2 - 50, '加载中...', {
        fontSize: '20px',
        color: '#8a7cf0',
      })
      .setOrigin(0.5);

    const percentText = this.add
      .text(width / 2, height / 2, '0%', {
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0x8a7cf0, 1);
      progressBar.fillRect(width / 2 - 155, height / 2 - 20, 310 * value, 40);
      percentText.setText(`${Math.round(value * 100)}%`);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
      percentText.destroy();
    });

    // ============================================================
    // 加载图片素材
    // ============================================================

    // --- 玩家核心球 (4个元素) ---
    const coreElements: ElementType[] = ['fire', 'water', 'wind', 'lightning'];
    for (const el of coreElements) {
      this.load.image(`core_${el}`, `images/sprites/core/${el}.png`);
    }

    // --- 元素卫星 (14个元素) ---
    const allElements: ElementType[] = [
      'fire', 'water', 'wind', 'lightning', 'ice', 'light', 'dark',
      'earth', 'metal', 'life', 'chaos', 'wither', 'soul', 'blood',
    ];
    for (const el of allElements) {
      this.load.image(`satellite_${el}`, `images/sprites/satellites/${el}.png`);
    }

    // --- 元素符文 (14个元素) ---
    for (const el of allElements) {
      this.load.image(`rune_${el}`, `images/sprites/runes/${el}.png`);
    }

    // --- 魔法阵环 (3层) ---
    this.load.image('magic_circle_inner', 'images/sprites/magic-circle/inner.png');
    this.load.image('magic_circle_middle', 'images/sprites/magic-circle/middle.png');
    this.load.image('magic_circle_outer', 'images/sprites/magic-circle/outer.png');

    // --- 粒子效果 ---
    this.load.image('particle_soft', 'images/sprites/particles/soft_glow.png');
    this.load.image('particle_star', 'images/sprites/particles/star_burst.png');
    this.load.image('particle_ring', 'images/sprites/particles/wave_ring.png');
    this.load.image('particle_shard', 'images/sprites/particles/debris.png');

    // --- 敌人 (14个普通敌人) ---
    const enemyIds = [
      'shadow_walker', 'swift_wraith', 'corrupt_slime', 'slime_split',
      'corrupt_wizard', 'ice_giant', 'lightning_wraith', 'lava_demon',
      'earth_golem', 'soul_reaper', 'blood_warrior', 'chaos_messenger',
      'golden_undead', 'life_dryad',
    ];
    for (const id of enemyIds) {
      this.load.image(`enemy_${id}`, `images/enemies/${id}.png`);
    }

    // --- BOSS (5个BOSS + 5个BOSS魔法阵) ---
    const bossIds = ['flame_lord', 'ice_queen', 'shadow_king', 'chaos_lord', 'element_primus'];
    for (const id of bossIds) {
      this.load.image(`boss_${id}`, `images/bosses/${id}.png`);
      this.load.image(`boss_${id}_circle`, `images/bosses/${id}_circle.png`);
    }

    // --- 地图 (7张地图背景 + 瓦片 + 粒子) ---
    const mapIds = [
      'crystal_grassland', 'frost_tundra', 'lava_abyss',
      'lunar_crater', 'pixel_wilderness', 'rocky_canyon', 'scorching_desert',
    ];
    for (const id of mapIds) {
      this.load.image(`map_${id}_bg`, `images/maps/${id}_bg.png`);
      this.load.image(`map_${id}_tile`, `images/maps/${id}_tile.png`);
    }

    // ============================================================
    // 加载音频文件
    // ============================================================

    // --- BGM 背景音乐 ---
    this.load.audio('bgm_menu', 'audio/bgm/menu.wav');
    this.load.audio('bgm_battle', 'audio/bgm/battle.wav');
    this.load.audio('bgm_boss', 'audio/bgm/boss.wav');

    // --- SFX 音效 ---
    const sfxFiles = [
      'shoot', 'hit', 'explosion', 'pickup', 'levelup',
      'damage', 'switch', 'click', 'gameover',
      'bossAlarm', 'bossDefeat', 'waveStart',
    ];
    for (const sfx of sfxFiles) {
      this.load.audio(`sfx_${sfx}`, `audio/sfx/${sfx}.wav`);
    }
  }

  create(): void {
    // 生成程序化纹理 (仍需要的一些基础纹理)
    TextureGenerator.generateAll(this);

    // 进入主菜单
    this.scene.start('MenuScene');
  }
}
