import assert from 'node:assert/strict';
import test from 'node:test';
import {BOT_NAME, isBotTurn, playBotTurn} from '../src/bot.js';
import {MODES, completeVisit, createGame, endTurn, throwDart} from '../src/engine.js';
import {prepareMatchState} from '../src/match-history.js';
import {readSavedState} from '../src/state-validation.js';

function botGame(mode, options) {
 return {...createGame(mode, ['Alex', BOT_NAME], options, 1), matchId: mode, vsBot: true};
}

function seededRolls() {
 let seed = 7393;
 return () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2**32;
 };
}

test('a random bot visit uses real darts and only runs on the bot seat', () => {
 const localGame = createGame('x01', ['Alex', BOT_NAME], {start: 301}, 1);
 assert.equal(playBotTurn(localGame), localGame);
 const game = botGame('x01', {start: 301});
 const misses = playBotTurn(game, () => 0.01);
 const hits = playBotTurn(game, () => 0.50);
 assert.deepEqual(misses.lastBotVisit.darts, Array(3).fill({n: 0, m: 1}));
 assert.deepEqual(hits.lastBotVisit.darts, Array(3).fill({n: 20, m: 1}));
 assert.equal(hits.active, 0);
 assert.equal(hits.players[1].score, 241);
 assert.equal(hits.lastVisit.total, 60);
 assert.equal(game.players[1].score, 301);
 assert.equal(playBotTurn(hits), hits);
});

test('the bot stops immediately at a winning double or the best Golf stroke', () => {
 const x01 = botGame('x01', {start: 301});
 x01.players[1].score = 32;
 const finish = playBotTurn(x01, () => 0.20);
 assert.deepEqual(finish.winner, [1]);
 assert.deepEqual(finish.winningFinish, {kind: 'darts', player: 1, darts: [{n: 16, m: 2}]});
 assert.deepEqual(finish.lastBotVisit.darts, finish.winningFinish.darts);

 const golf = playBotTurn(botGame('golf'), () => 0.20);
 assert.deepEqual(golf.lastBotVisit.darts, [{n: 1, m: 2}]);
 assert.equal(golf.players[1].score, 1);
 assert.equal(golf.active, 0);
});

test('the bot completes a legal match in every ruleset and its result survives a save', () => {
 const variants = {
  x01: [301, 501, 701, 1001].flatMap(start => [false, true].map(doubleOut => ({start, doubleOut}))),
  cricket: ['classic', 'extended'].flatMap(cricketVariant => ['close', 'points'].map(cricketWin => ({cricketVariant, cricketWin}))),
  cutthroat: ['classic', 'extended'].map(cricketVariant => ({cricketVariant})),
  around: ['classic', 'extended'].map(aroundVariant => ({aroundVariant})),
  halve: [false, true].map(bullseyeOnTriple => ({bullseyeOnTriple}))
 };
 for (const {id} of MODES) for (const options of variants[id] ?? [{}]) {
  const label = `${id} ${JSON.stringify(options)}`;
  const initial = botGame(id, options);
  const random = seededRolls();
  let game = initial;
  for (let turn = 0; turn < 300 && game.winner === null; turn++) {
   if (isBotTurn(game)) {
    game = playBotTurn(game, random);
   } else {
    for (let dart = 0; dart < 3; dart++) game = throwDart(game, 0, 1);
    game = id === 'x01' ? completeVisit(game) : endTurn(game);
   }
  }
  assert.deepEqual(game.winner, [1], label);
  const archive = prepareMatchState([], initial, game);
  const restored = readSavedState(JSON.stringify({version: 1, ...archive, history: [initial]}));
  assert.equal(restored.damaged, false, label);
  assert.deepEqual(restored.game, archive.game, label);
  assert.equal(restored.matches[0].players[1].name, BOT_NAME, label);
  assert.deepEqual(restored.matches[0].winningFinish, game.winningFinish, label);
 }
});
