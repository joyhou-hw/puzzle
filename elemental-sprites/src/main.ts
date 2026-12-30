import * as Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { SettingsScene } from './scenes/SettingsScene';

// Phaser 游戏配置 — 始终以横屏尺寸初始化 (宽 > 高)
const initialW = Math.max(window.innerWidth, window.innerHeight);
const initialH = Math.min(window.innerWidth, window.innerHeight);

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: initialW,
  height: initialH,
  backgroundColor: '#0a0a1a',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    pixelArt: false,
    antialias: true,
    roundPixels: false,
  },
  input: {
    activePointers: 3,
  },
  scene: [BootScene, PreloadScene, MenuScene, GameScene, SettingsScene],
};

function showError(msg: string): void {
  const loadingEl = document.getElementById('loading');
  if (loadingEl) {
    loadingEl.innerHTML = msg;
    loadingEl.style.color = '#ff4466';
    loadingEl.style.whiteSpace = 'pre-wrap';
  }
}

try {
  // 创建游戏实例
const game = new Phaser.Game(config);

/** 始终以横屏尺寸调整画布 (宽 > 高) */
function resizeToLandscape(): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const lw = Math.max(vw, vh);
  const lh = Math.min(vw, vh);
  game.scale.resize(lw, lh);
}

// 窗口大小变化时自动调整
window.addEventListener('resize', resizeToLandscape);

// 屏幕旋转（移动端）— 旋转后重新调整画布
window.addEventListener('orientationchange', () => {
  setTimeout(resizeToLandscape, 100);
});

// 可视视口变化（折叠屏展开/收起、地址栏隐藏等）
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resizeToLandscape);
}

  // Phaser 就绪后隐藏加载提示
  game.events.once('ready', () => {
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
      loadingEl.style.display = 'none';
    }
  });
} catch (err) {
  console.error('Phaser initialization error:', err);
  const errMsg = err instanceof Error ? `${err.name}: ${err.message}\n${err.stack || ''}` : String(err);
  showError(`游戏初始化失败:\n${errMsg}`);
}
