import { describe, expect, it } from 'vitest';
import { MAX_CREATURES, createStage } from './stage';

const bitmap = (n: number) => ({ n });

describe('createStage', () => {
  it('holds up to MAX_CREATURES pictures', () => {
    expect(MAX_CREATURES).toBe(12);
    const stage = createStage();
    for (let i = 0; i < MAX_CREATURES; i++) {
      const { removed } = stage.add({ bitmap: bitmap(i), motion: 'hop', seed: i });
      expect(removed).toBeNull();
    }
    expect(stage.list()).toHaveLength(MAX_CREATURES);
  });

  it('drops the oldest picture when the 13th is added', () => {
    const stage = createStage();
    const first = stage.add({ bitmap: bitmap(0), motion: 'swim', seed: 0 }).added;
    for (let i = 1; i < MAX_CREATURES; i++)
      stage.add({ bitmap: bitmap(i), motion: 'swim', seed: i });
    const { added, removed } = stage.add({ bitmap: bitmap(99), motion: 'fly', seed: 99 });
    expect(removed).toBe(first);
    expect(stage.list()).toHaveLength(MAX_CREATURES);
    expect(stage.list()).not.toContain(first);
    expect(stage.list().at(-1)).toBe(added);
  });

  it('lists pictures from the oldest to the newest', () => {
    const stage = createStage();
    const a = stage.add({ bitmap: bitmap(1), motion: 'hop', seed: 1 }).added;
    const b = stage.add({ bitmap: bitmap(2), motion: 'hop', seed: 2 }).added;
    expect(stage.list()).toEqual([a, b]);
  });

  it('gives every picture its own id, even after some were dropped', () => {
    const stage = createStage();
    const ids = new Set<number>();
    for (let i = 0; i < MAX_CREATURES * 2; i++) {
      ids.add(stage.add({ bitmap: bitmap(i), motion: 'hop', seed: i }).added.id);
    }
    expect(ids.size).toBe(MAX_CREATURES * 2);
  });

  it('starts empty for each stage', () => {
    const a = createStage();
    a.add({ bitmap: bitmap(1), motion: 'hop', seed: 1 });
    expect(createStage().list()).toEqual([]);
  });
});
