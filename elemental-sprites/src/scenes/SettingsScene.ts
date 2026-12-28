import * as Phaser from 'phaser';
import { SaveManager } from '../systems/SaveManager';

/**
 * 设置场景
 */
export class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SettingsScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    const settings = SaveManager.getSettings();

    // 背景
    this.add.rectangle(0, 0, width, height, 0x0e0e1e).setOrigin(0);

    // 标题
    this.add
      .text(width / 2, 60, '设置', {
        fontSize: '32px',
        color: '#8a7cf0',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    let y = 130;
    const lineHeight = 50;

    // BGM 音量
    this.add.text(width / 2 - 120, y, 'BGM 音量', { fontSize: '18px', color: '#cccccc' });
    const bgmText = this.add
      .text(width / 2 + 80, y, `${Math.round(settings.bgmVolume * 100)}%`, {
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);
    this.createSlider(width / 2 - 20, y + 5, settings.bgmVolume, (val) => {
      SaveManager.updateSettings({ bgmVolume: val });
      bgmText.setText(`${Math.round(val * 100)}%`);
    });
    y += lineHeight;

    // SFX 音量
    this.add.text(width / 2 - 120, y, '音效音量', { fontSize: '18px', color: '#cccccc' });
    const sfxText = this.add
      .text(width / 2 + 80, y, `${Math.round(settings.sfxVolume * 100)}%`, {
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);
    this.createSlider(width / 2 - 20, y + 5, settings.sfxVolume, (val) => {
      SaveManager.updateSettings({ sfxVolume: val });
      sfxText.setText(`${Math.round(val * 100)}%`);
    });
    y += lineHeight;

    // 控制方式
    this.add.text(width / 2 - 120, y, '控制方式', { fontSize: '18px', color: '#cccccc' });
    const controlText = this.add
      .text(width / 2 + 80, y, settings.controlMode, {
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);
    const cycleControl = this.add
      .text(width / 2 + 160, y, '切换', {
        fontSize: '14px',
        color: '#8a7cf0',
      })
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true });
    cycleControl.on('pointerdown', () => {
      const modes = ['auto', 'tilt', 'touch'] as const;
      const idx = modes.indexOf(settings.controlMode as typeof modes[number]);
      const next = modes[(idx + 1) % modes.length];
      SaveManager.updateSettings({ controlMode: next });
      controlText.setText(next);
    });
    y += lineHeight;

    // 倾斜灵敏度
    this.add.text(width / 2 - 120, y, '倾斜灵敏度', { fontSize: '18px', color: '#cccccc' });
    const sensText = this.add
      .text(width / 2 + 80, y, settings.tiltSensitivity.toFixed(1), {
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);
    this.createSlider(width / 2 - 20, y + 5, settings.tiltSensitivity / 3, (val) => {
      const s = val * 3;
      SaveManager.updateSettings({ tiltSensitivity: s });
      sensText.setText(s.toFixed(1));
    });
    y += lineHeight;

    // 死区
    this.add.text(width / 2 - 120, y, '倾斜死区', { fontSize: '18px', color: '#cccccc' });
    const dzText = this.add
      .text(width / 2 + 80, y, `${settings.tiltDeadzone}°`, {
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(0, 0.5);
    this.createSlider(width / 2 - 20, y + 5, settings.tiltDeadzone / 30, (val) => {
      const d = Math.round(val * 30);
      SaveManager.updateSettings({ tiltDeadzone: d });
      dzText.setText(`${d}°`);
    });
    y += lineHeight;

    // Y轴反转
    this.add.text(width / 2 - 120, y, 'Y轴反转', { fontSize: '18px', color: '#cccccc' });
    const invertBtn = this.add
      .text(width / 2 + 80, y, settings.tiltYInvert ? '开' : '关', {
        fontSize: '18px',
        color: settings.tiltYInvert ? '#8a7cf0' : '#666666',
      })
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true });
    invertBtn.on('pointerdown', () => {
      const newVal = !settings.tiltYInvert;
      settings.tiltYInvert = newVal;
      SaveManager.updateSettings({ tiltYInvert: newVal });
      invertBtn.setText(newVal ? '开' : '关');
      invertBtn.setColor(newVal ? '#8a7cf0' : '#666666');
    });
    y += lineHeight;

    // 屏幕震动
    this.add.text(width / 2 - 120, y, '屏幕震动', { fontSize: '18px', color: '#cccccc' });
    const shakeBtn = this.add
      .text(width / 2 + 80, y, settings.screenShake ? '开' : '关', {
        fontSize: '18px',
        color: settings.screenShake ? '#8a7cf0' : '#666666',
      })
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true });
    shakeBtn.on('pointerdown', () => {
      const newVal = !settings.screenShake;
      settings.screenShake = newVal;
      SaveManager.updateSettings({ screenShake: newVal });
      shakeBtn.setText(newVal ? '开' : '关');
      shakeBtn.setColor(newVal ? '#8a7cf0' : '#666666');
    });

    // 返回按钮
    const backBtn = this.add
      .text(width / 2, height - 60, '返回', {
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#6a5acd',
        padding: { x: 30, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => backBtn.setStyle({ backgroundColor: '#7a6add' }));
    backBtn.on('pointerout', () => backBtn.setStyle({ backgroundColor: '#6a5acd' }));
    backBtn.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });
  }

  /** 创建滑块 */
  private createSlider(
    x: number,
    y: number,
    value: number,
    onChange: (val: number) => void,
  ): void {
    const width = 120;
    const bar = this.add.rectangle(x, y, width, 6, 0x333355).setOrigin(0, 0.5);
    const fill = this.add.rectangle(x, y, width * value, 6, 0x8a7cf0).setOrigin(0, 0.5);
    const knob = this.add.circle(x + width * value, y, 8, 0xffffff);

    bar.setInteractive(new Phaser.Geom.Rectangle(0, -10, width, 20), Phaser.Geom.Rectangle.Contains);
    bar.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const localX = pointer.x - bar.x;
      const val = Phaser.Math.Clamp(localX / width, 0, 1);
      fill.width = width * val;
      knob.x = bar.x + width * val;
      onChange(val);
    });
  }
}
