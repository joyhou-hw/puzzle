import * as Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { SettingsScene } from './scenes/SettingsScene';

// Phaser 游戏配置
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: window.innerWidth,
  height: window.innerHeight,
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

  // 窗口大小变化时自动调整
  window.addEventListener('resize', () => {
    game.scale.resize(window.innerWidth, window.innerHeight);
  });

  // 屏幕旋转（移动端）— 旋转后重新调整画布 + 更新旋转提示
  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      game.scale.resize(window.innerWidth, window.innerHeight);
      updateRotateHint();
    }, 100);
  });

  // 可视视口变化（折叠屏展开/收起、地址栏隐藏等）
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      game.scale.resize(window.visualViewport!.width, window.visualViewport!.height);
      updateRotateHint();
    });
  }

  // 动态控制旋转提示: 仅在手机竖屏时显示，横屏时隐藏
  function updateRotateHint(): void {
    const hint = document.getElementById('rotate-hint');
    const container = document.getElementById('game-container');
    if (!hint || !container) return;

    const isPortrait = window.innerHeight > window.innerWidth;
    const isMobile = /Android|iPhone|iPad|iPod|HarmonyOS|OpenHarmony/i.test(navigator.userAgent)
      || ('ontouchstart' in window && Math.min(window.screen.width, window.screen.height) < 850);

    if (isPortrait && isMobile) {
      hint.style.display = 'flex';
      container.style.display = 'none';
    } else {
      hint.style.display = 'none';
      container.style.display = 'flex';
    }
  }

  // 初始化时检查一次
  updateRotateHint();
  // 窗口大小变化时也检查
  window.addEventListener('resize', () => {
    updateRotateHint();
  });

  // 尝试锁定屏幕方向为横屏（需要用户交互后才能调用）
  const tryLockLandscape = () => {
    try {
      const anyScreen = screen as any;
      if (anyScreen.orientation && anyScreen.orientation.lock) {
        anyScreen.orientation.lock('landscape').catch(() => {
          // 无法锁定方向时由CSS提示用户旋转
        });
      }
    } catch {
      // 忽略错误
    }
  };

  // 首次用户交互时尝试锁定横屏
  const lockOnce = () => {
    tryLockLandscape();
    document.removeEventListener('touchstart', lockOnce);
    document.removeEventListener('click', lockOnce);
  };
  document.addEventListener('touchstart', lockOnce);
  document.addEventListener('click', lockOnce);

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
