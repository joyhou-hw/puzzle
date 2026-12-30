# 《元素精灵：魔法射击》架构文档

> 版本：2.1.0 | 更新日期：2026-12-30

## 1. 总体架构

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
        SM --> S5[SettingsScene]
    end

    subgraph "GameScene 核心系统"
        S4 --> ES[EnemySystem]
        S4 --> BS[BulletSystem]
        S4 --> WS[WaveSystem]
        S4 --> DM[DropSystem]
        S4 --> US[UpgradeSystem]
        S4 --> PU[PowerUpSystem]
        S4 --> SP[SpellSystem]
        S4 --> HUD[HUDManager]
        S4 --> GS[GearSystem]
        S4 --> AS[AbilitySystem]
        S4 --> CS[CharacterSystem]
        S4 --> SAV[SaveManager]
    end

    subgraph "输入层"
        S4 --> KB[KeyboardMouse]
        S4 --> TC[TouchJoystick]
    end

    subgraph "视觉效果系统"
        S4 --> SAT[SatelliteSystem]
        S4 --> PAR[ParticleSystem]
        S4 --> SSC[SpriteStateController]
        S4 --> DA[DirectionArrow]
        S4 --> WTH[WeatherSystem]
        S4 --> EGS[EnemyGlowSystem]
    end

    subgraph "配置数据"
        CFG[config/]
        CFG --> SP_CFG[spells.ts]
        CFG --> EN_CFG[enemies.ts]
        CFG --> WV_CFG[waves.ts]
        CFG --> DR_CFG[drops.ts]
        CFG --> BF_CFG[blessings.ts]
        CFG --> EL_CFG[elements.ts]
        CFG --> DF_CFG[difficulty.ts]
        CFG --> MAP_CFG[maps.ts]
        CFG --> BT_CFG[bullet-types.ts]
        CFG --> PU_CFG[powerups.ts]
        CFG --> VS_CFG[visual-config.ts]
    end
```

## 2. 目录结构

```
elemental-sprites/
├── docs/
│   ├── requirements.md       # 需求分析文档
│   ├── architecture.md       # 架构文档（本文档）
│   ├── plan.md                # 开发计划
│   └── adr/                  # 架构决策记录
│       ├── adr-001-framework-selection.md
│       ├── adr-002-gravity-control.md   # 已废弃（重力控制已移除）
│       ├── adr-003-auto-cast.md
│       ├── adr-004-object-pool.md
│       ├── adr-005-collision-spatial-hash.md
│       └── adr-006-element-reaction.md
├── src/
│   ├── config/               # 配置数据层
│   │   ├── spells.ts          # 法术配置
│   │   ├── enemies.ts         # 敌人配置
│   │   ├── waves.ts           # 波次生成配置
│   │   ├── drops.ts           # 掉落物配置
│   │   ├── blessings.ts       # 祝福配置
│   │   ├── elements.ts        # 元素配置
│   │   ├── difficulty.ts      # 难度配置(4级)
│   │   ├── maps.ts            # 地图配置(7张)
│   │   ├── bullet-types.ts    # 子弹类型配置(5种)
│   │   ├── powerups.ts        # 道具配置(9种)
│   │   └── visual-config.ts   # 视觉参数表(卫星/魔法阵/核心球)
│   ├── scenes/                # Phaser场景
│   │   ├── BootScene.ts       # 启动场景
│   │   ├── PreloadScene.ts    # 资源预加载
│   │   ├── MenuScene.ts       # 主菜单(难度选择)
│   │   ├── GameScene.ts       # 游戏主场景(核心)
│   │   └── SettingsScene.ts   # 设置场景
│   ├── objects/               # 游戏对象
│   │   ├── Player.ts          # 玩家精灵(三层渲染)
│   │   ├── Enemy.ts           # 敌人(贴图+发光+危险预警)
│   │   ├── Projectile.ts      # 弹射物
│   │   ├── DropItem.ts        # 掉落物
│   │   ├── MagicCircle.ts     # 魔法阵(五层光环)
│   │   ├── ElementSatellite.ts # 元素卫星
│   │   ├── FloatingText.ts    # 飘浮文字
│   │   └── SpriteStateController.ts # 状态动效联动
│   ├── systems/               # 游戏系统
│   │   ├── EnemySystem.ts     # 敌人管理+对象池
│   │   ├── BulletSystem.ts    # 子弹类型管理
│   │   ├── WaveSystem.ts      # 波次管理
│   │   ├── DropSystem.ts      # 掉落物管理
│   │   ├── UpgradeSystem.ts   # 升级+技能树+祝福
│   │   ├── PowerUpSystem.ts   # 9种道具效果
│   │   ├── SpellSystem.ts     # 施法系统
│   │   ├── HUDManager.ts      # 紧凑型HUD面板
│   │   ├── GearSystem.ts      # 装备系统
│   │   ├── AbilitySystem.ts   # 能力系统
│   │   ├── CharacterSystem.ts # 角色系统
│   │   ├── SkillTree.ts       # 技能树
│   │   └── SaveManager.ts     # 存档管理
│   ├── effects/               # 视觉效果
│   │   ├── ParticleSystem.ts  # 粒子系统(对象池)
│   │   ├── DirectionArrow.ts  # 方向箭头指示器
│   │   ├── WeatherSystem.ts   # 天气系统(6种)
│   │   └── EnemyGlowSystem.ts # 敌人发光+星星特效
│   ├── input/                 # 输入控制
│   │   ├── KeyboardMouse.ts   # 键鼠输入
│   │   └── TouchJoystick.ts   # 触控操作(左下摇杆+右下发射)
│   ├── ui/                    # UI组件
│   │   └── EquipmentPanel.ts  # 装备面板
│   ├── utils/                 # 工具类
│   │   ├── MathUtils.ts       # 数学工具
│   │   ├── SpatialHash.ts     # 空间哈希(碰撞优化)
│   │   └── TextureGenerator.ts # 纹理生成器
│   ├── types/
│   │   └── index.ts          # 类型定义
│   ├── main.ts                # 入口
│   └── vite-env.d.ts
├── public/
│   └── images/                # 游戏图片资源
│       ├── maps/              # 地图背景(7张, 640x360)
│       ├── bosses/            # BOSS图片(10张)
│       ├── enemies/           # 敌人图片(14张)
│       ├── cores/             # 核心球贴图(4张原始+10张派生)
│       ├── satellites/        # 元素卫星(14张)
│       ├── runes/             # 符文(14张)
│       ├── magiccircle/       # 魔法阵(3张)
│       └── particles/          # 粒子(4张)
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 3. 核心系统说明

### 3.1 场景流程

```
BootScene → PreloadScene → MenuScene → GameScene
                              ↑              ↓
                          SettingsScene   (死亡复活/返回菜单)
```

- **BootScene**: 初始化纹理生成器
- **PreloadScene**: 加载84张图片资源（总计约2.9MB）
- **MenuScene**: 主菜单 → 难度选择（2x2网格），地图随机分配
- **GameScene**: 核心游戏循环

### 3.2 GameScene 核心循环

每帧 `update(time, delta)` 执行顺序：

1. 检查暂停/游戏结束/复活倒计时状态
2. 自动切换子弹类型（简单/一般模式，每15秒）
3. 更新背景滚动
4. 更新天气系统
5. 处理输入（键鼠/触控）
6. 更新玩家
7. 更新方向箭头
8. 更新精灵状态联动
9. 更新卫星系统
10. 更新粒子系统
11. 更新波次系统
12. 更新敌人系统
13. 更新危险预警（降频100ms）
14. 更新法术系统
15. 更新子弹系统
16. 更新掉落系统
17. 更新道具效果
18. 更新能力冷却
19. 更新HUD（降频200ms）
20. 检查满蓝/低血量视觉触发
21. 检查游戏结束

### 3.3 难度系统

| 难度 | 敌人HP | 敌人伤害 | 自动升级 | 自动切子弹 | 自动装备 | 自动复活 | 复活倒计时 |
|------|--------|----------|----------|------------|----------|----------|------------|
| 简单 | 0.5x | 0.3x | ✅ | ✅ 15s | ✅ | ✅ | 5s |
| 一般 | 0.7x | 0.5x | ✅ | ✅ 15s | ✅ | ✅ | 8s |
| 困难 | 0.85x | 0.75x | ❌ | ❌ | ❌ | ✅ | 10s |
| 专家 | 1.0x | 1.0x | ❌ | ❌ | ❌ | ❌ | - |

### 3.4 地图系统

- 7张地图：水晶草地、冰霜苔原、熔岩深渊、月面环形山、像素荒野、岩石峡谷、炙热沙漠
- **随机分配**：进入游戏时随机选择一张地图
- **随机切换**：每5波自动切换到另一张地图，伴随全屏闪光+大字提示+粒子扩散

### 3.5 子弹类型

5种子弹类型，TAB键或触控按钮切换：
- 普通弹：标准直线射击
- 穿甲弹：穿透一条线上多个目标
- 散弹：扇形多发
- 溅射弹：裂变式传导
- 火炮：首个目标爆炸后范围攻击

### 3.5.1 元素系统

14种元素体系，分三个层级：

| 层级 | 元素 | 数量 |
|------|------|------|
| 基础 | 火、水、风、雷 | 4种 |
| 进阶 | 冰、光、暗、土、金 | 5种 |
| 稀有 | 生命、混沌、枯萎、灵魂、气血 | 5种 |

- **核心球体贴图**：前4种基础元素使用原始贴图，其余10种通过 RGB→HSL 色相偏移 + 亮度调整从原始贴图派生生成
- **元素专属资源**：每种元素有独立的卫星贴图、符文贴图、爆炸特效
- **元素切换**：通过 TAB 键或触控按钮触发
- **元素反应流程**：子弹击中敌人 → 附着元素 → 检查已有元素 → 触发反应

### 3.6 道具系统

9种道具效果：
- 满血药剂：恢复满血
- 无敌护盾：短暂无敌
- 全屏清除：秒杀全屏敌人
- 隐身术：短暂隐身
- 冰冻全场：冻结所有敌人
- 龙卷风：将敌人卷到一起吹飞
- 冲锋模式：撞击敌人造成伤害
- 陨石天降：天降陨石范围攻击
- 黑洞：进入后随机传送

### 3.7 触控操作

**横屏逻辑坐标系**：
- `landscapeW = max(w, h)`，`landscapeH = min(w, h)`
- 通过 `toScreen()` 将横屏逻辑坐标映射到实际屏幕坐标
- 竖屏时自动旋转映射，所有触摸事件使用横屏逻辑坐标判断

**安全区域**：
- `getSafeBottom() = height - shortSide × 8%`，考虑移动端浏览器工具栏遮挡
- CSS `env(safe-area-inset-*)` 适配
- `visualViewport` API 监听浏览器工具栏变化

**左下区域**：虚拟摇杆（移动），手指按下位置动态生成

**右下区域**：大圆形发射按钮 + 武器切换按钮 + 元素切换按钮（横排布局）

**布局重建**：屏幕旋转 / 折叠屏展开时自动重建布局

### 3.8 存档系统

- 自动保存：等级、经验、已解锁元素、背包装备、技能树分配
- 多槽位支持
- 继续存档功能

### 3.9 升级系统

**三选一祝福卡牌**：
- 卡片尺寸根据屏幕短边自适应缩放：`getScaleFactor()` 策略如下
  - 短边 < 360 → 0.65
  - 短边 < 480 → 0.75
  - 短边 < 720 → 0.85
  - 其他 → 1.0
- 安全边距 `getSafeMargin() = shortSide × 6%`

**技能树面板**：
- 3条路线 × 5层
- 面板和节点间距根据屏幕尺寸自适应

**UI 交互规范**：
- 所有 UI 元素必须 `setScrollFactor(0)`，不使用 Container 包装可交互元素
- `setInteractive` 延迟到元素动画完成后调用，`destroy` 前 `disableInteractive`

**拾取掉落物特效**：
- 飞向 HUD 的贝塞尔曲线动画
- 灵魂风格提示：飘浮名称文字 + 彩色光点 + 地面发光

## 4. 性能优化

### 4.1 对象池

- EnemySystem: 敌人对象池（最大150个）
- ParticleSystem: 粒子对象池（最大200个）
- DropSystem: 掉落物对象池

### 4.2 空间哈希

- `SpatialHash<T>` 网格大小64px
- 用于碰撞检测和最近敌人查找

### 4.3 降频更新

- HUD更新：每200ms（而非每帧）
- 危险预警检测：每100ms（而非每帧）
- 自动子弹切换：每15秒

### 4.4 资源优化

- 地图背景：640x360（从1024x576压缩，减少94.7%）
- BOSS图片：192x192（从256x256压缩）
- 总资源大小：约2.9MB（从11MB压缩73.3%）

### 4.5 Tween 生命周期管理

- `repeat: -1` 的 tween 必须在重新创建前显式 `kill`，防止对象池复用时多重 tween 叠加
- 对象归还对象池前，清理所有关联 tween

### 4.6 移动端自适应缩放

- 所有 UI 弹窗根据屏幕短边计算缩放因子（`getScaleFactor`）
- 短边越小，缩放因子越低，确保小屏设备上 UI 不溢出

## 5. 视觉系统

### 5.1 玩家渲染（三层）

1. **核心球**：Image贴图 + 发光底光，`visualScale = 0.5`，支持14种元素核心贴图切换
2. **能量壳**：半透明Graphics层
3. **光晕**：外圈渐变光环

### 5.2 魔法阵（五层）

- 半径：38px
- 地面光池：42px，alpha 0.35
- 线宽：3px
- 始终显示
- 地面光池（5层渐变圆）
- 旋转外环
- 旋转内环
- 符文圈
- 中心光点

### 5.3 天气系统

6种天气效果，每30秒随机切换：
- 雨：80条斜线粒子
- 雪：60个白色圆点
- 雾：半透明灰色覆盖
- 黑夜：深蓝覆盖+闪烁星星
- 风：彩色落叶飞舞
- 雷暴：雨+随机闪电

### 5.4 敌人视觉

- 贴图模式：Image贴图 + ADD混合发光底光
- 危险预警：距离玩家<80px时脉冲闪烁
- 死亡特效：星星旋转弹出（BOSS 12个，普通6个）
- 受击闪烁：tint变白0.1秒

### 5.5 元素卫星

- 14种元素卫星贴图，每种元素对应独立卫星外观
- 尺寸：15-18px
- 轨道半径：55-65px
- 正反交替轨道方向（奇偶卫星反向旋转）

### 5.6 掉落物特效

- 22种掉落物类型
- 浮动动画：tween 生命周期管理（对象池复用前显式 kill 旧 tween）
- 飞向 HUD 动画：拾取后沿贝塞尔曲线飞向 HUD 对应图标
- 灵魂风格拾取提示：
  - 飘浮名称文字（向上飘移 + 淡出）
  - 彩色光点（元素对应颜色）
  - 地面发光（圆形渐变光池）

### 5.7 纹理生成

`TextureGenerator` 负责运行时程序化生成纹理：

- **爆炸贴图**：自动生成14种元素爆炸特效贴图
- **核心球派生贴图**：从4张原始核心球贴图派生10种元素贴图
  - 转换流程：RGB → HSL → 色相偏移（hue shift）→ 亮度调整 → HSL → RGB
  - 派生贴图与原始贴图共享几何形状，仅颜色不同

## 6. ADR 状态

| ADR | 标题 | 状态 |
|-----|------|------|
| ADR-001 | 框架选择: Phaser 3 + TypeScript + Vite | 采纳 |
| ADR-002 | 重力控制 | 已废弃（改为触控摇杆） |
| ADR-003 | 自动施法 | 采纳 |
| ADR-004 | 对象池 | 采纳 |
| ADR-005 | 空间哈希碰撞 | 采纳 |
| ADR-006 | 元素反应 | 采纳 |
