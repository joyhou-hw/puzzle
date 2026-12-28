/**
 * 空间哈希网格 — 用于高效碰撞检测，避免 O(n²) 全量遍历
 */
export class SpatialHash<T extends { x: number; y: number; radius: number }> {
  private cellSize: number;
  private grid: Map<string, T[]>;

  constructor(cellSize: number) {
    this.cellSize = cellSize;
    this.grid = new Map();
  }

  private key(cx: number, cy: number): string {
    return `${cx},${cy}`;
  }

  private toCell(coord: number): number {
    return Math.floor(coord / this.cellSize);
  }

  /** 清空哈希表 */
  clear(): void {
    this.grid.clear();
  }

  /** 插入对象 */
  insert(obj: T): void {
    const cx = this.toCell(obj.x);
    const cy = this.toCell(obj.y);
    const k = this.key(cx, cy);
    let bucket = this.grid.get(k);
    if (!bucket) {
      bucket = [];
      this.grid.set(k, bucket);
    }
    bucket.push(obj);
  }

  /** 批量插入 */
  insertAll(objects: T[]): void {
    for (const obj of objects) {
      this.insert(obj);
    }
  }

  /** 查询指定位置附近的对象（3x3 邻域） */
  queryNearby(x: number, y: number): T[] {
    const cx = this.toCell(x);
    const cy = this.toCell(y);
    const results: T[] = [];

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const k = this.key(cx + dx, cy + dy);
        const bucket = this.grid.get(k);
        if (bucket) {
          results.push(...bucket);
        }
      }
    }

    return results;
  }

  /** 查询与指定圆形碰撞的对象 */
  queryCircle(x: number, y: number, radius: number): T[] {
    const nearby = this.queryNearby(x, y);
    return nearby.filter((obj) => {
      const dx = obj.x - x;
      const dy = obj.y - y;
      const dist2 = dx * dx + dy * dy;
      const combinedR = radius + obj.radius;
      return dist2 <= combinedR * combinedR;
    });
  }

  /** 查询两个圆形是否碰撞 */
  static circleCollide(
    x1: number,
    y1: number,
    r1: number,
    x2: number,
    y2: number,
    r2: number,
  ): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist2 = dx * dx + dy * dy;
    const combinedR = r1 + r2;
    return dist2 <= combinedR * combinedR;
  }

  /** 获取网格统计信息 */
  getStats(): { cells: number; objects: number } {
    let objects = 0;
    for (const bucket of this.grid.values()) {
      objects += bucket.length;
    }
    return { cells: this.grid.size, objects };
  }
}
