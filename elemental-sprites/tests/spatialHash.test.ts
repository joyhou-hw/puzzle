import { describe, it, expect } from 'vitest';
import { SpatialHash } from '../src/utils/SpatialHash';

describe('SpatialHash', () => {
  it('should insert and query objects', () => {
    const hash = new SpatialHash<{ x: number; y: number; radius: number }>(64);
    hash.insert({ x: 100, y: 100, radius: 10 });
    hash.insert({ x: 200, y: 200, radius: 10 });

    const nearby = hash.queryNearby(100, 100);
    expect(nearby.length).toBe(1);
    expect(nearby[0].x).toBe(100);
  });

  it('should clear correctly', () => {
    const hash = new SpatialHash<{ x: number; y: number; radius: number }>(64);
    hash.insert({ x: 100, y: 100, radius: 10 });
    hash.clear();

    const nearby = hash.queryNearby(100, 100);
    expect(nearby.length).toBe(0);
  });

  it('should query circle collision', () => {
    const hash = new SpatialHash<{ x: number; y: number; radius: number }>(64);
    hash.insert({ x: 100, y: 100, radius: 10 });
    hash.insert({ x: 300, y: 300, radius: 10 });

    const colliding = hash.queryCircle(105, 105, 10);
    expect(colliding.length).toBe(1);
    expect(colliding[0].x).toBe(100);
  });

  it('should find objects in adjacent cells', () => {
    const hash = new SpatialHash<{ x: number; y: number; radius: number }>(64);
    hash.insert({ x: 60, y: 60, radius: 10 }); // cell (0,0)
    hash.insert({ x: 70, y: 70, radius: 10 }); // cell (1,1)

    const nearby = hash.queryNearby(62, 62);
    expect(nearby.length).toBe(2);
  });

  it('should handle edge cases', () => {
    const hash = new SpatialHash<{ x: number; y: number; radius: number }>(64);
    // Empty hash
    expect(hash.queryNearby(0, 0).length).toBe(0);
    expect(hash.queryCircle(0, 0, 100).length).toBe(0);

    // Same position
    hash.insert({ x: 0, y: 0, radius: 10 });
    hash.insert({ x: 0, y: 0, radius: 10 });
    expect(hash.queryNearby(0, 0).length).toBe(2);
  });

  it('should report stats', () => {
    const hash = new SpatialHash<{ x: number; y: number; radius: number }>(64);
    hash.insert({ x: 0, y: 0, radius: 10 });
    hash.insert({ x: 100, y: 100, radius: 10 });
    const stats = hash.getStats();
    expect(stats.objects).toBe(2);
    expect(stats.cells).toBe(2);
  });
});
