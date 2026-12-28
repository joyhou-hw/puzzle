import { describe, it, expect } from 'vitest';
import { SPELLS, ELEMENT_SPELL_MAP } from '../src/config/spells';
import { BLESSINGS } from '../src/config/blessings';
import { DROPS } from '../src/config/drops';
import { ENEMIES } from '../src/config/enemies';

describe('SpellSystem config', () => {
  it('should have 4 element spells', () => {
    expect(Object.keys(SPELLS).length).toBeGreaterThanOrEqual(4);
  });

  it('should have fire, water, wind, lightning spells', () => {
    const elements = Object.values(SPELLS).map((s) => s.element);
    expect(elements).toContain('fire');
    expect(elements).toContain('water');
    expect(elements).toContain('wind');
    expect(elements).toContain('lightning');
  });

  it('should have element-to-spell mapping', () => {
    expect(ELEMENT_SPELL_MAP['fire']).toBe('fireball');
    expect(ELEMENT_SPELL_MAP['water']).toBe('ice_shard');
    expect(ELEMENT_SPELL_MAP['wind']).toBe('wind_blade');
    expect(ELEMENT_SPELL_MAP['lightning']).toBe('chain_lightning');
  });

  it('should have proper spell configs', () => {
    const fireball = SPELLS['fireball'];
    expect(fireball.damage).toBeGreaterThan(0);
    expect(fireball.cooldown).toBeGreaterThan(0);
    expect(fireball.manaCost).toBeGreaterThan(0);
    expect(fireball.special?.burn).toBeDefined();
  });

  it('wind blade should have pierce and knockback', () => {
    const wind = SPELLS['wind_blade'];
    expect(wind.pierce).toBeGreaterThan(0);
    expect(wind.special?.knockback).toBeDefined();
  });

  it('chain lightning should have chain count', () => {
    const lightning = SPELLS['chain_lightning'];
    expect(lightning.chainCount).toBeGreaterThan(0);
    expect(lightning.special?.chainRange).toBeDefined();
  });
});

describe('Blessings config', () => {
  it('should have at least 8 blessings', () => {
    expect(BLESSINGS.length).toBeGreaterThanOrEqual(8);
  });

  it('should have all blessing ids unique', () => {
    const ids = BLESSINGS.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('should have stackable blessings', () => {
    const stackable = BLESSINGS.filter((b) => b.stackable);
    expect(stackable.length).toBeGreaterThan(0);
  });
});

describe('Drops config', () => {
  it('should have at least 5 drop types', () => {
    expect(Object.keys(DROPS).length).toBeGreaterThanOrEqual(5);
  });

  it('should have proper drop chances', () => {
    for (const drop of Object.values(DROPS)) {
      expect(drop.dropChance).toBeGreaterThan(0);
      expect(drop.dropChance).toBeLessThanOrEqual(1);
    }
  });
});

describe('Enemies config', () => {
  it('should have at least 4 enemy types', () => {
    expect(Object.keys(ENEMIES).length).toBeGreaterThanOrEqual(4);
  });

  it('should have different behaviors', () => {
    const behaviors = new Set(Object.values(ENEMIES).map((e) => e.behavior));
    expect(behaviors.size).toBeGreaterThanOrEqual(2);
  });

  it('should have split enemy with split config', () => {
    const slime = ENEMIES['corrupt_slime'];
    expect(slime.behavior).toBe('split');
    expect(slime.splitInto).toBeDefined();
    expect(slime.splitCount).toBeGreaterThan(0);
  });
});
