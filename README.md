# Touchline manager

A browser football management game in the 2027–28 MLS format, written in plain HTML, CSS and JavaScript. It has no dependencies.

## Run it

Open `index.html` in a browser. Your career saves in that browser.

## Files

- `index.html`: every screen, the styles and the live match view
- `src/engine.js`: the simulation (matches, transfers, seasons). Edit this one.
- `data/players.txt`: the squads
- `data/schedule.txt`: the 34-matchday fixture template
- `engine.js`: built from the three files above. Don't edit it by hand.
- `test/simulate.js`: plays ten seasons and prints league averages

## Change the engine or players

You need Node.js. Run `npm run build` after a change, or `npm test` to build and simulate ten seasons.

Each club in `players.txt` takes five lines: its code, then goalkeepers, defenders, midfielders and forwards. A player is `name|age in July 2027|2026 pay in $000s`. Leave the age blank to have the game estimate it.

## Data

Clubs, positions and pay come from the MLS Players Association salary guide of November 19, 2026. Ages were added from memory and need checking. Ratings are estimates.
