/** Fixed tables: clubs, positions, tactics, the calendar and name lists. */

/** Club: code, full name, short name, primary colour, secondary colour, 2026 goal difference (sets starting strength). */
export type ClubInfo = [code: string, name: string, short: string, primary: string, secondary: string, goalDiff: number];

/**
 * The 30 clubs, six per division in division order. A club's index is its division × 6
 * plus its place in the division, and the fixture template depends on that order: don't reorder.
 */
export const CLUBS: ClubInfo[] = [
  ['MTL', 'CF Montréal', 'Montréal', '#111a5c', '#9fb0c4', -32],
  ['NE', 'New England Revolution', 'New England', '#0a2240', '#ce0e2d', 8],
  ['NYC', 'New York City FC', 'New York City', '#6cace4', '#f15524', 4],
  ['PHI', 'Philadelphia Union', 'Philadelphia', '#071b2c', '#b18500', 14],
  ['RBNY', 'Red Bull New York', 'Red Bull NY', '#ffffff', '#ed1e36', -14],
  ['TOR', 'Toronto FC', 'Toronto', '#b81137', '#455560', -15],

  ['ATL', 'Atlanta United', 'Atlanta', '#80000a', '#a19060', -17],
  ['CLT', 'Charlotte FC', 'Charlotte', '#1a85c8', '#000000', 15],
  ['DC', 'D.C. United', 'D.C. United', '#000000', '#ef3e42', -22],
  ['MIA', 'Inter Miami CF', 'Inter Miami', '#f7b5cd', '#231f20', 21],
  ['NSH', 'Nashville SC', 'Nashville', '#ece83a', '#1f1646', 46],
  ['ORL', 'Orlando City SC', 'Orlando', '#633492', '#fde192', -15],

  ['CHI', 'Chicago Fire FC', 'Chicago', '#141b4d', '#e4002b', 10],
  ['CIN', 'FC Cincinnati', 'Cincinnati', '#f05323', '#263b80', -8],
  ['CLB', 'Columbus Crew', 'Columbus', '#fedd00', '#000000', 7],
  ['SKC', 'Sporting Kansas City', 'Kansas City', '#91b0d5', '#002f65', -41],
  ['MIN', 'Minnesota United FC', 'Minnesota', '#231f20', '#8cd2f4', -2],
  ['STL', 'St. Louis CITY SC', 'St. Louis', '#d22630', '#001544', 11],

  ['ATX', 'Austin FC', 'Austin', '#00b140', '#000000', -23],
  ['DAL', 'FC Dallas', 'Dallas', '#e81f3e', '#2a4076', 11],
  ['HOU', 'Houston Dynamo FC', 'Houston', '#ff6b00', '#101820', 0],
  ['LAFC', 'LAFC', 'LAFC', '#000000', '#c39e6d', 12],
  ['LA', 'LA Galaxy', 'LA Galaxy', '#00245d', '#ffd200', -7],
  ['SD', 'San Diego FC', 'San Diego', '#697a7c', '#f89e1a', -6],

  ['COL', 'Colorado Rapids', 'Colorado', '#862633', '#8bb8e8', -3],
  ['POR', 'Portland Timbers', 'Portland', '#004812', '#ebe72b', 1],
  ['RSL', 'Real Salt Lake', 'Salt Lake', '#b30838', '#f1aa00', 1],
  ['SEA', 'Seattle Sounders FC', 'Seattle', '#5d9741', '#005595', -2],
  ['SJ', 'San Jose Earthquakes', 'San Jose', '#0067b1', '#000000', 6],
  ['VAN', 'Vancouver Whitecaps FC', 'Vancouver', '#ffffff', '#00245e', 40],
];

export const DIVISIONS = ['Northeast', 'Southeast', 'Central', 'Southwest', 'Northwest'];

/** Division of a club index. */
export const divisionOf = (club: number): number => (club / 6) | 0;

export const POSITIONS = ['GK', 'DF', 'MF', 'FW'];

/**
 * Slot roles. The first four match player positions; attacking midfield (AM) and wide midfield (WM)
 * are midfield slots that forwards can also fill with little loss.
 */
export const ROLES = ['GK', 'DF', 'MF', 'FW', 'AM', 'WM'];
/** The line of the pitch each role plays in (0 goal, 1 defence, 2 midfield, 3 attack), for drawing. */
export const ROLE_LINE = [0, 1, 2, 3, 2, 2];

/** Formation: the role of each outfield slot, from defence to attack, left to right within a line. */
export const FORMATIONS: Record<string, number[]> = {
  '4-4-2': [1, 1, 1, 1, 5, 2, 2, 5, 3, 3],
  '4-3-3': [1, 1, 1, 1, 2, 2, 2, 3, 3, 3],
  '4-5-1': [1, 1, 1, 1, 5, 2, 2, 2, 5, 3],
  '4-2-3-1': [1, 1, 1, 1, 2, 2, 4, 4, 4, 3],
  '3-5-2': [1, 1, 1, 5, 2, 2, 2, 5, 3, 3],
  '3-4-3': [1, 1, 1, 5, 2, 2, 5, 3, 3, 3],
  '5-3-2': [1, 1, 1, 1, 1, 2, 2, 2, 3, 3],
};
export const FORMATION_NAMES = Object.keys(FORMATIONS);

/** Formations the computer clubs choose from. */
export const COMPUTER_FORMATIONS = FORMATION_NAMES;

/** Players in a matchday squad who don't start: up to 5 of them can come on. */
export const BENCH_SIZE = 9;

/** Styles. Possession beats counter, counter beats high press, high press beats possession. */
export const STYLES = ['Possession', 'Counter', 'High press'];
export const MENTALITIES = ['Defensive', 'Balanced', 'Attacking'];
/** Training focus: the first four raise that skill; Recovery restores more energy. */
export const TRAINING_FOCUS = ['Finishing', 'Passing', 'Defending', 'Pace', 'Recovery'];

/**
 * How much each skill (finishing, passing, tackling, pace, goalkeeping) counts toward
 * the overall rating at each position (GK, DF, MF, FW).
 */
export const SKILL_WEIGHTS = [
  [0, 0.1, 0, 0.05, 0.85],
  [0, 0.2, 0.6, 0.2, 0],
  [0.25, 0.5, 0.25, 0, 0],
  [0.6, 0.15, 0, 0.25, 0],
];

/** Minimum players per position (GK, DF, MF, FW) the computer keeps in a squad. */
export const SQUAD_NEEDS = [3, 7, 7, 5];

/** Dates of the 40 calendar steps in the 2027–28 season: 34 matchdays, then 6 playoff steps. */
export const CALENDAR = '7-17 7-24 7-31 8-7 8-11 8-14 8-21 8-28 9-4 9-11 9-18 9-22 10-9 10-16 10-20 10-23 10-30 11-6 11-10 11-20 11-27 12-4 2-12 2-19 2-26 3-4 3-8 3-11 3-18 4-1 4-8 4-15 4-22 4-29 5-6 5-10 5-13 5-17 5-21 5-27'
  .split(' ')
  .map((s) => {
    const [month, day] = s.split('-').map(Number);
    return new Date(month > 6 ? 2027 : 2028, month - 1, day, 12);
  });

export const PLAYOFF_STEPS = ['First round, leg 1', 'First round, leg 2', 'Quarterfinal, leg 1', 'Quarterfinal, leg 2', 'Semifinal', 'MLS Cup'];

/** Playoff bracket: first-round pairs of seeds, in bracket order. */
export const BRACKET = [[1, 16], [8, 9], [5, 12], [4, 13], [2, 15], [7, 10], [6, 11], [3, 14]];

/** Rating points added for 2026 seasons that pay alone undersells. */
export const RATING_BONUS: Record<string, number> = {
  'Lionel Messi': 5, Guilherme: 8, 'Antoine Griezmann': 2, 'Petar Musa': 8, 'Anders Dreyer': 8, 'Denis Bouanga': 6,
  'Luis Suárez': 13, 'Kristoffer Velde': 6, 'Allan Saint-Maximin': 1, 'Sam Surridge': 6, 'André Luiz': 4, 'Gonzalo Tapia': 7,
  'Brian White': 9, 'Nicolás Fernández': 4, 'Tai Baribo': 5, 'Marco Reus': 6, 'Hugo Lloris': 4, 'Cavan Sullivan': 4,
  'Simon Becher': 4, 'Brian Schwake': 10, 'Stefan Frei': 3, 'Julian Hall': 2, 'Diego Luna': 6, 'Hany Mukhtar': 3,
  'Carles Gil': 2, 'Josef Martínez': 2, 'Alexis Sánchez': -2, 'Robert Lewandowski': -1, 'Matt Freese': 3, 'Roman Celentano': 3,
  'Max Arfsten': 0,
};

/** Potential set by hand for a few young real players. */
export const POTENTIAL_OVERRIDE: Record<string, number> = { 'Cavan Sullivan': 89, 'Julian Hall': 83 };

/** Names for generated (academy and free agent) players. */
export const FIRST_NAMES = 'Aaron Adrian Alejandro Amir Andre Anton Ben Bruno Caleb Carlos Cedric Cole Damian Daniel Darius Dario Diego Dylan Eli Emeka Emil Enzo Erik Ethan Felix Filip Gabriel Gideon Hugo Ibrahim Isaac Ivan Jalen Jamal Javier Jonas Jordan Josef Julian Kai Karim Kofi Kwame Lars Leon Liam Luca Lucas Luis Malik Marco Marcus Mateo Matias Max Miles Milan Nico Noah Oliver Omar Oscar Owen Pablo Pavel Rafael Reggie Rico Ruben Samir Santiago Sebastian Simon Soren Tariq Theo Thiago Tomas Tyler Victor Will Yusuf Zach'.split(' ');
export const LAST_NAMES = 'Abara Acheson Adeyi Alcaraz Almonte Amsel Arroyo Asante Baptista Barlow Bassey Beckett Belmar Bergqvist Blanchard Boateng Brennan Cabral Calloway Campos Carver Castellan Chaudry Cordero Corrigan Dacosta Dahl Delacroix Demir Dorsey Duarte Eklund Espino Fairbanks Falk Ferrante Fofana Galindo Garrity Gaspard Greaves Haddad Halloran Hartmann Holloway Ibarra Idowu Iversen Jankovic Jarrett Kessler Kimura Kowal Lacroix Lindqvist Lockhart Madera Malone Marchetti Mbaye Mcallen Medrano Mensah Montoya Moreau Nakata Navarro Nkemdi Novak Obando Oduya Okafor Olander Osei Paquette Pellerin Pereda Petrov Quansah Quintero Radic Ramsey Renner Ridley Rivas Rosario Sandoval Santoro Schaefer Sheridan Sorensen Tavares Thibault Toure Tremblay Ugarte Valdez Vance Varela Vidmar Wexler Whitlock Yamada Yeboah Zamora Zielin'.split(' ');
