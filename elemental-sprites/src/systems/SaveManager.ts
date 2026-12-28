import type { SaveData } from '../types';

const STORAGE_KEY = 'elemental_sprites_save';
const SAVE_VERSION = 1;

export class SaveManager {
  private static data: SaveData = {
    version: SAVE_VERSION,
    settings: {
      bgmVolume: 0.5,
      sfxVolume: 0.7,
      controlMode: 'auto',
      tiltSensitivity: 1.0,
      tiltDeadzone: 5,
      tiltYInvert: false,
      screenShake: true,
    },
    highScore: {
      maxWave: 0,
      maxKills: 0,
      totalGames: 0,
    },
  };

  static load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SaveData;
        if (parsed.version === SAVE_VERSION) {
          this.data = { ...this.data, ...parsed };
        }
      }
    } catch {
      // 加载失败使用默认值
    }
    return this.data;
  }

  static save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // 存储失败忽略
    }
  }

  static getSettings(): SaveData['settings'] {
    return this.data.settings;
  }

  static updateSettings(settings: Partial<SaveData['settings']>): void {
    this.data.settings = { ...this.data.settings, ...settings };
    this.save();
  }

  static getHighScore(): SaveData['highScore'] {
    return this.data.highScore;
  }

  static updateHighScore(wave: number, kills: number): void {
    this.data.highScore.maxWave = Math.max(this.data.highScore.maxWave, wave);
    this.data.highScore.maxKills = Math.max(this.data.highScore.maxKills, kills);
    this.data.highScore.totalGames++;
    this.save();
  }

  static getData(): SaveData {
    return this.data;
  }
}
