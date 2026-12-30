import type { ElementType } from '../types';

// ============================================================
// 视觉参数配置表 — 统一管理元素精灵的视觉参数
// 贴图就绪后只需调整此表即可替换占位 Graphics
// ============================================================

/** 核心球视觉参数 */
export interface CoreSphereConfig {
  radius: number;           // 核心球半径
  innerColor: number;       // 内核颜色
  outerColor: number;       // 外层颜色
  highlightColor: number;    // 高光颜色
  rotationSpeed: number;     // 自转速度 (弧度/秒)
  floatAmplitude: number;   // 浮动振幅
  floatSpeed: number;        // 浮动速度
}

/** 能量壳层参数 */
export interface EnergyShellConfig {
  radius: number;           // 壳层半径
  ringWidth: number;        // 环宽
  color: number;            // 颜色
  alpha: number;             // 透明度
  pulseSpeed: number;        // 脉冲速度
  pulseAmplitude: number;    // 脉冲振幅
}

/** 外环光晕参数 */
export interface AuraConfig {
  radius: number;           // 光晕半径
  color: number;            // 光晕颜色
  alpha: number;             // 基础透明度
  breatheSpeed: number;     // 呼吸速度
  breatheAmplitude: number; // 呼吸振幅
}

/** 魔法阵参数 */
export interface MagicCircleConfig {
  radius: number;           // 魔法阵半径
  ringCount: number;        // 圆环数量
  ringColors: number[];     // 各环颜色
  rotationSpeeds: number[]; // 各环旋转速度 (弧度/秒)
  groundPoolAlpha: number;  // 地面光池透明度
  groundPoolRadius: number; // 地面光池半径
}

/** 元素卫星参数 */
export interface SatelliteConfig {
  shape: 'cone' | 'drop' | 'spiral' | 'star' | 'crystal' | 'sun' | 'crescent' | 'mountain' | 'gear' | 'flower' | 'eye' | 'rune' | 'ghost' | 'blade';
  size: number;             // 卫星大小
  color: number;            // 主色
  secondaryColor: number;   // 辅色
  orbitRadius: number;      // 轨道半径
  orbitSpeed: number;       // 轨道速度 (正=顺时针, 负=逆时针)
  orbitTilt: number;        // 轨道倾角 (弧度)
  trailColor: number;       // 粒子拖尾颜色
  trailFrequency: number;    // 粒子生成频率 (ms)
}

/** 默认核心球配置 */
export const DEFAULT_CORE_SPHERE: CoreSphereConfig = {
  radius: 14,
  innerColor: 0xddccff,
  outerColor: 0x6a5acd,
  highlightColor: 0xffffff,
  rotationSpeed: 1.5,
  floatAmplitude: 3,
  floatSpeed: 2.0,
};

/** 默认能量壳层配置 */
export const DEFAULT_ENERGY_SHELL: EnergyShellConfig = {
  radius: 20,
  ringWidth: 3,
  color: 0x8a7cf0,
  alpha: 0.4,
  pulseSpeed: 3.0,
  pulseAmplitude: 0.15,
};

/** 默认光晕配置 */
export const DEFAULT_AURA: AuraConfig = {
  radius: 35,
  color: 0x8a7cf0,
  alpha: 0.15,
  breatheSpeed: 2.0,
  breatheAmplitude: 0.3,
};

/** 默认魔法阵配置 */
export const DEFAULT_MAGIC_CIRCLE: MagicCircleConfig = {
  radius: 38,
  ringCount: 3,
  ringColors: [0x8a7cf0, 0x6a5acd, 0xddccff],
  rotationSpeeds: [0.5, -0.3, 0.8],
  groundPoolAlpha: 0.35,
  groundPoolRadius: 42,
};

/** 14元素卫星配置表 — 正反交替环绕, 放大尺寸 */
export const ELEMENT_SATELLITE_CONFIG: Record<ElementType, SatelliteConfig> = {
  fire: {
    shape: 'cone', size: 16, color: 0xff6b3d, secondaryColor: 0xffaa44,
    orbitRadius: 55, orbitSpeed: 2.0, orbitTilt: 0.3,
    trailColor: 0xff8844, trailFrequency: 80,
  },
  water: {
    shape: 'drop', size: 16, color: 0x4db8ff, secondaryColor: 0x88ddff,
    orbitRadius: 55, orbitSpeed: -1.8, orbitTilt: -0.3,
    trailColor: 0x66ccff, trailFrequency: 80,
  },
  wind: {
    shape: 'spiral', size: 15, color: 0x7dffae, secondaryColor: 0xaaffcc,
    orbitRadius: 58, orbitSpeed: 2.5, orbitTilt: 0.5,
    trailColor: 0x99ffbb, trailFrequency: 60,
  },
  lightning: {
    shape: 'star', size: 15, color: 0xffee4d, secondaryColor: 0xffff88,
    orbitRadius: 58, orbitSpeed: -3.0, orbitTilt: -0.5,
    trailColor: 0xffff66, trailFrequency: 50,
  },
  ice: {
    shape: 'crystal', size: 17, color: 0x88ddff, secondaryColor: 0xbbffff,
    orbitRadius: 60, orbitSpeed: 1.5, orbitTilt: 0.2,
    trailColor: 0xaaeeff, trailFrequency: 90,
  },
  light: {
    shape: 'sun', size: 17, color: 0xfff8dc, secondaryColor: 0xffffaa,
    orbitRadius: 62, orbitSpeed: -1.2, orbitTilt: -0.2,
    trailColor: 0xffffcc, trailFrequency: 70,
  },
  dark: {
    shape: 'crescent', size: 16, color: 0x6a0dad, secondaryColor: 0x9a3dcf,
    orbitRadius: 60, orbitSpeed: 1.6, orbitTilt: 0.4,
    trailColor: 0x8a2dcf, trailFrequency: 85,
  },
  earth: {
    shape: 'mountain', size: 18, color: 0xc8a060, secondaryColor: 0xe0c080,
    orbitRadius: 65, orbitSpeed: -1.0, orbitTilt: -0.4,
    trailColor: 0xd4b080, trailFrequency: 100,
  },
  metal: {
    shape: 'gear', size: 17, color: 0xdaa520, secondaryColor: 0xffd700,
    orbitRadius: 62, orbitSpeed: 1.3, orbitTilt: 0.6,
    trailColor: 0xeec040, trailFrequency: 90,
  },
  life: {
    shape: 'flower', size: 17, color: 0xff5577, secondaryColor: 0xff88aa,
    orbitRadius: 65, orbitSpeed: -1.1, orbitTilt: -0.3,
    trailColor: 0xff77aa, trailFrequency: 75,
  },
  chaos: {
    shape: 'eye', size: 16, color: 0xff00ff, secondaryColor: 0xcc66cc,
    orbitRadius: 60, orbitSpeed: 2.2, orbitTilt: 0.7,
    trailColor: 0xdd44dd, trailFrequency: 65,
  },
  wither: {
    shape: 'rune', size: 16, color: 0x8b0000, secondaryColor: 0xbb2222,
    orbitRadius: 58, orbitSpeed: -1.4, orbitTilt: -0.6,
    trailColor: 0xaa1111, trailFrequency: 95,
  },
  soul: {
    shape: 'ghost', size: 16, color: 0x9932cc, secondaryColor: 0xbb66dd,
    orbitRadius: 60, orbitSpeed: 1.7, orbitTilt: 0.3,
    trailColor: 0xaa55ee, trailFrequency: 80,
  },
  blood: {
    shape: 'blade', size: 16, color: 0xcc1100, secondaryColor: 0xee3322,
    orbitRadius: 58, orbitSpeed: -2.0, orbitTilt: -0.4,
    trailColor: 0xdd2222, trailFrequency: 70,
  },
};

/** 颜色工具：将 0xRRGGBB 转 CSS 字符串 */
export function colorToCSS(color: number): string {
  return '#' + color.toString(16).padStart(6, '0');
}

/** 敌人视觉参数表（用于 Graphics 占位渲染） */
export const ENEMY_VISUAL_CONFIG: Record<string, {
  shape: 'oval' | 'diamond' | 'blob' | 'crystal' | 'sphere' | 'ghost' | 'polygon' | 'flower';
  size: number;
  color: number;
  secondaryColor: number;
  glowAlpha: number;
}> = {
  shadow_walker: { shape: 'oval', size: 16, color: 0x6a4c93, secondaryColor: 0x9a6cd3, glowAlpha: 0.3 },
  swift_wraith: { shape: 'diamond', size: 12, color: 0x4a7c59, secondaryColor: 0x6aac89, glowAlpha: 0.25 },
  corrupt_slime: { shape: 'blob', size: 20, color: 0x8b5e3c, secondaryColor: 0xab7e5c, glowAlpha: 0.2 },
  slime_split: { shape: 'blob', size: 12, color: 0xa07050, secondaryColor: 0xc09070, glowAlpha: 0.2 },
  corrupt_wizard: { shape: 'oval', size: 18, color: 0x9b2d30, secondaryColor: 0xcb5d60, glowAlpha: 0.35 },
  ice_giant: { shape: 'crystal', size: 22, color: 0x4da6ff, secondaryColor: 0x7dc6ff, glowAlpha: 0.3 },
  lightning_wraith: { shape: 'diamond', size: 16, color: 0xffee4d, secondaryColor: 0xffff8d, glowAlpha: 0.35 },
  lava_demon: { shape: 'sphere', size: 20, color: 0xff6b3d, secondaryColor: 0xffaa44, glowAlpha: 0.4 },
  earth_golem: { shape: 'polygon', size: 24, color: 0xc8a060, secondaryColor: 0xe0c080, glowAlpha: 0.25 },
  soul_reaper: { shape: 'ghost', size: 20, color: 0x9932cc, secondaryColor: 0xbb66dd, glowAlpha: 0.4 },
  blood_warrior: { shape: 'oval', size: 18, color: 0xcc1100, secondaryColor: 0xee3322, glowAlpha: 0.35 },
  chaos_messenger: { shape: 'polygon', size: 16, color: 0xff00ff, secondaryColor: 0xcc66cc, glowAlpha: 0.4 },
  golden_undead: { shape: 'crystal', size: 20, color: 0xdaa520, secondaryColor: 0xffd700, glowAlpha: 0.3 },
  life_dryad: { shape: 'flower', size: 18, color: 0xff5577, secondaryColor: 0xff88aa, glowAlpha: 0.35 },
  // BOSS
  flame_lord: { shape: 'sphere', size: 40, color: 0xff4422, secondaryColor: 0xff8844, glowAlpha: 0.5 },
  ice_queen: { shape: 'crystal', size: 38, color: 0x44aaff, secondaryColor: 0x88ccff, glowAlpha: 0.5 },
  shadow_king: { shape: 'ghost', size: 42, color: 0x6a0dad, secondaryColor: 0x9a3dcf, glowAlpha: 0.5 },
  chaos_lord: { shape: 'polygon', size: 40, color: 0xff00ff, secondaryColor: 0xaa44ff, glowAlpha: 0.5 },
  element_primus: { shape: 'sphere', size: 50, color: 0xffffff, secondaryColor: 0xddccff, glowAlpha: 0.6 },
};

/** BOSS 专属魔法阵颜色 */
export const BOSS_MAGIC_CIRCLE_COLORS: Record<string, number[]> = {
  flame_lord: [0xff4422, 0xff8844, 0xffcc66],
  ice_queen: [0x44aaff, 0x88ccff, 0xbbeeff],
  shadow_king: [0x6a0dad, 0x9a3dcf, 0xbb6eff],
  chaos_lord: [0xff00ff, 0xaa44ff, 0xdd66ff],
  element_primus: [0xffffff, 0xddccff, 0x8a7cf0],
};
