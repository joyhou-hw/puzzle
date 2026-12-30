import * as Phaser from 'phaser';
import { SaveManager } from './SaveManager';

/**
 * 音频管理器 — 统一管理 BGM 和 SFX 播放
 * 支持: BGM 循环播放/切换, SFX 触发播放, 音量控制, 开关控制
 */
export class AudioManager {
  private scene: Phaser.Scene;
  private currentBGM: Phaser.Sound.BaseSound | null = null;
  private currentBGMKey: string = '';
  private sfxVolume: number;
  private bgmVolume: number;
  private bgmEnabled: boolean;
  private sfxEnabled: boolean;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const settings = SaveManager.getSettings();
    this.bgmVolume = settings.bgmVolume;
    this.sfxVolume = settings.sfxVolume;
    this.bgmEnabled = settings.bgmEnabled;
    this.sfxEnabled = settings.sfxEnabled;
  }

  /** 从存档刷新设置 */
  refreshSettings(): void {
    const settings = SaveManager.getSettings();
    this.bgmVolume = settings.bgmVolume;
    this.sfxVolume = settings.sfxVolume;
    this.bgmEnabled = settings.bgmEnabled;
    this.sfxEnabled = settings.sfxEnabled;

    // 实时更新当前 BGM 音量
    if (this.currentBGM && this.bgmEnabled) {
      (this.currentBGM as Phaser.Sound.WebAudioSound).setVolume(this.bgmVolume);
    }

    // 如果 BGM 被关闭，停止当前 BGM
    if (!this.bgmEnabled && this.currentBGM) {
      this.currentBGM.stop();
      this.currentBGM = null;
      this.currentBGMKey = '';
    }
  }

  /** 播放 BGM */
  playBGM(key: string): void {
    // 如果已经在播放相同的 BGM，不重复播放
    if (this.currentBGMKey === key && this.currentBGM) return;

    // 如果 BGM 被关闭，不播放
    if (!this.bgmEnabled) return;

    // 停止当前 BGM
    this.stopBGM();

    // 检查音频缓存是否存在
    if (!this.scene.cache.audio.exists(key)) {
      console.warn(`[AudioManager] BGM not found: ${key}`);
      return;
    }

    // 播放新的 BGM
    this.currentBGM = this.scene.sound.add(key, {
      volume: this.bgmVolume,
      loop: true,
    });
    this.currentBGM.play();
    this.currentBGMKey = key;
  }

  /** 停止 BGM */
  stopBGM(): void {
    if (this.currentBGM) {
      this.currentBGM.stop();
      this.currentBGM.destroy();
      this.currentBGM = null;
      this.currentBGMKey = '';
    }
  }

  /** 暂停 BGM */
  pauseBGM(): void {
    if (this.currentBGM) {
      (this.currentBGM as Phaser.Sound.WebAudioSound).pause();
    }
  }

  /** 恢复 BGM */
  resumeBGM(): void {
    if (this.currentBGM && this.bgmEnabled) {
      (this.currentBGM as Phaser.Sound.WebAudioSound).resume();
    }
  }

  /** 播放 SFX */
  playSFX(key: string, volumeMultiplier = 1): void {
    if (!this.sfxEnabled) return;
    if (!this.scene.cache.audio.exists(key)) {
      console.warn(`[AudioManager] SFX not found: ${key}`);
      return;
    }
    this.scene.sound.play(key, {
      volume: this.sfxVolume * volumeMultiplier,
    });
  }

  // ── 便捷方法 ──

  /** 射击音效 */
  playShoot(): void {
    this.playSFX('sfx_shoot', 0.8);
  }

  /** 击中音效 */
  playHit(): void {
    this.playSFX('sfx_hit');
  }

  /** 爆炸音效 */
  playExplosion(): void {
    this.playSFX('sfx_explosion');
  }

  /** 拾取音效 */
  playPickup(): void {
    this.playSFX('sfx_pickup');
  }

  /** 升级音效 */
  playLevelUp(): void {
    this.playSFX('sfx_levelup');
  }

  /** 受伤音效 */
  playDamage(): void {
    this.playSFX('sfx_damage');
  }

  /** 切换元素音效 */
  playSwitch(): void {
    this.playSFX('sfx_switch', 0.7);
  }

  /** 点击音效 */
  playClick(): void {
    this.playSFX('sfx_click', 0.6);
  }

  /** 游戏结束音效 */
  playGameOver(): void {
    this.playSFX('sfx_gameover');
  }

  /** Boss 警报音效 */
  playBossAlarm(): void {
    this.playSFX('sfx_bossAlarm');
  }

  /** Boss 击败音效 */
  playBossDefeat(): void {
    this.playSFX('sfx_bossDefeat');
  }

  /** 波次开始音效 */
  playWaveStart(): void {
    this.playSFX('sfx_waveStart', 0.8);
  }

  /** 销毁 */
  destroy(): void {
    this.stopBGM();
  }
}
