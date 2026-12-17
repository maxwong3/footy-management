# Touchline manager

A browser football management game in the 2027–28 MLS format. The engine is TypeScript, built with Vite.

## Run it

You need Node.js. Install once, then start the dev server:

```
npm install
npm run dev
```

Your career saves in that browser.

## Commands

- `npm run dev`: play locally with live reload
- `npm run build`: type-check, then build the site into `dist/`
- `npm run typecheck`: type-check only
- `npm test`: simulate ten seasons and print league averages, then compare tactics. It has no assertions, so read the output. Run it after any engine change and compare the averages.

## Files

- `index.html`: the styles and page shell
- `src/ui.js`: every screen, saving and the live match view (plain JavaScript for now)
- `src/engine/`: the simulation, with no page code
  - `index.ts`: what the page can use, including the short names `src/ui.js` uses
  - `types.ts`: the game state. Field names are the save format: renaming one needs a save migration
  - `constants.ts`: clubs, formations, tactics, calendar, name lists, the rating bonus list
  - `data.ts`: loads the squads and fixture template from `data/`
  - `random.ts`: all randomness goes through here
  - `ratings.ts`, `players.ts`, `lineup.ts`: ratings, values, squads and team selection
  - `world.ts`: new careers and the board target
  - `league.ts`: fixtures, dates, tables and standings
  - `match.ts`: the minute-by-minute match. Live and simulated matches both use it
  - `playoffs.ts`, `transfers.ts`, `season.ts`: the bracket, the market, and moving the calendar on
- `data/players.txt`: the squads
- `data/schedule.txt`: the 34-matchday fixture template
- `test/simulate.ts`: the ten-season simulation

## Change the players

Each club in `players.txt` takes five lines: its code, then goalkeepers, defenders, midfielders and forwards. A player is `name|age in July 2027|2026 pay in $000s`, separated by `;`. Leave the age blank to have the game estimate it. Changes show up on the next reload; no build step is needed.

## Data

Clubs, positions and pay come from the MLS Players Association salary guide of November 19, 2026. Ages were added from memory and need checking. Ratings are estimates.
