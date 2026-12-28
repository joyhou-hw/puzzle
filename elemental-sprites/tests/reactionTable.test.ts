import { describe, it, expect } from 'vitest';
import {
  getReaction,
  getReactionKey,
  REACTION_TABLE,
} from '../src/config/elements';

describe('ReactionTable', () => {
  it('should generate consistent reaction keys', () => {
    expect(getReactionKey('fire', 'wind')).toBe('fire+wind');
    expect(getReactionKey('wind', 'fire')).toBe('fire+wind');
    expect(getReactionKey('water', 'lightning')).toBe('lightning+water');
    expect(getReactionKey('lightning', 'water')).toBe('lightning+water');
  });

  it('should find fire+wind reaction (扩散)', () => {
    const reaction = getReaction('fire', 'wind');
    expect(reaction).not.toBeNull();
    expect(reaction!.name).toBe('扩散');
    expect(reaction!.effect).toBe('spread_burn');
    expect(reaction!.damageMultiplier).toBe(1.5);
  });

  it('should find water+lightning reaction (感电)', () => {
    const reaction = getReaction('water', 'lightning');
    expect(reaction).not.toBeNull();
    expect(reaction!.name).toBe('感电');
    expect(reaction!.effect).toBe('chain_stun');
    expect(reaction!.chainCount).toBe(3);
  });

  it('should find fire+water reaction (蒸发)', () => {
    const reaction = getReaction('fire', 'water');
    expect(reaction).not.toBeNull();
    expect(reaction!.name).toBe('蒸发');
    expect(reaction!.damageMultiplier).toBe(1.8);
  });

  it('should be order-independent', () => {
    const r1 = getReaction('fire', 'wind');
    const r2 = getReaction('wind', 'fire');
    expect(r1).toEqual(r2);
  });

  it('should have at least 3 reactions', () => {
    expect(Object.keys(REACTION_TABLE).length).toBeGreaterThanOrEqual(3);
  });
});
