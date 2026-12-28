# 元素精灵：魔法射击 (Elemental Sprites)

2D 俯视角割草射击游戏 + 轻度 Roguelite 祝福构建

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 测试
npm run test

# 代码检查
npm run lint
```

## 技术栈

- TypeScript + Vite
- Phaser 3 (WebGL 渲染)
- Vitest (单元测试)
- ESLint + Prettier

## 操作说明

### 桌面
- WASD/方向键：移动
- 鼠标：瞄准
- 左键：施法
- 1-4/滚轮：切换元素
- ESC/P：暂停

### 手机
- 重力控制：水平端着手机倾斜移动（需授权）
- 自动瞄准 + 自动施法
- fallback：双摇杆触控

## 元素系统

| 元素 | 法术 | 效果 |
|------|------|------|
| 火 | 火球 | 范围爆炸 + 灼烧 |
| 水 | 冰锥 | 减速/寒冷 |
| 风 | 风刃 | 穿透 + 击退 |
| 雷 | 闪电链 | 连锁弹射 |

### 元素反应
- 火 + 风 = 扩散
- 水 + 雷 = 感电
- 火 + 水 = 蒸发
