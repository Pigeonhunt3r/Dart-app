import {checkout, completeVisit, cricketTargets, endTurn, isBust, target, throwDart} from './engine.js';

export const BOT_NAME = 'Bot';
export const isBotTurn = game => game?.vsBot === true && game.active === 1 && game.winner === null;

// On-target includes the exact ring and a single on the intended number.
// Medium keeps the original bot's probabilities, including on older saves.
const levels = {
 easy:   {miss: 0.28, onTarget: 0.32, double: 0.09, triple: 0.06, aimTriple: 0.08},
 medium: {miss: 0.12, onTarget: 0.64, double: 0.24, triple: 0.20, aimTriple: 0.12},
 hard:   {miss: 0.05, onTarget: 0.80, double: 0.39, triple: 0.32, aimTriple: 0.48},
 expert: {miss: 0.02, onTarget: 0.92, double: 0.56, triple: 0.48, aimTriple: 0.75}
};
export const BOT_DIFFICULTIES = Object.freeze(Object.keys(levels));
export const DEFAULT_BOT_DIFFICULTY = 'medium';
export function botDifficulty(game) {
 if (game?.vsBot !== true) return null;
 return BOT_DIFFICULTIES.includes(game.botDifficulty) ? game.botDifficulty : DEFAULT_BOT_DIFFICULTY;
}

function numberHit(number, random, aimTriple = 0.12) {
 const ring = random();
 const multiplier = ring < 0.18 ? 2 : ring < 0.18 + aimTriple && number !== 25 ? 3 : 1;
 return {n: number, m: multiplier};
}

function aimAtTarget(game, random, level) {
 const player = game.players[1], opponent = game.players[0];
 const aimNumber = number => numberHit(number, random, level.aimTriple);
 switch (game.mode) {
  case 'x01': {
   if (player.score <= 180) {
    const route = checkout(player.score, 3 - game.darts.length, game.options.doubleOut)
     ?? checkout(player.score, 3, game.options.doubleOut);
    if (route) return route[0];
   }
   return aimNumber(20);
  }
  case 'elimination': {
   const remaining = 301 - player.score;
   if (remaining <= 20) return {n: remaining, m: 1};
   if (remaining <= 40 && remaining % 2 === 0) return {n: remaining / 2, m: 2};
   if (remaining <= 60 && remaining % 3 === 0) return {n: remaining / 3, m: 3};
   return remaining <= 60 ? {n: 20, m: 1} : aimNumber(20);
  }
  case 'cricket':
  case 'cutthroat': {
   const rows = cricketTargets(game);
   const row = rows.find(row => (player.marks[row] ?? 0) < 3)
    ?? rows.find(row => typeof row === 'number' && (opponent.marks[row] ?? 0) < 3);
   if (row === 'double' || row === 'triple') return {n: null, m: row === 'double' ? 2 : 3, category: row};
   return aimNumber(row ?? 20);
  }
  case 'clock': return {n: player.progress, m: 2};
  case 'killer': return {n: player.killer ? opponent.target : player.target, m: 2};
  case 'golf': return {n: game.round, m: 2};
  case 'countup': return aimNumber(20);
  default: {
   // Around the World, Halve-it, Shanghai and Baseball share the current board target.
   const wanted = target(game);
   if (wanted === 'Double' || wanted === 'Triple') return {n: 1 + Math.floor(random() * 20), m: wanted === 'Double' ? 2 : 3};
   return aimNumber(wanted === 'Bull' ? 25 : wanted);
  }
 }
}

function randomDart(game, random, level) {
 const roll = random();
 if (roll < level.miss) return {n: 0, m: 1};
 const aim = aimAtTarget(game, random, level);
 const exact = aim.m === 2 ? level.double : aim.m === 3 ? level.triple : level.onTarget;
 if (roll < level.miss + exact) return aim;
 if (aim.n !== null && roll < level.miss + level.onTarget) return {n: aim.n, m: 1};
 const field = 1 + Math.floor(random() * 21);
 return numberHit(field === 21 ? 25 : field, random);
}

/** Use the same scoring rules as a human and return one complete, saveable visit. */
export function playBotTurn(game, random = Math.random) {
 if (!isBotTurn(game)) return game;
 const level = levels[botDifficulty(game)];
 let visit = game;
 while (visit.winner === null && visit.darts.length < 3) {
  const {n, m, category} = randomDart(visit, random, level);
  visit = throwDart(visit, n, m, category);
  if (game.mode === 'golf' && n === game.round && m === 2) break;
 }
 const lastBotVisit = {darts: visit.darts.filter(dart => !dart.bust), bust: isBust(visit)};
 const next = game.mode === 'x01' ? completeVisit(visit) : endTurn(visit);
 return {...next, lastBotVisit};
}
