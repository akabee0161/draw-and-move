// 場面にたまる絵。画面に依らない純粋な関数。

import type { Motion } from './motion';

export type Scene = 'sea' | 'sky' | 'field';

/** 場面にたまる絵の上限。13 個目からは、いちばん古い 1 個が消える */
export const MAX_CREATURES = 12;

export type Creature = { id: number; bitmap: unknown; motion: Motion; seed: number };

export type Stage = {
  /** 絵を足す。上限を超えたら、いちばん古い絵を removed に返す */
  add(c: Omit<Creature, 'id'>): { added: Creature; removed: Creature | null };
  /** 古い順 */
  list(): readonly Creature[];
};

export function createStage(): Stage {
  const creatures: Creature[] = [];
  let nextId = 1;
  return {
    add(c) {
      const added: Creature = { ...c, id: nextId++ };
      creatures.push(added);
      const removed = creatures.length > MAX_CREATURES ? (creatures.shift() ?? null) : null;
      return { added, removed };
    },
    list: () => creatures,
  };
}
