import assert from 'node:assert/strict';
import {chromium, devices} from 'playwright';
import {createGame, throwDart} from '../src/engine.js';
import {finishVisit, throwHit} from './controls.mjs';

const names = ['Alex', 'Bo', 'Sam'];
const closedRows = {15: 3, 16: 3, 17: 3, 18: 3, 19: 3, 20: 3, double: 3, triple: 3, 25: 3};
const scenarios = [
 {mode: 'x01', dart: [20, 2], setUp: game => {game.players[1].score = 40;}},
 {mode: 'cricket', dart: [25, 1], setUp: game => {game.players[1].marks = {...closedRows, 25: 2};}},
 {mode: 'cutthroat', roster: 3, dart: [20, 3], winner: [0], setUp: game => {
  game.active = 2;
  Object.assign(game.players[0], {marks: {...closedRows}, score: 20});
  Object.assign(game.players[2], {marks: {20: 3}, score: 40});
 }},
 {mode: 'around', dart: [25, 2], setUp: game => {game.players[1].progress = 23;}},
 {mode: 'clock', dart: [20, 2], setUp: game => {game.players[1].progress = 20;}},
 {mode: 'shanghai', dart: [1, 3], setUp: game => throwDart(throwDart(game, 1, 1), 1, 2)},
 {mode: 'halve', dart: [25, 2], endRound: 9, setUp: game => {game.players[0].score = 100;game.players[1].score = 70;}},
 {mode: 'countup', dart: [20, 1], endRound: 8, winner: [0, 1], setUp: game => {game.players[0].score = 100;game.players[1].score = 80;}},
 {mode: 'baseball', dart: [9, 3], endRound: 9, setUp: game => {game.players[0].score = 42;game.players[1].score = 40;}},
 {mode: 'killer', roster: 3, dart: [3, 2], setUp: game => {
  game.players[0].lives = 0;
  game.players[1].killer = true;
  game.players[2].lives = 1;
 }},
 {mode: 'elimination', dart: [20, 1], setUp: game => {game.players[1].score = 281;}},
 {mode: 'golf', dart: [9, 2], endRound: 9, setUp: game => {game.players[0].score = 12;game.players[1].score = 10;}}
];

function finalPosition({mode, roster = 2, endRound = 1, setUp}, matchId) {
 const game = {...createGame(mode, names.slice(0, roster)), active: 1, round: endRound, matchId, historyRecorded: false};
 return {version: 1, game: setUp(game) ?? game, history: [], matches: []};
}

const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox']});
try {
 const page = await browser.newPage({...devices['Pixel 7'], viewport: {width: 320, height: 640}, locale: 'en-US'});
 const errors = [];
 page.on('pageerror', error => errors.push(error.message));
 await page.goto(process.env.TEST_BASE_URL || 'http://127.0.0.1:3000');
 const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('dartclub')));
 for (const scenario of scenarios) {
  const {mode, dart: [number, ring], endRound, winner = [1]} = scenario;
  for (const input of ['inline', 'calculator']) {
   const label = `${mode}/${input}`;
   const state = finalPosition(scenario, label);
   await page.evaluate(value => localStorage.setItem('dartclub', JSON.stringify(value)), state);
   await page.reload();
   assert.equal(await page.locator('.match').getAttribute('data-game-mode'), mode);
   assert.equal(await page.locator('.active-player .player-name b').innerText(), names[state.game.active]);
   if (mode === 'killer') assert.equal(await page.locator('.eliminated .player-name small').innerText(), 'D1 · OUT');
   if (input === 'calculator') {
    await page.locator('#calculator').click();
    const field = number === 25 ? (ring === 2 ? '#calculator-bullseye' : '#calculator-bull') : `[data-board-n="${number}"][data-board-m="${ring}"]`;
    await page.locator(field).first().click();
    assert.deepEqual(await saved(), state, `${label} saved a draft before Done`);
    await page.locator('#calculator-done').click();
   } else if (mode === 'halve' && number === 25 && ring === 2) {
    await page.locator('[data-hit="bullseye"]').click();
    await page.locator('#add-dart').click();
   } else await throwHit(page, number, ring);

   if (endRound) await finishVisit(page);
   await page.locator('.winner').waitFor();
   const completed = await saved();
   assert.deepEqual(completed.game.winner, winner, label);
   assert.equal(completed.matches.length, 1, label);
   assert.deepEqual(completed.matches[0].winner, winner, label);
   assert.equal(completed.matches[0].winningFinish.kind, endRound ? 'round' : 'darts', label);
   await page.reload();
   assert.deepEqual(await saved(), completed, `${label} lost a completed match on reload`);
   await page.locator('#match-history').click();
   await page.locator('.history-card summary').click();
   assert.equal(await page.locator('.history-player-winner').count(), winner.length, label);
   await page.locator('#close-history').click();
   await page.locator('#undo').click();
   const corrected = await saved();
   assert.equal(corrected.game.winner, null, label);
   assert.deepEqual(corrected.matches, [], label);
  }
 }
 assert.deepEqual(errors, []);
 console.log('Outcome checks passed: all 12 games finish through both input methods, with winner, history, reload, and Undo verified.');
} finally {
 await browser.close();
}
