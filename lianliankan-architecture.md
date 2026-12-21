# 连连看游戏 · 架构设计文档

> 版本 v0.1 · 2026-12-21 · 状态：待评审

---

## 1. 概述

### 1.1 文档目的

本文档定义基于 WebGL（PixiJS）的连连看配对消除游戏技术架构，覆盖整体架构分层、模块划分、核心算法、数据结构、渲染设计、部署方案等，作为开发的指导蓝图。

### 1.2 技术选型

| 维度 | 选择 | 理由 |
|------|------|------|
| 渲染引擎 | **PixiJS v8** | 与仓库现有 `pixi.min.js` 一致，复用无需额外引入 |
| 开发模式 | **单文件 HTML** | 与仓库风格一致（`index.html` / `index2.html` / `sudoku.html` 均为单文件） |
| 脚本语言 | **原生 JavaScript (ES6+)** | 无构建工具依赖，单文件可直接运行 |
| 持久化 | **localStorage** | 无后端依赖，满足进度保存需求 |
| 部署 | **GitHub Pages** | 与仓库共用，`.nojekyll` 已配置 |
| 图案素材 | **SVG 内嵌 + 外部图片接口** | 12 角色头像以 SVG 内嵌；预留外部图片加载接口 |

### 1.3 入口文件

```
puzzle-sudoku/
├── index.html           # 拼图游戏 · JS版（现有）
├── index2.html          # 拼图游戏 · WebGL版（现有）
├── sudoku.html          # 数独游戏 · WebGL版（现有）
├── lianliankan.html     # ★ 连连看游戏 · WebGL版（新增）
├── menu.html            # 游戏菜单页面（现有，新增连连看入口）
├── pixi.min.js          # PixiJS库（复用现有）
└── images/              # 拼图图片资源（背景可复用）
```

### 1.4 设计原则

1. **逻辑与渲染分离**：路径检测、棋盘状态、死局判断等纯逻辑与 PixiJS 渲染完全解耦
2. **单文件自包含**：所有代码在 `lianliankan.html` 中，仅依赖外部 `pixi.min.js`
3. **移动优先**：触控操作为核心设计，桌面端为增强适配
4. **性能优先**：渲染分层管理，方块漂浮用 GPU 变换，粒子系统可控开关
5. **渐进增强**：核心消除功能不依赖 WebGL 特效，特效为增强层

---

## 2. 部署方案

### 2.1 部署架构

```
GitHub Repository (joyhou-hw/puzzle)
  │
  ├── main branch
  │     ├── index.html           → https://joyhou-hw.github.io/puzzle/
  │     ├── index2.html          → https://joyhou-hw.github.io/puzzle/index2.html
  │     ├── sudoku.html          → https://joyhou-hw.github.io/puzzle/sudoku.html
  │     ├── lianliankan.html     → https://joyhou-hw.github.io/puzzle/lianliankan.html  ★
  │     ├── menu.html            → 游戏菜单
  │     ├── pixi.min.js          → 库文件（复用）
  │     └── images/              → 图片资源（背景复用）
  │
  └── GitHub Pages 静态托管
```

### 2.2 部署流程

```bash
git add lianliankan.html menu.html
git commit -m "feat: add lianliankan game (WebGL)"
git push origin main
# GitHub Pages 自动部署，访问 /puzzle/lianliankan.html
```

---

## 3. 架构分层

### 3.1 四层架构

```
┌─────────────────────────────────────────┐
│           UI 层 (DOM + CSS)              │  顶栏、道具栏、弹窗、难度选择
├─────────────────────────────────────────┤
│         渲染层 (PixiJS WebGL)            │  背景、方块、连接线、粒子、特效
├─────────────────────────────────────────┤
│         逻辑层 (纯 JavaScript)          │  棋盘、路径检测、死局判断、计分
├─────────────────────────────────────────┤
│         数据层 (localStorage)            │  进度保存、最佳记录、设置
└─────────────────────────────────────────┘
```

### 3.2 模块职责

| 模块 | 职责 | 关键类/对象 |
|------|------|------------|
| **BoardManager** | 棋盘生成、状态管理、方块增删 | `board[][]`，`generateBoard()` |
| **PathFinder** | 路径检测（BFS + 转折计数） | `findPath()`，`canConnect()` |
| **DeadlockDetector** | 死局检测、自动洗牌 | `hasSolvable()`，`shuffle()` |
| **GameController** | 游戏流程控制、状态机 | `startGame()`，`onCellClick()` |
| **FXRenderer** | PixiJS 渲染、背景、特效 | `initPixi()`，`drawConnection()`，`burst()` |
| **TileRenderer** | 方块 3D 漂浮渲染 | `createTile()`，`updateFloat()` |
| **ScoreManager** | 计分、连击、星级 | `addScore()`，`updateCombo()` |
| **Storage** | localStorage 读写 | `saveProgress()`，`loadBest()` |

---

## 4. 核心数据结构

### 4.1 棋盘数据

```javascript
// 棋盘二维数组，四周外扩一圈虚拟空格
// board[0][0] 到 board[rows+1][cols+1]
// board[0][*], board[rows+1][*], board[*][0], board[*][cols+1] = 0（边界空格）

const CELL = {
  EMPTY: 0,       // 已消除 / 虚拟边界
  TILE: 1,        // 有方块
};

// 棋盘格子
board[row][col] = tileId;  // 0 = 空，>0 = 方块ID

// 方块对象
const tile = {
  id: 1,              // 唯一ID
  type: 3,             // 图案类型（1-20）
  row: 2,              // 棋盘行坐标
  col: 3,              // 棋盘列坐标
  sprite: null,        // PixiJS 显示对象
  floatPhase: 0,       // 漂浮相位（随机初始值）
  rotPhase: 0,         // 旋转相位
  selected: false,     // 是否选中
  removing: false,     // 是否正在消除动画中
};
```

### 4.2 难度配置

```javascript
const DIFFICULTIES = [
  { name: '入门', rows: 4, cols: 5, types: 6,  time: 300 },
  { name: '简单', rows: 6, cols: 6, types: 8,  time: 300 },
  { name: '中等', rows: 6, cols: 8, types: 10, time: 240 },
  { name: '困难', rows: 8, cols: 10, types: 14, time: 240 },
  { name: '专家', rows: 8, cols: 12, types: 16, time: 180 },
  { name: '大师', rows: 10, cols: 12, types: 20, time: 180 },
];
// 方块总数 = rows × cols（必须为偶数）
// 每种图案数量 = 总数 / types（必须为偶数）
```

### 4.3 角色配置

```javascript
const CHARACTERS = [
  { id: 1,  name: '罗小黑', color: 0x4a4a4a, svg: '...' },
  { id: 2,  name: '狗哥',   color: 0xe8a830, svg: '...' },
  { id: 3,  name: '老君',   color: 0xd8d0c0, svg: '...' },
  { id: 4,  name: '风息',   color: 0x4ab85a, svg: '...' },
  { id: 5,  name: '天狼',   color: 0x707880, svg: '...' },
  { id: 6,  name: '虚淮',   color: 0xd8e0e8, svg: '...' },
  { id: 7,  name: '画虎',   color: 0xe88830, svg: '...' },
  { id: 8,  name: '颖',     color: 0x80c4f0, svg: '...' },
  { id: 9,  name: '涂山',   color: 0x3a4a5a, svg: '...' },
  { id: 10, name: '鸣凤',   color: 0xe85020, svg: '...' },
  { id: 11, name: '玄离',   color: 0x9050d0, svg: '...' },
  { id: 12, name: '阿根',   color: 0x50b0c8, svg: '...' },
];
// 难度需要 >12 种时，使用变体配色：同 SVG，替换主色调
```

### 4.4 路径检测结果

```javascript
const pathResult = {
  connected: true,       // 是否可连通
  path: [               // 路径转折点序列（含起止点）
    { row: 2, col: 3 }, // 起点
    { row: 2, col: 5 }, // 转折点1
    { row: 4, col: 5 }, // 终点
  ],
  turns: 1,              // 转折次数（0/1/2）
};
```

---

## 5. 核心算法

### 5.1 棋盘生成

```javascript
function generateBoard(rows, cols, numTypes) {
  // 1. 计算每种图案数量
  const total = rows * cols;          // 总格子数（偶数）
  const perType = total / numTypes;    // 每种图案数量（偶数）

  // 2. 生成图案数组（每种 perType 个，打乱）
  const tiles = [];
  for (let t = 1; t <= numTypes; t++) {
    for (let i = 0; i < perType; i++) tiles.push(t);
  }
  shuffleArray(tiles);

  // 3. 填入棋盘（四周外扩一圈 0）
  const board = [];
  for (let r = 0; r < rows + 2; r++) {
    board.push(new Array(cols + 2).fill(0));
  }
  let idx = 0;
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      board[r][c] = tiles[idx++];
    }
  }
  return board;
}
```

### 5.2 路径检测算法（BFS + 转折计数）

这是连连看的核心算法，使用带方向状态的 BFS：

```javascript
function findPath(board, r1, c1, r2, c2) {
  const rows = board.length, cols = board[0].length;
  // visited[r][c][dir] = minTurns 到达此状态的最小转折数
  // dir: 0=未移动, 1=上, 2=下, 3=左, 4=右
  const visited = {};
  const queue = [{ r: r1, c: c1, dir: 0, turns: 0 }];

  while (queue.length > 0) {
    const { r, c, dir, turns } = queue.shift();

    // 四个方向
    const dirs = [[-1,0,1],[1,0,2],[0,-1,3],[0,1,4]];
    for (const [dr, dc, newDir] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;

      // 目标格子：必须是终点
      // 非目标格子：必须为空（0）
      if (nr === r2 && nc === c2) {
        const newTurns = (dir !== 0 && dir !== newDir) ? turns + 1 : turns;
        if (newTurns <= 2) {
          return { connected: true, turns: newTurns, path: reconstructPath(...) };
        }
        continue;
      }
      if (board[nr][nc] !== 0) continue;

      const newTurns = (dir !== 0 && dir !== newDir) ? turns + 1 : turns;
      if (newTurns > 2) continue;

      const key = `${nr},${nc},${newDir}`;
      if (visited[key] !== undefined && visited[key] <= newTurns) continue;
      visited[key] = newTurns;

      queue.push({ r: nr, c: nc, dir: newDir, turns: newTurns });
    }
  }
  return { connected: false };
}
```

**算法要点**：
- 棋盘四周外扩一圈虚拟空格（值为 0），允许路径绕棋盘边界行走
- BFS 状态包含坐标 + 当前方向 + 已转弯次数
- visited 记录每个"位置+方向"的最小转弯次数，避免重复探索次优路径
- 到达终点且转弯 ≤ 2 即返回成功
- 时间复杂度：O(rows × cols × 4)，对于 12×10 棋盘约 480 次操作，≤ 1ms

### 5.3 死局检测

```javascript
function hasSolvable(board) {
  // 收集所有剩余方块的 {type, row, col}
  const tiles = collectTiles(board);
  // 按 type 分组
  const groups = groupBy(tiles, 'type');
  // 对每组中的每对方块检测路径
  for (const type in groups) {
    const group = groups[type];
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        if (findPath(board, group[i].row, group[i].col,
                           group[j].row, group[j].col).connected) {
          return true;  // 找到一对可连通即返回
        }
      }
    }
  }
  return false;  // 无任何可连通对
}
```

**优化**：找到第一对可连通的即返回 true，无需遍历所有组合。最坏情况 O(n² × pathDetect)，其中 n 为剩余方块数。120 个方块时约 14400 次 × 1ms = 14ms，可接受。

### 5.4 自动洗牌

```javascript
function shuffleBoard(board) {
  const tiles = collectTiles(board);  // 收集所有方块
  let attempts = 0;
  while (attempts < 20) {
    // 随机重新排列
    const types = tiles.map(t => t.type);
    shuffleArray(types);
    // 重新填入棋盘
    tiles.forEach((t, i) => { board[t.row][t.col] = types[i]; });
    // 检测是否可解
    if (hasSolvable(board)) return true;
    attempts++;
  }
  return false;  // 极低概率失败，回退到原始排列
}
```

---

## 6. 渲染架构

### 6.1 PixiJS 容器分层

```
app.stage
├── bgContainer        (z=0)  背景：星空/海面动态效果
│   ├── stars[]                闪烁星星
│   ├── floatHexes[]           漂浮六边形
│   ├── waves[]                海面波纹（Graphics 正弦曲线）
│   ├── bubbles[]              上浮气泡
│   └── shootingStars[]        流星
│
├── boardContainer     (z=1)  棋盘：方块层
│   └── tiles[]                方块精灵（含 3D 漂浮）
│       ├── shadow             底部阴影
│       ├── bg                 方块底面（圆角白底）
│       ├── icon               角色头像（SVG texture）
│       ├── highlight          选中高光描边
│       └── waterShine         水面反光带
│
├── fxContainer        (z=2)  特效层
│   ├── connections[]           连接线流光
│   ├── particles[]             粒子爆发
│   ├── ripples[]               消除涟漪
│   └── fireworks[]             通关烟花
│
└── uiContainer        (z=3)  UI 辅助层（极少数 Pixi 渲染的 UI）
```

### 6.2 方块 3D 漂浮实现

```javascript
class TileRenderer {
  constructor(tile, cellSize) {
    this.tile = tile;
    this.cellSize = cellSize;
    this.container = new PIXI.Container();

    // 阴影
    this.shadow = new PIXI.Graphics();
    this.shadow.beginFill(0x000000, 0.15);
    this.shadow.drawRoundedRect(-cellSize/2, -cellSize/2, cellSize, cellSize, 8);
    this.shadow.endFill();
    this.container.addChild(this.shadow);

    // 方块底面
    this.bg = new PIXI.Graphics();
    this.drawTileBg();
    this.container.addChild(this.bg);

    // 角色头像（从 SVG 生成 texture）
    this.icon = PIXI.Sprite.from(svgTexture);
    this.icon.anchor.set(0.5);
    this.container.addChild(this.icon);

    // 水面反光带
    this.waterShine = new PIXI.Graphics();
    // ... 绘制底部高光带
    this.container.addChild(this.waterShine);

    // 选中高光
    this.highlight = new PIXI.Graphics();
    this.highlight.visible = false;
    this.container.addChild(this.highlight);

    // 漂浮参数
    this.floatPhase = Math.random() * Math.PI * 2;
    this.rotPhase = Math.random() * Math.PI * 2;
    this.baseX = 0; this.baseY = 0;
  }

  update(time) {
    // Y 轴漂浮
    const floatY = Math.sin(time * 0.001 + this.floatPhase) * 4;
    // 轻微旋转
    const rot = Math.sin(time * 0.0008 + this.rotPhase) * 0.03;
    // 阴影动态（上浮时阴影变大变淡）
    const shadowScale = 1 + floatY * 0.02;
    const shadowAlpha = 0.15 - floatY * 0.005;

    this.container.y = this.baseY + floatY;
    this.container.rotation = rot;
    this.shadow.scale.set(shadowScale);
    this.shadow.alpha = Math.max(0.05, shadowAlpha);

    // 选中态增强
    if (this.tile.selected) {
      const selFloat = Math.sin(time * 0.003 + this.floatPhase) * 10;
      this.container.y = this.baseY + selFloat;
      this.container.scale.set(1.1);
      this.highlight.visible = true;
    } else {
      this.container.scale.set(1.0);
      this.highlight.visible = false;
    }
  }
}
```

### 6.3 背景渲染

```javascript
class BackgroundRenderer {
  init(container, w, h) {
    this.container = container;
    this.w = w; this.h = h;
    this.stars = []; this.floatHexes = [];
    this.bubbles = []; this.waves = [];

    // 1. 星空：80 颗星星
    for (let i = 0; i < 80; i++) { /* drawCircle + twinkle params */ }

    // 2. 漂浮六边形（参考 index2.html）
    for (let i = 0; i < 12; i++) { /* drawHex + float params */ }

    // 3. 海面波纹（多层正弦曲线）
    for (let i = 0; i < 5; i++) {
      const wave = new PIXI.Graphics();
      // 每帧重绘正弦曲线
      this.waves.push({ g: wave, amplitude: 3+i*2, freq: 0.01+i*0.003,
                        speed: 0.001+i*0.0005, y: h * 0.6 + i * 30 });
    }

    // 4. 上浮气泡
    for (let i = 0; i < 15; i++) { /* drawCircle + rise params */ }
  }

  update(time) {
    // 星星闪烁
    this.stars.forEach(s => { s.g.alpha = s.baseAlpha + Math.sin(time * s.twinkleSpeed + s.phase) * 0.3; });
    // 六边形漂浮
    this.floatHexes.forEach(h => { /* x += vx, y += vy, rotation += rotSpeed */ });
    // 波纹重绘
    this.waves.forEach(w => {
      w.g.clear();
      w.g.lineStyle(1, 0x80d0ff, 0.2);
      w.g.moveTo(0, w.y);
      for (let x = 0; x <= this.w; x += 4) {
        const y = w.y + Math.sin(x * w.freq + time * w.speed) * w.amplitude;
        w.g.lineTo(x, y);
      }
    });
    // 气泡上浮
    this.bubbles.forEach(b => { b.g.y -= b.speed; if (b.g.y < 0) b.g.y = this.h + 20; });
  }
}
```

### 6.4 连接线渲染

```javascript
function drawConnection(path, color) {
  const g = new PIXI.Graphics();
  // 发光底层（粗线低透明）
  g.lineStyle(8, color, 0.3);
  drawPathSegments(g, path);
  // 主线（细线高透明）
  g.lineStyle(4, color, 0.9);
  drawPathSegments(g, path);
  // 核心高光（白色细线）
  g.lineStyle(2, 0xffffff, 0.8);
  drawPathSegments(g, path);

  fxContainer.addChild(g);
  // 动画：从 0% 到 100% 逐步显示路径（用 mask 或分段绘制）
  // 消散：alpha 从 1 衰减到 0，时长 200ms
}

function drawPathSegments(g, path) {
  for (let i = 0; i < path.length - 1; i++) {
    const p1 = cellToPixel(path[i]);
    const p2 = cellToPixel(path[i + 1]);
    if (i === 0) g.moveTo(p1.x, p1.y);
    g.lineTo(p2.x, p2.y);
  }
}
```

---

## 7. 游戏状态机

```
┌─────────┐  选择难度   ┌──────────┐  开始游戏   ┌─────────┐
│  菜单    │ ─────────→ │ 难度选择  │ ─────────→ │  生成    │
└─────────┘            └──────────┘            │  棋盘    │
                                                └────┬────┘
                                                     │
                    ┌────────────────────────────────┘
                    ↓
              ┌──────────┐
              │  游戏中   │ ←──────────┐
              └────┬─────┘            │
                   │                  │
          ┌────────┼────────┐         │
          ↓        ↓        ↓         │
     ┌──────┐ ┌──────┐ ┌──────┐      │
     │ 暂停  │ │ 通关  │ │ 超时  │      │
     └──┬───┘ └──┬───┘ └──┬───┘      │
        │        │        │           │
        │ 继续   │ 再来   │ 再来       │
        └────────┴────────┴───────────┘
```

### 状态定义

```javascript
const GameState = {
  MENU: 'menu',           // 主菜单 / 难度选择
  GENERATING: 'generating', // 正在生成棋盘
  PLAYING: 'playing',     // 游戏进行中
  PAUSED: 'paused',       // 暂停
  WIN: 'win',             // 通关
  LOSE: 'lose',           // 超时失败
};
```

---

## 8. 性能设计

### 8.1 渲染优化

| 优化项 | 策略 |
|--------|------|
| 方块纹理 | 12 角色头像预生成 SVG texture，缓存为 `PIXI.Texture`，复用 |
| 漂浮动画 | GPU 变换（container.y / rotation），不重绘 Graphics |
| 背景波纹 | 仅 5 条波纹线重绘，限制在低频区域 |
| 粒子池 | 预创建 200 个粒子对象，复用不销毁 |
| 连接线 | 消除后 200ms 内移除，不长期驻留 |
| 批渲染 | 方块统一用同一 texture atlas，减少 draw call |

### 8.2 算法性能

| 操作 | 时间复杂度 | 120 块预估 |
|------|-----------|-----------|
| 路径检测 | O(R×C×4) | ≤ 1ms |
| 死局检测 | O(n²×路径检测) | ≤ 15ms |
| 棋盘生成 | O(R×C) | ≤ 1ms |
| 自动洗牌 | O(20×死局检测) | ≤ 300ms（最坏） |

### 8.3 降级策略

- WebGL 不支持 → 降级到 Canvas 2D（PixiJS 自动处理）
- 低 FPS（< 30）→ 减少 particle 数量、关闭背景波纹
- 大棋盘（120 块）→ 降低漂浮动画频率

---

## 9. 响应式适配

### 9.1 尺寸计算

```javascript
function calcLayout(containerW, containerH, rows, cols) {
  const gap = containerW < 380 ? 2 : 4;
  const cellSize = Math.floor(
    Math.min(
      (containerW - gap * (cols + 1)) / cols,
      (containerH - gap * (rows + 1)) / rows
    )
  );
  const boardW = cellSize * cols + gap * (cols + 1);
  const boardH = cellSize * rows + gap * (rows + 1);
  const offsetX = (containerW - boardW) / 2;
  const offsetY = (containerH - boardH) / 2;
  return { cellSize, gap, boardW, boardH, offsetX, offsetY };
}
```

### 9.2 适配策略

- 使用 `ResizeObserver` 监听容器尺寸变化
- 窗口缩放 / 旋转时重新计算布局 + 重新定位所有方块
- PixiJS canvas 自动 resize
- DOM 布局用 flex 自适应

---

## 10. 数据持久化

```javascript
const STORAGE_KEYS = {
  CURRENT: 'llk_current',          // 当前局进度
  BEST: 'llk_best_',                // 最佳记录前缀 + 难度名
  SETTINGS: 'llk_settings',         // 设置
};

// 进度数据结构
const progress = {
  difficulty: 2,           // 难度索引
  board: [[...]],         // 棋盘状态
  score: 1200,             // 当前分数
  combo: 3,                // 当前连击
  timeLeft: 180,           // 剩余时间
  items: { hint: 2, shuffle: 1, bomb: 1 },  // 道具剩余
  selected: null,         // 选中的方块
};

// 最佳记录
const best = {
  bestTime: 120,           // 最佳通关时间（秒）
  highScore: 3500,         // 最高分
  stars: 3,                // 最高星数
};
```

---

## 11. 代码组织

### 11.1 文件结构（单文件内）

```html
<!DOCTYPE html>
<html>
<head>
  <meta> <!-- viewport, theme-color -->
  <style> /* CSS: 布局、顶栏、道具栏、弹窗、响应式 */ </style>
</head>
<body>
  <!-- DOM 结构：难度选择页 / 游戏页 / 通关弹窗 / 失败弹窗 / 暂停遮罩 -->

  <script src="pixi.min.js"></script>
  <script>
    // ===== 常量配置 =====
    const DIFFICULTIES = [...];
    const CHARACTERS = [...];
    const STORAGE_KEYS = {...};

    // ===== SVG 头像数据 =====
    const AVATAR_SVGS = { 罗小黑: '...', 狗哥: '...', ... };

    // ===== 逻辑层 =====
    class BoardManager { generateBoard, getTile, removeTile, collectTiles }
    class PathFinder { findPath, canConnect }
    class DeadlockDetector { hasSolvable, shuffle }
    class ScoreManager { addScore, updateCombo, calcStars }

    // ===== 渲染层 =====
    class FXRenderer { init, resize, update, burst, drawConnection, ripple, fireworks }
    class TileRenderer { constructor, update, setSelected, remove }
    class BackgroundRenderer { init, update }

    // ===== 控制层 =====
    class GameController {
      startGame, onCellClick, onHint, onShuffle, onBomb,
      pause, resume, checkWin, checkDeadlock, saveProgress
    }

    // ===== 入口 =====
    const game = new GameController();
    game.init();
  </script>
</body>
</html>
```

### 11.2 类关系

```
GameController
  ├── BoardManager     (棋盘逻辑)
  ├── PathFinder       (路径检测)
  ├── DeadlockDetector (死局检测)
  ├── ScoreManager     (计分)
  ├── FXRenderer       (特效渲染)
  │     ├── BackgroundRenderer (背景)
  │     └── TileRenderer[]     (方块)
  └── Storage          (持久化)
```

---

## 12. 菜单集成

`menu.html` 新增连连看入口：

```html
<a class="game-card" data-game="lianliankan" href="lianliankan.html">
  <div class="card-icon">🎯</div>
  <div class="card-body">
    <div class="card-title">连连看</div>
    <div class="card-desc">WebGL 版本 · 角色头像 · 3D 漂浮</div>
  </div>
  <div class="card-arrow">›</div>
</a>
```

连连看 topbar 统一添加返回菜单按钮（☰ → `menu.html`），与数独、拼图保持一致。
