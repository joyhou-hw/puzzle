// ============================================================
// 地图配置表
// - 7张地图: crystal_grassland / frost_tundra / lava_abyss /
//   lunar_crater / pixel_wilderness / rocky_canyon / scorching_desert
// - 每张地图包含背景贴图、瓦片贴图、环境粒子颜色、解锁波次
// ============================================================

export interface MapConfig {
  id: string;
  name: string;
  description: string;
  bgTextureKey: string;     // 背景贴图key
  tileTextureKey: string;   // 瓦片贴图key
  particleColor: number;    // 环境粒子颜色
  unlockWave: number;        // 解锁波次(不影响选择，仅展示信息)
}

export const MAPS: Record<string, MapConfig> = {
  // ── 水晶草地 (第1张) ───────────────────────────────────────
  crystal_grassland: {
    id: 'crystal_grassland',
    name: '水晶草地',
    description: '阳光明媚的水晶草地，适合新手起步的宁静战场',
    bgTextureKey: 'map_crystal_grassland_bg',
    tileTextureKey: 'map_crystal_grassland_tile',
    particleColor: 0x88ff88,
    unlockWave: 1,
  },

  // ── 冰霜苔原 ───────────────────────────────────────────────
  frost_tundra: {
    id: 'frost_tundra',
    name: '冰霜苔原',
    description: '寒风凛冽的冰原地带，冰晶飘散在空中',
    bgTextureKey: 'map_frost_tundra_bg',
    tileTextureKey: 'map_frost_tundra_tile',
    particleColor: 0x88ddff,
    unlockWave: 5,
  },

  // ── 熔岩深渊 ───────────────────────────────────────────────
  lava_abyss: {
    id: 'lava_abyss',
    name: '熔岩深渊',
    description: '炽热熔岩翻涌的深渊，火星四溅的危险地带',
    bgTextureKey: 'map_lava_abyss_bg',
    tileTextureKey: 'map_lava_abyss_tile',
    particleColor: 0xff4422,
    unlockWave: 10,
  },

  // ── 月面环形山 ────────────────────────────────────────────
  lunar_crater: {
    id: 'lunar_crater',
    name: '月面环形山',
    description: '荒凉的月球表面，陨石坑星罗棋布',
    bgTextureKey: 'map_lunar_crater_bg',
    tileTextureKey: 'map_lunar_crater_tile',
    particleColor: 0xccccdd,
    unlockWave: 15,
  },

  // ── 像素荒野 ──────────────────────────────────────────────
  pixel_wilderness: {
    id: 'pixel_wilderness',
    name: '像素荒野',
    description: '充满复古气息的像素风格荒野',
    bgTextureKey: 'map_pixel_wilderness_bg',
    tileTextureKey: 'map_pixel_wilderness_tile',
    particleColor: 0xffaa00,
    unlockWave: 20,
  },

  // ── 岩石峡谷 ──────────────────────────────────────────────
  rocky_canyon: {
    id: 'rocky_canyon',
    name: '岩石峡谷',
    description: '险峻的峡谷地貌，岩壁高耸入云',
    bgTextureKey: 'map_rocky_canyon_bg',
    tileTextureKey: 'map_rocky_canyon_tile',
    particleColor: 0xc8a060,
    unlockWave: 25,
  },

  // ── 炙热沙漠 ──────────────────────────────────────────────
  scorching_desert: {
    id: 'scorching_desert',
    name: '炙热沙漠',
    description: '黄沙漫天的炙热沙漠，热浪扭曲了远方的地平线',
    bgTextureKey: 'map_scorching_desert_bg',
    tileTextureKey: 'map_scorching_desert_tile',
    particleColor: 0xffdd44,
    unlockWave: 30,
  },
};

/** 地图ID列表（按解锁顺序排列） */
export const MAP_ORDER: string[] = [
  'crystal_grassland',
  'frost_tundra',
  'lava_abyss',
  'lunar_crater',
  'pixel_wilderness',
  'rocky_canyon',
  'scorching_desert',
];

/** 根据地图ID获取配置 */
export function getMapConfig(id: string): MapConfig | undefined {
  return MAPS[id];
}

/** 获取所有地图配置（按解锁顺序排列） */
export function getAllMaps(): MapConfig[] {
  return MAP_ORDER.map((id) => MAPS[id]);
}
