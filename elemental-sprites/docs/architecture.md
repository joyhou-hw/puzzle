# 《元素精灵：魔法射击》架构文档

> 版本：1.0.0 | 更新日期：2026-12-28

## 1. 总体架构图

```mermaid
graph TB
    subgraph "入口层"
        A[index.html] --> B[main.ts]
    end

    subgraph "Phaser 游戏实例"
        B --> C[Phaser.Game]
        C --> SM[SceneManager]
    end

    subgraph "场景管理"
        SM --> S1[BootScene]
        SM --> S2[PreloadScene]
        SM --> S3[MenuScene]
        SM --> S4[GameScene]
        SM --> S5[PauseScene]
        SM --> S6[GameOverScene]
        SM --> S7[SettingsScene]
    end

    subgraph "GameScene 核心系统"
        S4 --> GS[GameManager]
        GS --> ES[EnemySystem]
        GS --> PS[ProjectileSystem]
        GS --> PL[PlayerController]
        GS --> DM[DropSystem]
        GS --> US[UpgradeSystem]
        GS --> WS[WaveSystem]
        GS --> CS[CollisionSystem]
        GS --> EL[ElementSystem]
        GS --> SP[SpellSystem]
        GS --> RT[ReactionTable]
        GS --> HUD[HUDManager]
        GS --> AUD[AudioManager]
        GS --> SAV[SaveManager]
    end

    subgraph "输入层"
        PL --> KB[KeyboardMouse]
        PL --> TC[TouchJoystick]
        PL --> TS[TiltSensor]
    end

    subgraph "配置数据"
        CFG[config/spells.ts]
        CFG --> EN[config/enemies.ts]
        CFG --> WV[config/waves.ts]
        CFG --> DR[config/drops.ts]
        CFG --> BF[config/blessings.ts]
        CFG --> EL_CFG[config/elements.ts]
    end
```

## 2. 目录结构

```
elemental-sprites/
├── docs/
│   ├── requirements.md
│   ├── architecture.md
│   ├── plan.md
│   └── adr/
│       ├── adr-001-framework-selection.md
│       ├── adr-002-gravity-control.md
│       ├── adr-003-auto-cast.md
│       ├── adr-004-object-pool.md
│       ├── adr-005-collision-spatial-hash.md
│       └── adr-006-element-reaction.md
├── src/
│   ├── config/
│   │   ├── spells.ts
│   │   ├── enemies.ts
│   │   ├── waves.ts
│   │   ├── drops.ts
│   │   ├── blessings.ts
│   │   └── elements.ts
│   ├── scenes/
│   │   ├── BootScene.ts
│   │   ├── PreloadScene.ts
│   │   ├── MenuScene.ts
│   │   ├── GameScene.ts
│   │   ├── PauseScene.ts
│   │   ├── GameOverScene.ts
│   │   └── SettingsScene.ts
│   ├── systems/
│   │   ├── GameManager.ts
│   │   ├── EnemySystem.ts
│   │   ├── ProjectileSystem.ts
│   │   ├── PlayerController.ts
│   │   ├── DropSystem.ts
│   │   ├── UpgradeSystem.ts
│   │   ├── WaveSystem.ts
│   │   ├── CollisionSystem.ts
│   │   ├── ElementSystem.ts
│   │   ├── SpellSystem.ts
│   │   ├── ReactionTable.ts
│   │   ├── HUDManager.ts
│   │   ├── AudioManager.ts
│   │   └── SaveManager.ts
│   ├── input/
│   │   ├── KeyboardMouse.ts
│   │   ├── TouchJoystick.ts
│   │   └── TiltSensor.ts
│   ├── objects/
│   │   ├── Player.ts
│   │   ├── Enemy.ts
│   │   ├── Projectile.ts
│   │   ├── DropItem.ts
│   │   └── FloatingText.ts
│   ├── pools/
│   │   ├── EnemyPool.ts
│   │   ├── ProjectilePool.ts
│   │   └── ParticlePool.ts
│   ├── utils/
│   │   ├── SpatialHash.ts
│   │   ├── MathUtils.ts
│   │   └── TextureGenerator.ts
│   ├── types/
│   │   └── index.ts
│   ├── main.ts
│   └── vite-env.d.ts
├── tests/
│   ├── tiltSensor.test.ts
│   ├── spatialHash.test.ts
│   ├── waveSystem.test.ts
│   ├── collisionSystem.test.ts
│   ├── reactionTable.test.ts
│   ├── spellSystem.test.ts
│   └── upgradeSystem.test.ts
├── public/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .eslintrc.cjs
├── .prettierrc
└── README.md
```

## 3. 场景管理

| 场景 | 职责 | 生命周期 |
|------|------|----------|
| BootScene | 初始化 Phaser 配置、生成纹理 | 启动时执行一次 |
| PreloadScene | 加载/生成所有纹理资源 | Boot 后执行 |
| MenuScene | 主菜单、开始/设置入口 | 玩家交互 |
| GameScene | 核心游戏循环 | 主游戏场景 |
| PauseScene | 暂停覆盖层 | 叠加在 GameScene |
| GameOverScene | 结算画面 | 玩家死亡后 |
| SettingsScene | 设置界面 | 从菜单/暂停进入 |

### 场景流转

```
BootScene → PreloadScene → MenuScene
  → GameScene ⇄ PauseScene
  → GameOverScene → MenuScene
MenuScene / PauseScene → SettingsScene
```

## 4. 渲染层

### 4.1 WebGL 批处理

- 使用 Phaser 3 默认 WebGL 渲染器
- 同纹理精灵自动批处理
- 使用纹理图集减少 draw call

### 4.2 纹理生成

- MVP 阶段使用 `TextureGenerator` 程序生成圆形/发光纹理
- 玩家：发光圆 + 元素颜色
- 敌人：不同颜色的圆形/多边形
- 弹道：发光圆形 + 拖尾粒子
- 后续可替换为美术素材

### 4.3 粒子系统

- 使用 Phaser 3 内置 ParticleEmitter
- 法术命中粒子、元素反应粒子、拖尾粒子
- 粒子数量按设备降级

### 4.4 相机震动

- 使用 Phaser camera.shake()
- 元素反应/爆炸触发短促震动
- 可在设置中关闭

### 4.5 对象池

- ProjectilePool：复用法术弹
- EnemyPool：复用敌人对象
- ParticlePool：复用粒子
- FloatingTextPool：复用飘字
- 池通过预分配 + 激活/失活管理，避免 GC 压力

## 5. 逻辑层

### 5.1 固定时间步

- 使用 Phaser 的 `update(time, delta)` 循环
- 逻辑以 delta 毫秒推进
- 关键逻辑（移动、碰撞）使用固定步长子步进

### 5.2 轻量 ECS / 组件

- 不使用完整 ECS 框架，采用轻量组件模式
- Entity 基类持有 Phaser.GameObjects
- 组件：Health、Movement、Combat、ElementAffinity、StatusEffect
- 系统遍历组件列表更新

### 5.3 状态机

- 敌人 AI 使用简单状态机：Idle → Chase → Attack → Dead
- 游戏全局状态：Menu → Playing → Paused → GameOver

## 6. 输入层

### 6.1 键盘鼠标（桌面）

- `KeyboardMouse` 封装 Phaser Input 键盘和鼠标事件
- WASD/方向键 → 移动向量
- 鼠标位置 → 瞄准方向
- 左键 → 施法
- 数字键/滚轮 → 切换元素

### 6.2 触控双摇杆（fallback）

- `TouchJoystick` 实现虚拟摇杆
- 左半屏 → 移动摇杆
- 右半屏 → 瞄准/施法摇杆
- 多点触控支持

### 6.3 重力传感器

- `TiltSensor` 使用 `DeviceOrientationEvent`
- beta（前后倾斜）→ Y 轴
- gamma（左右倾斜）→ X 轴
- 处理流程：
  1. 检测安全上下文（`window.isSecureContext`）
  2. 请求权限（`DeviceOrientationEvent.requestPermission()`）
  3. 采集零点（校准）
  4. 应用死区 → 低通滤波 → 灵敏度映射 → 限幅
  5. 输出归一化移动向量

### 6.4 输入优先级

```
桌面 → KeyboardMouse（自动检测）
移动端 → TiltSensor（优先）→ TouchJoystick（fallback）
手动切换：设置中可强制指定控制方式
```

## 7. 元素系统

### 7.1 ElementSystem

- 管理四元素状态
- 玩家当前激活元素
- 元素亲和度（每个元素的增益倍率）
- 元素切换冷却

### 7.2 SpellSystem

- 管理法术施放逻辑
- 冷却检查
- 魔力消耗检查
- 弹道创建（从对象池）
- 法术升级（祝福影响）

### 7.3 ReactionTable

- 元素反应规则表（数据驱动）
- 输入：两种元素 → 输出：反应效果
- 反应触发时机：敌人身上的附着元素被不同元素法术命中
- 反应效果：额外伤害 + 特殊效果（范围扩大、连锁、麻痹等）

```typescript
// 反应表结构
const REACTION_TABLE: Record<string, ReactionEntry> = {
  'fire+wind': { name: '扩散', damageBonus: 1.5, effect: 'spread_burn', radius: 80 },
  'water+lightning': { name: '感电', damageBonus: 1.3, effect: 'chain_stun', chainCount: 3 },
  'fire+water': { name: '蒸发', damageBonus: 1.8, effect: 'clear_cold', extraDamage: 20 },
};
```

### 7.4 UpgradeSystem

- 管理升级三选一祝福
- 从祝福池随机抽取 3 个
- 应用祝福效果到玩家属性
- 祝福可叠加/叠加规则

## 8. 碰撞系统

### 8.1 空间哈希网格

- 使用 `SpatialHash` 避免全量 O(n²) 碰撞检测
- 网格大小 = 最大碰撞半径 * 2
- 每帧重建哈希表，查询只检查同格和相邻格的对象
- 适用场景：弹道 vs 敌人、敌人 vs 玩家、拾取范围检测

### 8.2 碰撞分组

| 组 A | 组 B | 检测方式 |
|------|------|----------|
| 弹道 | 敌人 | 空间哈希 + 圆形碰撞 |
| 敌人 | 玩家 | 空间哈希 + 圆形碰撞 |
| 掉落物 | 玩家 | 距离检测（拾取范围） |
| 敌人弹幕 | 玩家 | 空间哈希 + 圆形碰撞 |

## 9. 数据驱动配置

所有游戏数值放 `src/config/`，不硬编码：

| 配置文件 | 内容 |
|----------|------|
| `spells.ts` | 四元素法术配置 |
| `enemies.ts` | 敌人类型与属性 |
| `waves.ts` | 波次生成规则 |
| `drops.ts` | 掉落物配置 |
| `blessings.ts` | 祝福配置 |
| `elements.ts` | 元素定义与反应表 |

## 10. 音频与存档模块

### 10.1 AudioManager

- 使用 Phaser 3 Sound 或 Web Audio API
- MVP 阶段使用程序生成简单音效（ oscillator ）
- 音量控制：BGM / SFX 独立
- 音效触发：施法、命中、反应、升级、拾取、死亡

### 10.2 SaveManager

- 使用 `localStorage`
- 保存设置、最高分、解锁状态
- 自动保存（每局结束）
- 序列化/反序列化带版本号

## 11. 性能预算与降级策略

### 11.1 性能预算

| 对象类型 | 高性能设备 | 低性能设备 |
|----------|-----------|-----------|
| 敌人 | ≤150 | ≤80 |
| 弹道 | ≤400 | ≤200 |
| 粒子 | ≤250 | ≤100 |
| 帧率目标 | 60fps | 30fps |

### 11.2 降级策略

- 启动时检测设备性能（navigator.hardwareConcurrency、设备像素比、屏幕尺寸）
- 低性能设备：降低粒子数、减少同屏敌人上限、降低渲染分辨率
- 帧率监控：连续低于 30fps 时触发降级
- 降级操作：关闭粒子、减少粒子发射器、降低弹道拖尾

## 12. 测试策略

### 12.1 单元测试（Vitest）

| 测试目标 | 测试文件 | 覆盖内容 |
|----------|----------|----------|
| 倾斜映射 | tiltSensor.test.ts | 死区、滤波、校准、限幅 |
| 空间哈希 | spatialHash.test.ts | 插入、查询、碰撞检测 |
| 波次生成 | waveSystem.test.ts | 波次递增、敌人池、难度曲线 |
| 碰撞检测 | collisionSystem.test.ts | 圆形碰撞、分组、效率 |
| 元素反应 | reactionTable.test.ts | 反应触发、效果应用 |
| 法术系统 | spellSystem.test.ts | 冷却、魔力消耗、伤害计算 |
| 祝福效果 | upgradeSystem.test.ts | 祝福应用、叠加规则 |

### 12.2 冒烟测试（Playwright，后续）

- 启动游戏 → 进入主菜单 → 开始游戏 → 施法 → 击杀敌人 → 升级 → 死亡 → 结算

## 13. 关键 ADR

### ADR-001：框架选择 — Phaser 3

- **决策**：使用 Phaser 3 作为游戏引擎
- **理由**：成熟的 2D 游戏框架，内置场景管理、输入、粒子、音频、物理；WebGL 渲染器性能好；TypeScript 支持完善
- **替代方案**：PixiJS（更轻量但需自建场景管理）、纯 Canvas（性能不足）

### ADR-002：重力控制实现

- **决策**：使用 DeviceOrientationEvent + beta/gamma + 低通滤波
- **理由**：兼容 iOS Safari 13+ 权限流程；beta/gamma 足以计算水平倾斜
- **关键点**：必须用户手势触发权限请求；零点校准消除设备偏差

### ADR-003：自动施法策略

- **决策**：移动端默认自动瞄准最近敌人 + 自动施法
- **理由**：触屏设备双摇杆操作复杂，自动施法降低操作门槛
- **限制**：自动施法遵守冷却和魔力消耗规则，不会无限制连发

### ADR-004：对象池

- **决策**：为弹道、敌人、粒子、飘字实现对象池
- **理由**：割草游戏同屏对象多，频繁创建/销毁导致 GC 卡顿

### ADR-005：碰撞方案 — 空间哈希

- **决策**：使用空间哈希网格进行碰撞检测
- **理由**：O(n²) 全量检测在 150 敌人 + 400 弹道时不可接受；空间哈希降为接近 O(n)

### ADR-006：元素反应实现

- **决策**：使用数据驱动的反应表 + 敌人附着元素状态
- **理由**：反应规则可配置、可扩展；附着元素状态简单且直观
