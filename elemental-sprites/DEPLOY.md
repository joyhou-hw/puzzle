# 部署说明

## 构建并部署到 GitHub Pages

```bash
# 1. 安装依赖（首次）
npm install

# 2. 构建生产版本
npm run build

# 3. dist/ 目录即为可部署的静态文件
#    提交 dist/ 到仓库即可通过 GitHub Pages 访问
```

## 访问路径

- 游戏入口: `elemental-sprites/dist/index.html`
- 从菜单页跳转: `menu.html` → 元素精灵卡片

## 技术栈

- Phaser 3.90.0 (WebGL 游戏框架)
- TypeScript 5.x
- Vite 5.x (构建工具)
- 静态托管，无服务端依赖
- 数据存储: localStorage

## 与仓库中其他游戏的关系

| 游戏 | 框架 | 构建方式 | 托管 |
|------|------|----------|------|
| 拼图/数独/连连看/消消乐/钻石 | PixiJS | 单 HTML 文件 | GitHub Pages |
| 元素精灵 | Phaser 3 | Vite build → dist/ | GitHub Pages |

所有游戏均通过 GitHub Pages 静态托管，无服务端交互，数据存在本地。
