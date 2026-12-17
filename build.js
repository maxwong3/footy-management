// Puts the player and schedule data into src/engine.js and writes ./engine.js, the file the page loads.
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const lines = read('data/players.txt').trim().split(/\r?\n/), players = {};
for (let i = 0; i < lines.length; i += 5) players[lines[i]] = lines.slice(i + 1, i + 5);
const out = read('src/engine.js')
  .replace('"@@"', () => JSON.stringify(read('data/schedule.txt').trim()))
  .replace('"##"', () => JSON.stringify(players));
fs.writeFileSync(path.join(__dirname, 'engine.js'), out);
console.log('Built engine.js with', Object.keys(players).length, 'clubs');
