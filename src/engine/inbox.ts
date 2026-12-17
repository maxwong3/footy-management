import type { Game } from './types';

/** Adds a message to the top of the inbox, keeping the latest 40. */
export function addNote(G: Game, title: string, body: string, extra?: { go?: string }): void {
  G.inbox.unshift({ t: title, b: body, d: G.day, s: G.season, ...extra });
  if (G.inbox.length > 40) G.inbox.pop();
}
