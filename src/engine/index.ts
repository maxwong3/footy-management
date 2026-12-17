/**
 * Touchline engine: the world, match simulation, transfers and the season cycle.
 * No page code in here: everything works on the plain JSON game state (Game).
 */
export * from './types';
export * from './constants';
export { formationSlots, overall, overallAt, positionFit, ratingAt, marketValue, wage } from './ratings';
export { squadOf, isAvailable } from './players';
export { autoLineup, autoBench, clubStrength, lineupStrength, fixMyLineup } from './lineup';
export { chemistry, chemistryFactor, SETTLE_MATCHDAYS, type Chemistry } from './chemistry';
export { createGame, takeJob, targetText } from './world';
export { matchDate, fixtures, table, standings, type TableRow, type Standings } from './league';
export { createMatch, tickMatch, playMatch, substitute, benchOf, type MatchOptions } from './match';
export { playoffRound, todaysFixtures, myFixture, startFixture } from './playoffs';
export { windowOpen, windowText, askingPrice, makeBid, acceptOffer, releasePlayer, type BidResult } from './transfers';
export { advance, newSeason } from './season';
export * from './contracts';
export { signingWage } from './transfers';

/*
 * Short names used by the current page (src/ui.js) and earlier code.
 * New code should use the full names above.
 */
export {
  CLUBS as CL,
  DIVISIONS as DIV,
  POSITIONS as POS,
  FORMATIONS as FORM,
  FORMATION_NAMES as FK,
  STYLES as STY,
  MENTALITIES as MEN,
  TRAINING_FOCUS as TRN,
  PLAYOFF_STEPS as STEP,
  divisionOf as dv,
  ROLES as ROLE,
  ROLE_LINE as LINE,
  BENCH_SIZE as BENCH,
} from './constants';
export {
  formationSlots as slots,
  overall as ovr,
  ratingAt as rate,
  positionFit as fit,
  marketValue as value,
} from './ratings';
export { squadOf as sq, isAvailable as ok } from './players';
export { autoLineup as auto, autoBench as autoBn, fixMyLineup as fixXI, clubStrength as club, lineupStrength as xiStr } from './lineup';
export { chemistry as chem } from './chemistry';
export { createGame as create, takeJob as take, targetText as tgtText } from './world';
export { matchDate as date, standings as stand } from './league';
export { createMatch as match, tickMatch as tick, playMatch as play, substitute as sub, benchOf as bench } from './match';
export { playoffRound as rd, todaysFixtures as today, myFixture as mine, startFixture as start } from './playoffs';
export {
  windowOpen as win,
  windowText as winText,
  askingPrice as ask,
  makeBid as bid,
  acceptOffer as sell,
  releasePlayer as release,
} from './transfers';
