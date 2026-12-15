import {checkout, completeVisit, cricketTargets, endTurn, isBust, target, throwDart} from './engine.js';

export const BOT_NAME = 'Bot';
export const isBotTurn = game => game?.vsBot === true && game.active === 1 && game.winner === null;

function numberHit(number, random) {
 const ring = random();
 const multiplier = ring < 0.18 ? 2 : ring < 0.30 && number !== 25 ? 3 : 1;
 return {n: number, m: multiplier};
}

function aimAtTarget(game, random) {
 const player = game.players[1], opponent = game.players[0];
 switch (game.mode) {
  case 'x01': {
   if (player.score <= 180) {
    const route = checkout(player.score, 3 - game.darts.length, game.options.doubleOut)
     ?? checkout(player.score, 3, game.options.doubleOut);
    if (route) return route[0];
   }
   return numberHit(20, random);
  }
  case 'elimination': {
   const remaining = 301 - player.score;
   if (remaining <= 20) return {n: remaining, m: 1};
   if (remaining <= 40 && remaining % 2 === 0) return {n: remaining / 2, m: 2};
   if (remaining <= 60 && remaining % 3 === 0) return {n: remaining / 3, m: 3};
   return remaining <= 60 ? {n: 20, m: 1} : numberHit(20, random);
  }
  case 'cricket':
  case 'cutthroat': {
   const rows = cricketTargets(game);
   const row = rows.find(row => (player.marks[row] ?? 0) < 3)
    ?? rows.find(row => typeof row === 'number' && (opponent.marks[row] ?? 0) < 3);
   if (row === 'double' || row === 'triple') return {n: null, m: row === 'double' ? 2 : 3, category: row};
   return numberHit(row ?? 20, random);
  }
  case 'clock': return {n: player.progress, m: 2};
  case 'killer': return {n: player.killer ? opponent.target : player.target, m: 2};
  case 'golf': return {n: game.round, m: 2};
  case 'countup': return numberHit(20, random);
  default: {
   // Around the World, Halve-it, Shanghai and Baseball share the current board target.
   const wanted = target(game);
   if (wanted === 'Double' || wanted === 'Triple') return {n: 1 + Math.floor(random() * 20), m: wanted === 'Double' ? 2 : 3};
   return numberHit(wanted === 'Bull' ? 25 : wanted, random);
  }
 }
}

function randomDart(game, random) {
 const roll = random();
 if (roll < 0.12) return {n: 0, m: 1};
 const aim = aimAtTarget(game, random);
 const exactThreshold = {1: 0.70, 2: 0.36, 3: 0.32};
 if (roll < exactThreshold[aim.m]) return aim;
 if (aim.n !== null && roll < 0.76) return {n: aim.n, m: 1};
 const field = 1 + Math.floor(random() * 21);
 return numberHit(field === 21 ? 25 : field, random);
}

/** Use the same scoring rules as a human and return one complete, saveable visit. */
export function playBotTurn(game, random = Math.random) {
 if (!isBotTurn(game)) return game;
 let visit = game;
 while (visit.winner === null && visit.darts.length < 3) {
  const {n, m, category} = randomDart(visit, random);
  visit = throwDart(visit, n, m, category);
  if (game.mode === 'golf' && n === game.round && m === 2) break;
 }
 const lastBotVisit = {darts: visit.darts.filter(dart => !dart.bust), bust: isBust(visit)};
 const next = game.mode === 'x01' ? completeVisit(visit) : endTurn(visit);
 return {...next, lastBotVisit};
}
