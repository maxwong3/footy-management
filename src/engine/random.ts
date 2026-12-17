/**
 * All randomness in the engine goes through random(), so it can be swapped
 * for a seeded generator stored in the game state.
 */
export const random = (): number => Math.random();

/** Whole number from min to max, both included. */
export const randomInt = (min: number, max: number): number => min + Math.floor(random() * (max - min + 1));

export const pick = <T>(list: readonly T[]): T => list[(random() * list.length) | 0];

/** Bell-shaped noise from -3.4 to 3.4, centred on 0 (four uniform draws added together). */
export const noise = (): number => (random() + random() + random() + random() - 2) * 1.7;

/** Picks one item, with chances in proportion to weight (each weight at least 0.01). */
export function weightedPick<T>(list: readonly T[], weight: (item: T) => number): T {
  let total = 0;
  const weights = list.map((item) => {
    const w = Math.max(0.01, weight(item));
    total += w;
    return w;
  });
  let r = random() * total;
  for (let i = 0; i < list.length; i++) if ((r -= weights[i]) < 0) return list[i];
  return list[list.length - 1];
}
