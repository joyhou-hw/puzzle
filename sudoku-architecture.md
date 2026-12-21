# 数独游戏 · 架构设计文档

> 版本 v0.1 · 2026-12-21 · 状态：待评审

---

## 1. 概述

### 1.1 文档目的

本文档定义基于 WebGL（PixiJS）的数独游戏技术架构，覆盖整体架构分层、模块划分、核心算法、数据结构、渲染设计、部署方案等，作为开发的指导蓝图。

### 1.2 技术选型

| 维度 | 选择 | 理由 |
|------|------|------|
| 渲染引擎 | **PixiJS v7+** | 与现有 `index2.html` 技术栈一致，复用 `pixi.min.js`；WebGL 2D 渲染性能优秀，粒子 / 滤镜支持完善 |
| 开发模式 | **单文件 HTML** | 与现有仓库风格一致（`index.html` / `index2.html` 均为单文件）；GitHub Pages 静态部署，无需构建 |
| 脚本语言 | **原生 JavaScript (ES6+)** | 无构建工具依赖，单文件可直接运行；与现有代码风格一致 |
| 持久化 | **localStorage** | 无后端依赖，满足进度保存需求 |
| 部署 | **GitHub Pages** | 与现有仓库共用，`.nojekyll` 已配置 |

### 1.3 入口文件

```
puzzle-sudoku/
├── index.html          # 拼图游戏 · 原生JS版（现有，不动）
├── index2.html         # 拼图游戏 · WebGL版（现有，另一任务开发中）
├── sudoku.html         # ★ 数独游戏 · WebGL版（新增）
├── pixi.min.js         # PixiJS库（复用现有）
├── images/             # 拼图图片资源（数独不需要）
└── ...
```

> **命名说明**：数独游戏入口为 `sudoku.html`，与拼图游戏入口隔离，互不干扰。可在 `index.html` 和 `index2.html` 的导航栏中新增跳转链接（可选）。

### 1.4 设计原则

1. **逻辑与渲染分离**：数独核心逻辑（生成、求解、状态管理）与 PixiJS 渲染完全解耦，便于测试和未来迁移
2. **单文件自包含**：所有代码在 `sudoku.html` 中，仅依赖外部 `pixi.min.js`
3. **移动优先**：架构以触控操作为核心设计，桌面端为增强适配
4. **性能优先**：渲染分层管理，粒子系统可控开关，低端设备降级
5. **渐进增强**：核心功能不依赖 WebGL 特效，特效为增强层

---

## 2. 部署方案

### 2.1 部署架构

```
GitHub Repository (joyhou-hw/puzzle)
  │
  ├── main branch
  │     ├── index.html          → https://joyhou-hw.github.io/puzzle/
  │     ├── index2.html         → https://joyhou-hw.github.io/puzzle/index2.html
  │     ├── sudoku.html         → https://joyhou-hw.github.io/puzzle/sudoku.html  ★
  │     ├── pixi.min.js         → 库文件（复用）
  │     └── images/             → 图片资源
  │
  └── GitHub Pages
        └── 静态托管，无需构建
            ├── 访问数独：/puzzle/sudoku.html
            └── 导航跳转：在 index.html / index2.html 顶栏加入数独入口链接
```

### 2.2 部署流程

```bash
# 1. 本地开发完成后
git add sudoku.html
git commit -m "feat: add sudoku game (WebGL)"
git push origin main

# 2. GitHub Pages 自动部署（推送即生效）
# 3. 访问 https://joyhou-hw.github.io/puzzle/sudoku.html
```

### 2.3 部署特点

| 特点 | 说明 |
|------|------|
| 零构建 | 无 npm / webpack / vite，直接推送 HTML |
| 零后端 | 纯静态文件，localStorage 存本地 |
| CDN 加速 | GitHub Pages 自带 CDN |
| 版本管理 | Git 版本控制，支持回滚 |
| 并行开发 | `sudoku.html` 与 `index2.html` 独立文件，无冲突 |

---

## 3. 整体架构

### 3.1 架构分层

```
┌─────────────────────────────────────────────────┐
│                  UI 层 (DOM)                     │
│   顶栏 / 工具栏 / 数字面板 / 设置弹窗 / 通关弹窗    │
├─────────────────────────────────────────────────┤
│               渲染层 (PixiJS / WebGL)             │
│   网格渲染 · 单元格渲染 · 粒子系统 · 特效动画 · 背景 │
├─────────────────────────────────────────────────┤
│                逻辑层 (纯 JS)                     │
│   数独引擎 · 生成器 · 求解器 · 校验器 · 状态管理     │
├─────────────────────────────────────────────────┤
│              数据层 (localStorage)                │
│   进度存取 · 通关记录 · 设置持久化                   │
└─────────────────────────────────────────────────┘
```

### 3.2 模块总览

| 层 | 模块 | 职责 |
|----|------|------|
| UI | `TopBar` | 计时器、错误计数、暂停、设置 |
| UI | `ToolBar` | 撤销、笔记开关、提示、清除 |
| UI | `NumberPad` | 数字 / 字母选择面板 |
| UI | `Dialog` | 通关弹窗、设置弹窗、难度选择 |
| 渲染 | `GridRenderer` | 网格、单元格、宫边框绘制 |
| 渲染 | `CellRenderer` | 单元格内容、笔记、高亮、冲突渲染 |
| 渲染 | `ParticleEngine` | 粒子特效系统 |
| 渲染 | `FXManager` | 动画 / 过渡 / 反馈效果管理 |
| 渲染 | `BackgroundRenderer` | 背景粒子场 / 氛围效果 |
| 逻辑 | `SudokuEngine` | 数独核心状态管理 |
| 逻辑 | `Generator` | 谜题生成（回溯 + 挖洞） |
| 逻辑 | `Solver` | 求解器（回溯求解 + 唯一解验证） |
| 逻辑 | `Validator` | 冲突检测、完成判定 |
| 逻辑 | `HistoryManager` | 操作历史栈（撤销） |
| 数据 | `StorageManager` | localStorage 读写封装 |

### 3.3 架构关系图

```
                    ┌──────────┐
                    │  App     │ (应用入口/路由)
                    └────┬─────┘
           ┌─────────────┼──────────────┐
           ▼             ▼              ▼
     ┌──────────┐  ┌──────────┐  ┌──────────┐
     │ UIManager│  │GameRender│  │GameEngine│
     │  (DOM)   │  │ (PixiJS) │  │  (逻辑)   │
     └────┬─────┘  └────┬─────┘  └────┬─────┘
          │              │              │
          │   ┌──────────┤              │
          │   ▼          ▼              │
          │ ┌──────┐ ┌────────┐         │
          │ │TopBar│ │Grid    │         │
          │ │ToolBar│ │Renderer│         │
          │ │NumPad│ └───┬────┘         │
          │ └──────┘     │              │
          │        ┌─────┴──────┐       │
          │        ▼            ▼       │
          │   ┌────────┐  ┌─────────┐   │
          │   │Cell    │  │Particle │   │
          │   │Renderer│  │Engine   │   │
          │   └────────┘  └─────────┘   │
          │                             │
          └─────────────┬───────────────┘
                        ▼
                 ┌──────────────┐
                 │StorageManager│
                 │(localStorage) │
                 └──────────────┘
```

---

## 4. 核心数据结构

### 4.1 游戏配置

```javascript
const GridType = {
  SIZE_4:  { size: 4,  boxRows: 2, boxCols: 2, symbols: ['1','2','3','4'] },
  SIZE_6:  { size: 6,  boxRows: 2, boxCols: 3, symbols: ['1','2','3','4','5','6'] },
  SIZE_8:  { size: 8,  boxRows: 2, boxCols: 4, symbols: ['1','2','3','4','5','6','7','8'] },
  SIZE_9:  { size: 9,  boxRows: 3, boxCols: 3, symbols: ['1','2','3','4','5','6','7','8','9'] },
  SIZE_12: { size: 12, boxRows: 3, boxCols: 4, symbols: ['1','2','3','4','5','6','7','8','9','A','B','C'] },
  SIZE_16: { size: 16, boxRows: 4, boxCols: 4, symbols: ['1','2','3','4','5','6','7','8','9','A','B','C','D','E','F','G'] },
};

const Difficulty = {
  EASY:   { name: '简单', fillRatio: [0.50, 0.60] },
  MEDIUM: { name: '中等', fillRatio: [0.35, 0.45] },
  HARD:   { name: '困难', fillRatio: [0.25, 0.35] },
  EXPERT: { name: '专家', fillRatio: [0.20, 0.25] },
};
```

### 4.2 游戏状态

```javascript
class SudokuState {
  constructor(config) {
    this.config = config;              // { gridType, difficulty }
    this.size = config.gridType.size;  // 4, 6, 8, 9, 12, 16
    this.boxRows = config.gridType.boxRows;
    this.boxCols = config.gridType.boxCols;
    this.symbols = config.gridType.symbols;

    this.solution = [];                // 完整解：二维数组 [row][col] = symbol
    this.puzzle = [];                  // 谜题（带空格）：二维数组 [row][col] = symbol | 0
    this.current = [];                 // 当前网格：二维数组 [row][col] = symbol | 0
    this.notes = [];                   // 笔记：三维数组 [row][col][symbolIndex] = boolean
    this.given = [];                   // 是否预填：二维数组 [row][col] = boolean

    this.selected = null;              // { row, col } 当前选中格
    this.mistakes = 0;                 // 错误次数
    this.hintsUsed = 0;                // 已用提示数
    this.maxHints = 3;                 // 最大提示次数
    this.elapsedTime = 0;              // 已用时（秒）
    this.isPaused = false;             // 暂停状态
    this.isComplete = false;           // 完成状态
    this.noteMode = false;             // 笔记模式开关
  }
}
```

### 4.3 单元格状态

```javascript
// 每个单元格的渲染状态
interface CellState {
  row: number;
  col: number;
  value: number;          // 0 = 空, 1-N = 符号索引
  isGiven: boolean;       // 是否预填
  isSelected: boolean;    // 是否选中
  isInLine: boolean;      // 是否在选中格的行/列/宫
  hasSameValue: boolean;  // 是否与选中格同值
  hasConflict: boolean;   // 是否冲突
  notes: boolean[];       // 笔记标记数组
  // 动画状态
  animState: 'idle' | 'filling' | 'clearing' | 'conflict' | 'complete';
}
```

### 4.4 操作历史

```javascript
interface HistoryEntry {
  type: 'fill' | 'clear' | 'note_add' | 'note_remove' | 'hint';
  row: number;
  col: number;
  oldValue: number;       // 操作前的值
  newValue: number;       // 操作后的值
  oldNotes: boolean[];    // 操作前的笔记
  newNotes: boolean[];    // 操作后的笔记
  timestamp: number;
}
```

---

## 5. 核心算法设计

### 5.1 数独生成器

采用 **"生成完整解 → 挖洞"** 两步法：

```
Step 1: 生成完整解
  ├─ 初始化空网格
  ├─ 随机填充对角线宫（互不干扰）
  ├─ 回溯填充剩余格子
  └─ 得到一个有效的完整解

Step 2: 挖洞
  ├─ 计算需要挖洞数量 = N² × (1 - fillRatio)
  ├─ 随机选取格子顺序
  ├─ 逐个挖洞，每次挖洞后验证唯一解
  │    ├─ 移除该格数字
  │    ├─ 调用 Solver 求解
  │    └─ 若解唯一 → 保留挖洞；否则恢复
  └─ 达到目标挖洞数 → 输出谜题
```

### 5.2 求解器

```javascript
class Solver {
  // 回溯求解
  solve(grid, size, boxRows, boxCols) {
    // 找到下一个空格
    const empty = this.findEmpty(grid, size);
    if (!empty) return true;  // 全部填满，求解成功

    const [row, col] = empty;
    for (let num = 1; num <= size; num++) {
      if (this.isValid(grid, row, col, num, size, boxRows, boxCols)) {
        grid[row][col] = num;
        if (this.solve(grid, size, boxRows, boxCols)) return true;
        grid[row][col] = 0;  // 回溯
      }
    }
    return false;
  }

  // 验证放置是否合法
  isValid(grid, row, col, num, size, boxRows, boxCols) {
    // 检查行
    for (let c = 0; c < size; c++)
      if (grid[row][c] === num) return false;
    // 检查列
    for (let r = 0; r < size; r++)
      if (grid[r][col] === num) return false;
    // 检查宫
    const boxR = Math.floor(row / boxRows) * boxRows;
    const boxC = Math.floor(col / boxCols) * boxCols;
    for (let r = boxR; r < boxR + boxRows; r++)
      for (let c = boxC; c < boxC + boxCols; c++)
        if (grid[r][c] === num) return false;
    return true;
  }

  // 计算解的数量（最多到 limit 停止）
  countSolutions(grid, size, boxRows, boxCols, limit = 2) { ... }
}
```

### 5.3 唯一解验证

挖洞时确保谜题有且仅有一个解：

```javascript
verifyUnique(puzzle, size, boxRows, boxCols) {
  const count = solver.countSolutions(puzzle, size, boxRows, boxCols, 2);
  return count === 1;
}
```

### 5.4 性能优化策略

| 网格大小 | 生成策略 | 优化点 |
|---------|---------|--------|
| 4×4 / 6×6 | 标准回溯 | 即时完成 |
| 8×8 / 9×9 | 标准回溯 + 候选排序 | < 100ms |
| 12×12 | 回溯 + MRV（最小剩余值启发） | < 300ms |
| 16×16 | 回溯 + MRV + 随机化 + 限制挖洞验证范围 | < 500ms |

**MRV 启发式**：每次选择候选数最少的空格优先填充，大幅减少回溯次数。

**生成优化**：大网格（12+）可采用"模式变换法"——从预生成的种子解出发，通过行列交换、数字置换、宫交换等变换快速生成新解，再挖洞。

### 5.5 冲突检测

```javascript
class Validator {
  // 检测指定格是否有冲突
  checkCellConflict(state, row, col) {
    const value = state.current[row][col];
    if (value === 0) return false;

    // 检查行
    for (let c = 0; c < state.size; c++)
      if (c !== col && state.current[row][c] === value) return true;

    // 检查列
    for (let r = 0; r < state.size; r++)
      if (r !== row && state.current[r][col] === value) return true;

    // 检查宫
    const boxR = Math.floor(row / state.boxRows) * state.boxRows;
    const boxC = Math.floor(col / state.boxCols) * state.boxCols;
    for (let r = boxR; r < boxR + state.boxRows; r++)
      for (let c = boxC; c < boxC + state.boxCols; c++)
        if ((r !== row || c !== col) && state.current[r][c] === value) return true;

    return false;
  }

  // 检测整个网格的冲突
  getAllConflicts(state) {
    const conflicts = new Set();
    for (let r = 0; r < state.size; r++)
      for (let c = 0; c < state.size; c++)
        if (this.checkCellConflict(state, r, c))
          conflicts.add(`${r}_${c}`);
    return conflicts;
  }

  // 检测是否完成
  isComplete(state) {
    for (let r = 0; r < state.size; r++)
      for (let c = 0; c < state.size; c++) {
        if (state.current[r][c] === 0) return false;
        if (this.checkCellConflict(state, r, c)) return false;
      }
    return true;
  }
}
```

---

## 6. 渲染设计

### 6.1 PixiJS 应用结构

```javascript
// 应用初始化
const app = new PIXI.Application({
  width: canvasWidth,
  height: canvasHeight,
  backgroundColor: 0x12141a,
  antialias: true,
  resolution: window.devicePixelRatio || 1,
  autoDensity: true,
});

// 容器分层
const stage = app.stage;
const bgLayer = new PIXI.Container();       // 背景层（粒子场）
const gridLayer = new PIXI.Container();     // 网格层（边框、高亮）
const cellLayer = new PIXI.Container();     // 单元格层（数字、笔记）
const fxLayer = new PIXI.Container();       // 特效层（粒子、动画）
const uiOverlayLayer = new PIXI.Container(); // UI 覆盖层（暂停遮罩等）

stage.addChild(bgLayer, gridLayer, cellLayer, fxLayer, uiOverlayLayer);
```

### 6.2 网格渲染

```javascript
class GridRenderer {
  constructor(state, layer) {
    this.state = state;
    this.layer = layer;        // gridLayer
    this.cells = [];           // CellRenderer[row][col]
    this.gridSize = 0;         // 网格像素尺寸
    this.cellSize = 0;         // 单元格像素尺寸
    this.offsetX = 0;          // 网格水平偏移
    this.offsetY = 0;          // 网格垂直偏移
  }

  // 计算布局
  layout(canvasWidth, canvasHeight) {
    const availableSize = Math.min(canvasWidth - 32, canvasHeight - 200);
    this.gridSize = availableSize;
    this.cellSize = this.gridSize / this.state.size;
    this.offsetX = (canvasWidth - this.gridSize) / 2;
    this.offsetY = (canvasHeight - this.gridSize - 160) / 2;  // 留底部面板空间
  }

  // 渲染网格边框
  drawGrid() {
    const g = new PIXI.Graphics();
    // 外边框（粗）
    g.rect(this.offsetX, this.offsetY, this.gridSize, this.gridSize)
     .stroke({ width: 3, color: 0x2a2d34 });

    // 宫边框（粗）
    for (let i = 0; i <= this.state.size; i += this.state.boxCols) {
      g.moveTo(this.offsetX + i * this.cellSize, this.offsetY)
       .lineTo(this.offsetX + i * this.cellSize, this.offsetY + this.gridSize)
       .stroke({ width: 2, color: 0x3a3d44 });
    }
    for (let i = 0; i <= this.state.size; i += this.state.boxRows) {
      g.moveTo(this.offsetX, this.offsetY + i * this.cellSize)
       .lineTo(this.offsetX + this.gridSize, this.offsetY + i * this.cellSize)
       .stroke({ width: 2, color: 0x3a3d44 });
    }

    // 单元格边框（细）
    for (let i = 1; i < this.state.size; i++) {
      if (i % this.state.boxCols !== 0) {
        g.moveTo(this.offsetX + i * this.cellSize, this.offsetY)
         .lineTo(this.offsetX + i * this.cellSize, this.offsetY + this.gridSize)
         .stroke({ width: 1, color: 0x23272d });
      }
    }
    for (let i = 1; i < this.state.size; i++) {
      if (i % this.state.boxRows !== 0) {
        g.moveTo(this.offsetX, this.offsetY + i * this.cellSize)
         .lineTo(this.offsetX + this.gridSize, this.offsetY + i * this.cellSize)
         .stroke({ width: 1, color: 0x23272d });
      }
    }
    this.layer.addChild(g);
  }

  // 创建单元格渲染器
  createCells() {
    for (let r = 0; r < this.state.size; r++) {
      this.cells[r] = [];
      for (let c = 0; c < this.state.size; c++) {
        const cell = new CellRenderer(this.state, r, c, this.cellLayer);
        cell.setPosition(
          this.offsetX + c * this.cellSize,
          this.offsetY + r * this.cellSize
        );
        cell.setSize(this.cellSize);
        this.cells[r][c] = cell;
      }
    }
  }
}
```

### 6.3 单元格渲染

```javascript
class CellRenderer {
  constructor(state, row, col, layer) {
    this.state = state;
    this.row = row;
    this.col = col;
    this.layer = layer;

    // 容器
    this.container = new PIXI.Container();
    this.layer.addChild(this.container);

    // 背景高亮
    this.bg = new PIXI.Graphics();
    this.container.addChild(this.bg);

    // 数字文本
    this.text = new PIXI.Text();
    this.text.anchor.set(0.5);
    this.container.addChild(this.text);

    // 笔记文本（九宫格小数字）
    this.notesContainer = new PIXI.Container();
    this.container.addChild(this.notesContainer);

    // 光效层
    this.glow = new PIXI.Graphics();
    this.container.addChild(this.glow);
  }

  // 更新渲染
  update(cellState) {
    this.drawBackground(cellState);
    this.drawText(cellState);
    this.drawNotes(cellState);
    this.drawGlow(cellState);
  }

  drawBackground(cellState) {
    this.bg.clear();
    let color = 0x1a1d24;  // 默认背景
    if (cellState.isSelected) color = 0x0fdc7820;       // 选中：绿色半透
    else if (cellState.hasConflict) color = 0xff6b5e30;  // 冲突：红色半透
    else if (cellState.isInLine) color = 0x2a2d34;       // 行列宫：稍亮
    if (cellState.hasSameValue) color = 0x0fdc7810;      // 同值：绿色微透
    this.bg.rect(0, 0, this.size, this.size).fill(color);
  }

  drawText(cellState) {
    if (cellState.value === 0) {
      this.text.text = '';
      return;
    }
    const symbol = this.state.symbols[cellState.value - 1];
    this.text.text = symbol;
    this.text.style = {
      fontFamily: 'SF Pro Display, PingFang SC, sans-serif',
      fontSize: this.size * 0.5,
      fontWeight: 'bold',
      fill: cellState.isGiven ? 0xe5e5e5 : 0x0fdc78,  // 预填白色，玩家填绿色
    };
    this.text.x = this.size / 2;
    this.text.y = this.size / 2;
  }

  // ... drawNotes, drawGlow 等
}
```

### 6.4 粒子系统

```javascript
class ParticleEngine {
  constructor(app, layer) {
    this.app = app;
    this.layer = layer;
    this.particles = [];
    this.enabled = true;  // 受设置控制
  }

  // 数字填入粒子
  burst(x, y, color = 0x0fdc78, count = 12) {
    if (!this.enabled) return;
    for (let i = 0; i < count; i++) {
      const p = new PIXI.Graphics();
      p.circle(0, 0, 2 + Math.random() * 2).fill(color);
      p.x = x;
      p.y = y;

      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 2 + Math.random() * 3;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = 1.0;
      p.decay = 0.02 + Math.random() * 0.02;

      this.layer.addChild(p);
      this.particles.push(p);
    }
  }

  // 冲突粒子（红色消散）
  conflictBurst(x, y) {
    this.burst(x, y, 0xff6b5e, 8);
  }

  // 完成行/列/宫流光
  sweepLine(startX, startY, endX, endY, color) { ... }

  // 通关烟花
  fireworks() { ... }

  // 每帧更新
  update(delta) {
    if (!this.enabled) return;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.vy += 0.1 * delta;  // 重力
      p.life -= p.decay * delta;
      p.alpha = Math.max(0, p.life);
      p.scale.set(p.life);
      if (p.life <= 0) {
        this.layer.removeChild(p);
        p.destroy();
        this.particles.splice(i, 1);
      }
    }
  }
}
```

### 6.5 特效管理器

```javascript
class FXManager {
  constructor(app, gridRenderer, particleEngine) {
    this.app = app;
    this.grid = gridRenderer;
    this.particles = particleEngine;
  }

  // 数字填入动画
  animateFill(row, col, isCorrect) {
    const cell = this.grid.cells[row][col];
    const x = cell.container.x + cell.size / 2;
    const y = cell.container.y + cell.size / 2;

    // 弹跳缩放
    this.app.ticker.addOnce(() => {
      cell.container.scale.set(0.3);
      this.animateScale(cell.container, 1.0, 200, 'easeOutBack');
    });

    // 粒子
    if (isCorrect) {
      this.particles.burst(x, y, 0x0fdc78, 12);
    } else {
      this.particles.conflictBurst(x, y);
      // 震动
      this.shake(cell.container, 5, 200);
    }
  }

  // 选中脉冲
  pulseSelected(cell) {
    // sin(t) 透明度循环动画
    const glow = cell.glow;
    let t = 0;
    const tickerFn = (delta) => {
      t += delta * 0.1;
      glow.clear();
      glow.rect(0, 0, cell.size, cell.size)
          .stroke({ width: 2, color: 0x0fdc78, alpha: 0.3 + Math.sin(t) * 0.3 });
    };
    this.app.ticker.add(tickerFn);
    cell._pulseTicker = tickerFn;  // 保存引用以便清除
  }

  // 完成行流光
  completeRow(row) { ... }

  // 完成宫爆发
  completeBox(boxIndex) { ... }

  // 通关全屏特效
  completeAll() { ... }

  // 通用缩放动画
  animateScale(obj, target, duration, easing) { ... }

  // 震动动画
  shake(obj, intensity, duration) { ... }
}
```

### 6.6 背景渲染

```javascript
class BackgroundRenderer {
  constructor(app, layer) {
    this.app = app;
    this.layer = layer;
    this.particles = [];
    this.init();
  }

  init() {
    // 创建缓慢流动的微光粒子场
    const count = 30;
    for (let i = 0; i < count; i++) {
      const p = new PIXI.Graphics();
      p.circle(0, 0, 1 + Math.random() * 2).fill(0x0fdc7810);
      p.x = Math.random() * this.app.screen.width;
      p.y = Math.random() * this.app.screen.height;
      p.vx = (Math.random() - 0.5) * 0.3;
      p.vy = (Math.random() - 0.5) * 0.3;
      p.alpha = 0.1 + Math.random() * 0.2;
      this.layer.addChild(p);
      this.particles.push(p);
    }
  }

  update(delta) {
    const w = this.app.screen.width;
    const h = this.app.screen.height;
    for (const p of this.particles) {
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;
    }
  }
}
```

---

## 7. UI 设计

### 7.1 DOM 结构

```html
<body>
  <!-- 顶栏 -->
  <div id="topbar">
    <button id="btn-back">← 返回</button>
    <span id="timer">00:00</span>
    <span id="mistakes">0/3</span>
    <button id="btn-pause">⏸</button>
    <button id="btn-settings">⚙</button>
  </div>

  <!-- WebGL Canvas 容器 -->
  <div id="game-canvas"></div>

  <!-- 工具栏 -->
  <div id="toolbar">
    <button id="btn-undo">↶ 撤销</button>
    <button id="btn-note">✎ 笔记</button>
    <button id="btn-hint">💡 提示</button>
    <button id="btn-erase">✕ 清除</button>
  </div>

  <!-- 数字面板 -->
  <div id="number-pad"></div>

  <!-- 弹窗 -->
  <div id="dialog-overlay"></div>
</body>
```

### 7.2 交互绑定

UI 层通过事件与逻辑层 / 渲染层通信：

```javascript
// 数字面板点击
numberPad.on('select', (symbolIndex) => {
  if (state.selected) {
    if (state.noteMode) {
      engine.toggleNote(state.selected.row, state.selected.col, symbolIndex);
    } else {
      engine.fill(state.selected.row, state.selected.col, symbolIndex);
    }
    render.updateAll();
    storage.save(state);
  }
});

// Canvas 点击（通过 PixiJS 事件系统）
gridLayer.interactive = true;
gridLayer.on('pointerdown', (e) => {
  const cell = hitTestCell(e.global.x, e.global.y);
  if (cell) {
    engine.select(cell.row, cell.col);
    render.updateAll();
  }
});
```

### 7.3 难度选择界面

```html
<!-- 进入游戏前 -->
<div id="difficulty-select">
  <h2>选择网格</h2>
  <div class="grid-options">
    <button data-size="4">4×4</button>
    <button data-size="6">6×6</button>
    <button data-size="8">8×8</button>
    <button data-size="9">9×9</button>
    <button data-size="12">12×12</button>
    <button data-size="16">16×16</button>
  </div>

  <h2>选择难度</h2>
  <div class="difficulty-options">
    <button data-diff="easy">简单</button>
    <button data-diff="medium">中等</button>
    <button data-diff="hard">困难</button>
    <button data-diff="expert">专家</button>
  </div>

  <button id="btn-start">开始游戏</button>
  <button id="btn-continue">继续上次</button>
</div>
```

---

## 8. 游戏流程与状态机

### 8.1 应用状态

```
                 ┌──────────┐
                 │ 难度选择  │ ← 初始状态
                 └─────┬────┘
                       │ 开始
                       ▼
                 ┌──────────┐
          ┌──────│  游戏中   │──────┐
          │      └─────┬────┘      │
          │ 暂停       │ 完成      │ 返回
          ▼            ▼           │
     ┌──────────┐ ┌──────────┐    │
     │  暂停    │ │  通关    │    │
     └─────┬────┘ └─────┬────┘    │
           │ 继续       │ 再来    │
           └────────────┘         │
                                   ▼
                             ┌──────────┐
                             │ 难度选择  │
                             └──────────┘
```

### 8.2 状态机

```javascript
const GameState = {
  DIFFICULTY_SELECT: 'difficulty_select',
  GENERATING: 'generating',
  PLAYING: 'playing',
  PAUSED: 'paused',
  COMPLETE: 'complete',
};

class GameController {
  constructor() {
    this.state = GameState.DIFFICULTY_SELECT;
    this.engine = null;
    this.renderer = null;
  }

  startGame(gridType, difficulty) {
    this.state = GameState.GENERATING;
    showLoading();

    // 异步生成（避免阻塞 UI）
    setTimeout(() => {
      this.engine = new SudokuEngine({ gridType, difficulty });
      this.engine.generate();

      this.renderer = new GameRenderer(this.engine.state);
      this.renderer.init();

      this.state = GameState.PLAYING;
      startTimer();
    }, 0);
  }

  pause() {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
      this.renderer.showPauseOverlay();
      stopTimer();
    }
  }

  resume() {
    if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      this.renderer.hidePauseOverlay();
      startTimer();
    }
  }

  onComplete() {
    this.state = GameState.COMPLETE;
    stopTimer();
    this.renderer.showCompleteEffect();
    saveRecord(this.engine.state);
    showCompleteDialog();
  }
}
```

---

## 9. 响应式适配设计

### 9.1 尺寸计算

```javascript
function calculateLayout(screenWidth, screenHeight, gridSize) {
  const isPortrait = screenHeight > screenWidth;
  const safeTop = getSafeAreaTop();
  const safeBottom = getSafeAreaBottom();

  const topbarHeight = 48 + safeTop;
  const toolbarHeight = 48;
  const numberPadHeight = isPortrait
    ? calculateNumberPadHeight(gridSize, screenWidth)
    : 0;  // 横屏面板在右侧
  const padding = 16;

  // 可用区域
  const availableWidth = isPortrait
    ? screenWidth - padding * 2
    : screenWidth - calculateNumberPadWidth(gridSize, screenHeight) - padding * 3;
  const availableHeight = isPortrait
    ? screenHeight - topbarHeight - toolbarHeight - numberPadHeight - padding * 3
    : screenHeight - topbarHeight - padding * 2;

  // 网格尺寸取较小值
  const gridPixelSize = Math.min(availableWidth, availableHeight);
  const cellPixelSize = gridPixelSize / gridSize;

  return {
    gridPixelSize,
    cellPixelSize,
    offsetX: (availableWidth - gridPixelSize) / 2 + padding,
    offsetY: isPortrait
      ? topbarHeight + (availableHeight - gridPixelSize) / 2
      : topbarHeight + (availableHeight - gridPixelSize) / 2,
  };
}
```

### 9.2 旋转适配

```javascript
window.addEventListener('resize', () => {
  const layout = calculateLayout(
    window.innerWidth,
    window.innerHeight,
    state.size
  );
  app.renderer.resize(window.innerWidth, window.innerHeight);
  renderer.updateLayout(layout);
});
```

### 9.3 数字面板布局

| 网格 | 竖屏 | 横屏 |
|------|------|------|
| 4×4 | 1 行 4 按钮 | 1 列 4 按钮 |
| 9×9 | 1 行 9 按钮 | 3 行 3 按钮 |
| 16×16 | 2 行 8 按钮 | 2 列 8 按钮 |

---

## 10. 数据存储设计

```javascript
class StorageManager {
  static KEYS = {
    PROGRESS: 'sudoku_progress_v1',
    RECORDS: 'sudoku_records_v1',
    SETTINGS: 'sudoku_settings_v1',
  };

  static saveProgress(state) {
    const data = {
      config: state.config,
      puzzle: state.puzzle,
      solution: state.solution,
      current: state.current,
      notes: state.notes,
      given: state.given,
      elapsedTime: state.elapsedTime,
      mistakes: state.mistakes,
      hintsUsed: state.hintsUsed,
      history: state.history,
      updatedAt: Date.now(),
    };
    try {
      localStorage.setItem(this.KEYS.PROGRESS, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save progress:', e);
    }
  }

  static loadProgress() {
    try {
      const data = localStorage.getItem(this.KEYS.PROGRESS);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  }

  static clearProgress() {
    localStorage.removeItem(this.KEYS.PROGRESS);
  }

  static saveRecord(record) {
    const records = this.loadRecords();
    records.push({ ...record, completedAt: Date.now() });
    localStorage.setItem(this.KEYS.RECORDS, JSON.stringify(records));
  }

  static loadRecords() {
    try {
      const data = localStorage.getItem(this.KEYS.RECORDS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  static saveSettings(settings) { ... }
  static loadSettings() { ... }
}
```

---

## 11. 错误处理与降级

### 11.1 WebGL 降级

```javascript
function initRenderer() {
  // 检测 WebGL 支持
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');

  if (!gl) {
    // 降级：PixiJS 自动使用 Canvas 2D
    console.warn('WebGL not supported, falling back to Canvas 2D');
    return initCanvas2DRenderer();
  }

  // 正常 WebGL 初始化
  return initWebGLRenderer();
}
```

### 11.2 性能降级

```javascript
// 检测帧率，自动降级
let frameTimes = [];
app.ticker.add((delta) => {
  frameTimes.push(performance.now());
  if (frameTimes.length > 60) {
    const avgFrame = (frameTimes[frameTimes.length-1] - frameTimes[0]) / 60;
    if (avgFrame > 33) {  // < 30 FPS
      // 降低粒子数量
      particleEngine.enabled = false;
      backgroundRenderer.enabled = false;
    }
    frameTimes = [];
  }
});
```

### 11.3 存储异常处理

- localStorage 写入失败（容量超限 / 隐私模式）：捕获异常，提示"进度无法保存"
- JSON 解析失败：视为无存档，不崩溃
- 版本迁移：键名带 `_v1` 后缀，未来结构变更时新增 `_v2`，读取旧版数据做迁移

---

## 12. 代码组织

### 12.1 文件结构（单文件内）

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="...">
  <title>数独 · WebGL</title>
  <script src="pixi.min.js"></script>
  <style>
    /* === CSS === */
    /* 1. 变量与重置 */
    /* 2. 顶栏 */
    /* 3. 工具栏 */
    /* 4. 数字面板 */
    /* 5. 弹窗 */
    /* 6. 难度选择 */
    /* 7. 响应式 */
  </style>
</head>
<body>
  <!-- DOM 结构 -->

  <script>
    // === JavaScript ===
    // 1. 常量定义（GridType, Difficulty）
    // 2. 数据层：StorageManager
    // 3. 逻辑层：Solver, Generator, Validator, HistoryManager, SudokuEngine
    // 4. 渲染层：BackgroundRenderer, GridRenderer, CellRenderer, ParticleEngine, FXManager, GameRenderer
    // 5. UI 层：TopBar, ToolBar, NumberPad, Dialog, DifficultySelect
    // 6. 控制层：GameController（状态机、流程编排）
    // 7. 初始化：App
  </script>
</body>
</html>
```

### 12.2 模块封装

所有模块使用 IIFE 或 class 封装，避免全局污染：

```javascript
(function() {
  'use strict';

  // 常量
  const GridType = { ... };

  // 数据层
  class StorageManager { ... }

  // 逻辑层
  class Solver { ... }
  class Generator { ... }

  // 渲染层
  class GridRenderer { ... }

  // ... 入口
  class App {
    constructor() { ... }
    init() { ... }
  }

  // 启动
  window.addEventListener('DOMContentLoaded', () => {
    new App().init();
  });
})();
```

---

## 13. 开发计划

| 阶段 | 内容 | 预估工时 |
|------|------|---------|
| P1 | 数独核心引擎（生成 / 求解 / 校验）+ 基础渲染 | 核心优先 |
| P2 | 6 种网格 + 4 档难度 + 笔记模式 + 撤销 / 提示 | 功能完整 |
| P3 | 粒子系统 + 动画反馈 + 背景效果 | 视觉增强 |
| P4 | 响应式适配 + 进度存储 + 通关记录 | 体验完善 |
| P5 | 性能优化 + 降级方案 + 细节打磨 | 打磨上线 |

---

## 14. 技术风险与对策

| 风险 | 影响 | 对策 |
|------|------|------|
| 16×16 生成耗时长 | 等待体验差 | 异步生成 + 加载动画；预生成种子解 |
| 手机端 WebGL 性能不足 | 帧率下降 | 粒子数量动态调整；低端设备降级 |
| localStorage 容量限制 | 存储失败 | 捕获异常 + 提示；数据压缩 |
| 大网格笔记可读性差 | 体验下降 | 笔记字号自适应；16×16 可选隐藏笔记 |
| PixiJS 库体积 | 加载时间 | 复用现有 `pixi.min.js`（已压缩） |
