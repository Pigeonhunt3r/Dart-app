import assert from 'node:assert/strict';
import test from 'node:test';
import {MODES, checkout, completeVisit, createGame, endTurn, recordTotal, throwDart} from '../src/engine.js';
import {prepareMatchState} from '../src/match-history.js';
import {readSavedState} from '../src/state-validation.js';

const numbers = Array.from({length: 20}, (_, index) => index + 1);
const miss = [0, 1];
const darts = [miss, ...numbers.flatMap(number => [1, 2, 3].map(ring => [number, ring])), [25, 1], [25, 2]];
const limitedRounds = {shanghai: 7, halve: 9, countup: 8, baseball: 9, golf: 9};
const halveTargets = [15, 16, 'double', 17, 18, 'triple', 19, 20, 25];
const roster = Array.from({length: 8}, (_, index) => `Player ${index + 1}`);
const multiplayerOnly = new Set(['cutthroat', 'killer', 'elimination']);
const variants = {
 x01: [301, 501, 701, 1001].flatMap(start => [false, true].map(doubleOut => ({start, doubleOut}))),
 cricket: ['classic', 'extended'].flatMap(cricketVariant => ['close', 'points'].map(cricketWin => ({cricketVariant, cricketWin}))),
 cutthroat: ['classic', 'extended'].map(cricketVariant => ({cricketVariant})),
 around: ['classic', 'extended'].map(aroundVariant => ({aroundVariant})),
 halve: [false, true].map(bullseyeOnTriple => ({bullseyeOnTriple}))
};
const configurations = MODES.flatMap(({id}) => (variants[id] ?? [{}]).map(options => ({mode: id, options})));

function attackDoubleOut(remaining) {
 if (remaining > 62) return [20, 3];
 if (remaining === 50) return [25, 2];
 if (remaining > 60) return [remaining - 50, 1];
 if (remaining > 40) return [remaining - 40, 1];
 return remaining % 2 ? [1, 1] : [remaining / 2, 2];
}

function cricketRows(options) {
 return [15, 16, 17, 18, 19, 20, ...(options.cricketVariant === 'extended' ? ['double', 'triple'] : []), 25];
}

function attackCricket(game, player) {
 const row = cricketRows(game.options).find(row => (player.marks[row] ?? 0) < 3);
 if (row === undefined) return miss;
 if (row === 'double' || row === 'triple') return [null, row === 'double' ? 2 : 3, row];
 if (row === 25) return [25, (player.marks[25] ?? 0) < 2 ? 2 : 1];
 return [row, 3];
}

function aim(game, immediateShanghai = false) {
 const {mode, active, players, round, options} = game;
 const player = players[active];
 switch (mode) {
  case 'x01':
   if (options.doubleOut) return attackDoubleOut(player.score);
   return player.score > 60 ? [20, 3] : [Math.min(20, player.score), 1];
  case 'cricket':
  case 'cutthroat': return attackCricket(game, player);
  case 'around':
   if (player.progress <= 20) return [player.progress, 3];
   if (options.aroundVariant === 'extended' && player.progress < 23) return [8, player.progress === 21 ? 2 : 3];
   return [25, 1];
  case 'clock': return [player.progress, 2];
  case 'shanghai': return [round, immediateShanghai ? game.darts.length + 1 : 3];
  case 'countup': return [20, 3];
  case 'baseball': return [round, 3];
  case 'halve': {
   const wanted = halveTargets[round - 1];
   if (wanted === 'double') return [25, 2];
   if (wanted === 'triple') return options.bullseyeOnTriple ? [25, 2] : [20, 3];
   return [wanted, wanted === 25 ? 2 : 3];
  }
  case 'golf': return [round, 2];
  case 'killer': return [player.killer ? players.find((other, index) => index !== active && other.lives > 0).target : player.target, 2];
  case 'elimination': {
   const needed = 301 - player.score;
   return needed >= 60 ? [20, 3] : [Math.min(20, needed), 1];
  }
  default: throw new Error(`Missing strategy for ${mode}`);
 }
}

function finishVisit(game) {
 return game.mode === 'x01' ? completeVisit(game) : endTurn(game);
}

function playMatch(initial, favored, {immediateShanghai = false, random} = {}) {
 let game = initial;
 let prior = game;
 let thrown = 0;
 let visits = 0;
 const visitsPerPlayer = Array(game.players.length).fill(0);
 while (game.winner === null && visits < 150) {
  const scoredPlayer = favored.includes(game.active);
  const limit = game.mode === 'golf' ? (random ? 1 + Math.floor(random() * 3) : 1) : 3;
  visits++;
  visitsPerPlayer[game.active]++;
  while (game.darts.length < limit && game.winner === null) {
   prior = game;
   const dart = random && random() < 0.6 ? darts[Math.floor(random() * darts.length)] : scoredPlayer ? aim(game, immediateShanghai) : miss;
   game = throwDart(game, ...dart);
   thrown++;
  }
  if (game.winner === null) {
   prior = game;
   game = finishVisit(game);
  }
 }
 return {game, prior, thrown, visitsPerPlayer};
}

function verifyArchive(game, prior, expected) {
 const finished = prepareMatchState([], prior, game);
 const reloaded = readSavedState(JSON.stringify({version: 1, game: finished.game, history: [prior], matches: finished.matches}));
 assert.equal(reloaded.damaged, false);
 assert.deepEqual(reloaded.game, finished.game);
 assert.deepEqual(reloaded.history, [prior]);
 assert.equal(reloaded.matches.length, 1);
 assert.deepEqual(reloaded.matches[0].winner, expected);
 assert.deepEqual(reloaded.matches[0].winningFinish, game.winningFinish);
 assert.deepEqual(prepareMatchState(reloaded.matches, reloaded.game, prior).matches, []);
 assert.equal(prepareMatchState(reloaded.matches, reloaded.game, reloaded.game).matches.length, 1);
 assert.equal(throwDart(game, ...miss), game);
 assert.equal(endTurn(game), game);
}

function expectedWinners(game) {
 const {players, mode, options, round, winningFinish} = game;
 const scores = players.map(player => player.score);
 const best = mode === 'golf' || mode === 'cutthroat' ? Math.min(...scores) : Math.max(...scores);
 if (winningFinish.kind === 'round') assert.equal(round, limitedRounds[mode]);
 return players.flatMap((player, index) => {
  let wins;
  if (winningFinish.kind === 'round') wins = player.score === best;
  else if (mode === 'x01') wins = player.score === 0;
  else if (mode === 'elimination') wins = player.score === 301;
  else if (mode === 'killer') wins = player.lives > 0;
  else if (mode === 'clock') wins = player.progress === 21;
  else if (mode === 'around') wins = player.progress === (options.aroundVariant === 'extended' ? 24 : 22);
  else if (mode === 'shanghai') wins = index === game.active && [1, 2, 3].every(ring => game.darts.some(dart => dart.n === round && dart.m === ring));
  else wins = cricketRows(options).every(row => player.marks[row] === 3) && ((mode === 'cricket' && options.cricketWin === 'close') || player.score === best);
  return wins ? [index] : [];
 });
}

test('all rulesets complete from every supported roster size and starter position', t => {
 let matches = 0;
 let throws = 0;
 for (const {mode, options} of configurations) {
  for (let count = multiplayerOnly.has(mode) ? 2 : 1; count <= 8; count++) {
   for (let starter = 0; starter < count; starter++) {
    const label = `${mode} ${JSON.stringify(options)} with ${count} players starting at seat ${starter + 1}`;
    const initial = {...createGame(mode, roster.slice(0, count), options, starter), matchId: label};
    const expected = [(starter + 1) % count];
    const {game, prior, thrown, visitsPerPlayer} = playMatch(initial, expected);
    assert.deepEqual(game.winner, expected, label);
    const rounds = limitedRounds[mode];
    if (rounds) {
     assert.deepEqual(visitsPerPlayer, Array(count).fill(rounds), label);
     assert.equal(game.round, rounds, label);
     assert.equal(game.winningFinish.kind, 'round', label);
    }
    assert.deepEqual(expectedWinners(game), expected, label);
    verifyArchive(game, prior, expected);
    matches++;
    throws += thrown;
   }
  }
 }
 t.diagnostic(`${matches} completed matches, ${throws} darts, ${configurations.length} rulesets`);
});

test('round-limited games record every tied winner and every Shanghai order wins immediately', t => {
 let shared = 0;
 for (const {mode, options} of configurations.filter(({mode}) => Object.hasOwn(limitedRounds, mode))) {
  for (let count = 2; count <= 8; count++) {
   for (let starter = 0; starter < count; starter++) {
    for (const tied of [Array.from({length: count}, (_, index) => index), [0, count - 1]]) {
     const initial = createGame(mode, roster.slice(0, count), options, starter);
     const {game, prior, visitsPerPlayer} = playMatch(initial, tied);
     assert.deepEqual(game.winner, tied, mode);
     assert.deepEqual(visitsPerPlayer, Array(count).fill(limitedRounds[mode]));
     verifyArchive(game, prior, tied);
     shared++;
    }
   }
  }
 }
 const permutations = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]];
 for (let round = 1; round <= 7; round++) {
  for (const order of permutations) {
   let game = createGame('shanghai', roster.slice(0, 2), {}, 1);
   while (game.round < round) game = endTurn(throwDart(game, ...miss));
   for (const ring of order) game = throwDart(game, round, ring);
   assert.deepEqual(game.winner, [1]);
   assert.equal(game.winningFinish.kind, 'darts');
  }
 }
 t.diagnostic(`${shared} shared-win matches and 42 immediate Shanghai finishes`);
});

test('X01 agrees with exhaustive one-, two- and three-dart score sets', t => {
 const values = [...new Set(darts.map(([number, ring]) => number * ring))];
 const from = (base, suffixes) => new Set([...base].flatMap(total => suffixes.map(suffix => total + suffix)));
 const prefixTotals = [new Set([0])];
 for (let count = 1; count <= 3; count++) prefixTotals.push(from(prefixTotals[count - 1], values));
 const doubleFields = numbers.map(number => number * 2);
 const possibleInThree = [from(prefixTotals[2], doubleFields), from(prefixTotals[2], [50])];
 let comparisons = 0;
 for (let count = 1; count <= 3; count++) {
  const numbered = from(prefixTotals[count - 1], doubleFields);
  const bull = from(prefixTotals[count - 1], [50]);
  for (let score = 1; score <= 180; score++) {
   for (const doubleOut of [false, true]) {
    const expected = doubleOut ? numbered.has(score) || bull.has(score) : prefixTotals[count].has(score);
    const route = checkout(score, count, doubleOut);
    assert.equal(Boolean(route), expected, `${score} in ${count} darts, double-out=${doubleOut}`);
    if (route) {
     assert.ok(route.length <= count);
     assert.equal(route.reduce((sum, dart) => sum + dart.n * dart.m, 0), score);
     if (doubleOut) assert.equal(route.at(-1).m, 2);
    }
    comparisons++;
   }
   const game = createGame('x01', ['Player']);
   game.players[0].score = score;
   for (const [index, [finish, totals]] of [['double', numbered], ['bullseye', bull]].entries()) {
    const check = () => recordTotal(game, score, finish, count);
    if (!prefixTotals[3].has(score)) assert.throws(check, /possible score/);
    else if (totals.has(score)) assert.deepEqual(check().winner, [0]);
    else if (possibleInThree[index].has(score)) assert.throws(check, /selected dart count/);
    else assert.equal(check().players[0].score, score);
    comparisons++;
   }
  }
 }
 t.diagnostic(`${comparisons} checkout and manual-entry comparisons`);
});

test('every board field is checked at each Around and Clock target', t => {
 let attempts = 0;
 for (const [mode, targets] of [
  ['around', [...numbers, 'bull']],
  ['around', [...numbers, 'double', 'triple', 'bull']],
  ['clock', numbers]
 ]) {
  const extended = targets.includes('double');
  for (const [index, target] of targets.entries()) {
   const game = createGame(mode, ['Player'], {aroundVariant: extended ? 'extended' : 'classic'});
   game.players[0].progress = index + 1;
   for (const [number, ring] of darts) {
    const numbered = number >= 1 && number <= 20;
    const hit = mode === 'clock' ? number === target && ring === 2
     : target === 'bull' ? number === 25
      : target === 'double' ? numbered && ring === 2
       : target === 'triple' ? numbered && ring === 3 : number === target;
    const advance = hit ? (extended && typeof target === 'number' ? ring : 1) : 0;
    const expected = Math.min(typeof target === 'number' && extended ? targets.length : targets.length + 1, index + 1 + advance);
    const result = throwDart(game, number, ring);
    assert.equal(result.players[0].progress, expected, `${mode}/${target} with ${number} × ${ring}`);
    assert.deepEqual(result.winner, expected > targets.length ? [0] : null);
    attempts++;
   }
  }
 }
 t.diagnostic(`${attempts} precision-target attempts`);
});

function expectedRoundScore(mode, round, number, ring, startingScore, options) {
 switch (mode) {
  case 'shanghai': return startingScore + (number === round ? number * ring : 0);
  case 'baseball': return startingScore + (number === round ? ring : 0);
  case 'countup': return startingScore + number * ring;
  case 'golf': return startingScore + (number === round ? [3, 1, 2][ring - 1] : 5);
  case 'halve': {
   const wanted = halveTargets[round - 1];
   const hit = wanted === 'double' ? ring === 2
    : wanted === 'triple' ? (ring === 3 || (options.bullseyeOnTriple && number === 25 && ring === 2))
     : number === wanted;
   return hit ? startingScore + number * ring : Math.floor(startingScore / 2);
  }
  default: throw new Error(`Missing round scores for ${mode}`);
 }
}

test('every board field scores correctly in each round-limited game', t => {
 let attempts = 0;
 for (const {mode, options} of configurations.filter(({mode}) => Object.hasOwn(limitedRounds, mode))) {
  for (let round = 1; round <= limitedRounds[mode]; round++) {
   const game = createGame(mode, roster.slice(0, 2), options);
   game.round = round;
   game.players[0].score = 41;
   for (const [number, ring] of darts) {
    const result = endTurn(throwDart(game, number, ring));
    assert.equal(result.players[0].score, expectedRoundScore(mode, round, number, ring, 41, options), `${mode}/${round} with ${number} × ${ring}`);
    assert.equal(result.players[1].score, game.players[1].score);
    assert.equal(result.winner, null);
    attempts++;
   }
  }
 }
 t.diagnostic(`${attempts} round-specific scoring attempts`);
});

test('games with no fixed round count can stall without awarding a result', () => {
 for (const {mode, options} of configurations.filter(({mode}) => !Object.hasOwn(limitedRounds, mode))) {
  const {game, thrown} = playMatch(createGame(mode, roster, options, 7), []);
  assert.equal(thrown, 450);
  assert.equal(game.winner, null, mode);
  assert.ok(game.round > 1, mode);
  assert.deepEqual(prepareMatchState([], null, game).matches, []);
 }
});

function seededRandom(seed) {
 let state = seed;
 return () => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 4294967296;
 };
}

test('seeded mixed play never drops a valid game or records two copies of a result', t => {
 let samples = 0;
 let threw = 0;
 let finished = 0;
 for (const {mode, options} of configurations) {
  for (let seed = 1; seed <= 24; seed++) {
   const count = (multiplayerOnly.has(mode) ? 2 : 1) + seed % (multiplayerOnly.has(mode) ? 7 : 8);
   const initial = createGame(mode, roster.slice(0, count), options, seed % count);
   const {game, prior, thrown} = playMatch(initial, [...initial.players.keys()], {random: seededRandom(seed), immediateShanghai: true});
   if (game.winner === null) {
    const serialized = JSON.stringify({version: 1, game, history: [prior], matches: []});
    assert.deepEqual(readSavedState(serialized), {game, history: [prior], matches: [], damaged: false}, `${mode}, seed ${seed}`);
   } else {
    const expected = expectedWinners(game);
    assert.deepEqual(game.winner, expected, `${mode}, seed ${seed}`);
    verifyArchive(game, prior, expected);
    finished++;
   }
   assert.ok(game.players.every(player => Number.isSafeInteger(player.score) && player.score >= 0));
   assert.ok(game.players.every(player => Object.values(player.marks).every(marks => marks <= 3)));
   if (mode === 'killer') assert.ok(game.players[game.active].lives > 0);
   samples++;
   threw += thrown;
  }
 }
 t.diagnostic(`${samples} seeded sessions, ${finished} completed, ${threw} darts`);
});
