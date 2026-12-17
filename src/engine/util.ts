export const clamp = (x: number, min: number, max: number): number => Math.max(min, Math.min(max, x));

/** Rounds money to the nearest $0.05M. */
export const roundFee = (x: number): number => Math.round(x * 20) / 20;

/** A running count of matchdays across seasons, for how long players have been at a club. */
export const matchdayStamp = (G: { season: number; day: number }): number => G.season * 40 + G.day;
