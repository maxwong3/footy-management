/** The real squads and the fixture template, loaded from the data folder. */
import playersText from '../../data/players.txt?raw';
import scheduleText from '../../data/schedule.txt?raw';

/**
 * Squads by club code. Each club has four entries (GK, DF, MF, FW), each a list of
 * "name|age in July 2027 (blank = estimated)|2026 guaranteed pay in $000s" joined by ";".
 */
export const SQUADS: Record<string, string[]> = (() => {
  const lines = playersText.trim().split(/\r?\n/);
  const squads: Record<string, string[]> = {};
  for (let i = 0; i < lines.length; i += 5) squads[lines[i]] = lines.slice(i + 1, i + 5);
  return squads;
})();

/**
 * Fixture template: 34 matchdays of 15 matches. Each match is two base-36 characters,
 * the home and away club indexes.
 */
export const SCHEDULE = scheduleText.trim();
