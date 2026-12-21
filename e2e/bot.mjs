import assert from 'node:assert/strict';
import {chromium, devices} from 'playwright';
import {createGame} from '../src/engine.js';
import {enterScore, throwHit} from './controls.mjs';

const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox']});
try {
 const page = await browser.newPage({...devices['Pixel 7'], viewport: {width: 320, height: 640}, locale: 'en-US'});
 const errors = [];
 page.on('pageerror', error => errors.push(error.message));
 await page.addInitScript(() => {
  Math.random = () => Number(sessionStorage.getItem('bot-roll') ?? 0.50);
  window.OcheGameStore = {
   load: () => sessionStorage.getItem('bot-game'),
   save: value => {
    const previous = JSON.parse(sessionStorage.getItem('bot-game') || 'null');
    if (previous?.game?.active === 1 && sessionStorage.getItem('fail-bot-save') === 'yes') return false;
    sessionStorage.setItem('bot-game', value);
    return true;
   }
  };
 });
 await page.goto(process.env.TEST_BASE_URL || 'http://127.0.0.1:3000');
 const fields = page.locator('[name=player]:visible');
 const botOption = page.locator('#play-bot');
 const levels = page.getByRole('group', {name: 'Bot difficulty'});
 const level = name => levels.getByRole('radio', {name, exact: true});
 const chooser = page.locator('.starter-dialog');
 const pick = mode => page.locator(`[data-mode=${mode}]`).click();
 const start = () => page.locator('.start-button').click();
 const saved = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('bot-game') || 'null'));
 const roll = value => page.evaluate(value => sessionStorage.setItem('bot-roll', value), value);
 const fail = value => page.evaluate(value => sessionStorage.setItem('fail-bot-save', value ? 'yes' : 'no'), value);

 // The bot fills the other seat. Toggling back retains any names already entered.
 await pick('x01');
 await fields.nth(1).fill('Bo');
 assert.equal(await levels.isVisible(), false);
 await botOption.check();
 assert.equal(await levels.getByRole('radio').count(), 4);
 assert.ok(await level('Medium').isChecked());
 await level('Hard').check();
 assert.equal(await fields.count(), 1);
 assert.equal(await page.locator('#add-player').isVisible(), false);
 assert.equal(await page.locator('#shuffle-starter').isDisabled(), true);
 await botOption.uncheck();
 assert.equal(await levels.isVisible(), false);
 assert.equal(await fields.nth(1).inputValue(), 'Bo');
 await botOption.check();
 assert.ok(await level('Hard').isChecked());
 await fields.first().fill('Alex');
 assert.equal(await page.locator('#shuffle-starter').isDisabled(), false);
 await page.locator('#start').selectOption('301');
 await start();
 assert.deepEqual(await page.locator('.player-name > b').allTextContents(), ['Alex', 'Bot · Hard']);
 assert.equal((await saved()).game.active, 0);
 assert.equal((await saved()).game.botDifficulty, 'hard');

 // Rejected writes leave the human score stored. Retrying records the same bot darts once.
 await fail(true);
 await enterScore(page, 60);
 await page.locator('#retry-bot-turn').waitFor();
 assert.equal(await page.locator('#calculator').count(), 0);
 let state = await saved();
 assert.equal(state.game.active, 1);
 assert.deepEqual(state.game.players.map(player => player.score), [241, 301]);
 await roll(0.01);
 await fail(false);
 await page.locator('#retry-bot-turn').click();
 assert.match(await page.locator('#bot-last-visit').innerText(), /20 → 20 → 20/);
 state = await saved();
 assert.deepEqual(state.game.players.map(player => player.score), [241, 241]);
 assert.equal(state.game.active, 0);
 assert.equal(state.history.length, 1);
 await page.locator('#undo').click();
 state = await saved();
 assert.deepEqual(state.game.players.map(player => player.score), [301, 301]);
 assert.equal(state.game.active, 0);
 assert.equal(state.game.lastBotVisit, undefined);
 assert.equal(state.game.botDifficulty, 'hard');

 // Reload while the bot's visit is still pending. Its missed darts and turn survive another reload.
 await fail(true);
 await enterScore(page, 60);
 await page.locator('#retry-bot-turn').waitFor();
 await fail(false);
 await page.reload();
 assert.match(await page.locator('#bot-last-visit').innerText(), /Miss → Miss → Miss/);
 state = await saved();
 assert.equal(state.game.active, 0);
 assert.deepEqual(state.game.players.map(player => player.score), [241, 301]);
 await page.reload();
 await page.locator('#bot-last-visit').waitFor();
 assert.deepEqual(await saved(), state);
 assert.match(await page.locator('.bot-level').innerText(), /Hard/);
 await page.locator('#leave').click();
 await page.locator('#confirm-alternative').click();
 await pick('countup');
 assert.ok(await level('Hard').isChecked());
 await botOption.uncheck();
 await fields.nth(1).fill('Bot');
 await start();
 await chooser.locator('#starter-player-order').click();
 assert.equal((await saved()).game.vsBot, undefined);
 assert.equal((await saved()).game.botDifficulty, undefined);
 assert.equal(await page.locator('.bot-level').count(), 0);
 await page.locator('#leave').click();
 await page.locator('#confirm-accept').click();

 // Human wins, rematch, and the same opponent in a different game.
 await pick('shanghai');
 await botOption.check();
 assert.ok(await level('Medium').isChecked());
 await level('Easy').check();
 await fields.first().fill('Alex');
 await start();
 async function winShanghai() {
  for (const ring of [1, 2, 3]) await throwHit(page, 1, ring);
  assert.equal(await page.locator('#winner-title').innerText(), 'Alex wins!');
 }
 await winShanghai();
 await page.locator('#rematch').click();
 assert.equal(await chooser.count(), 0);
 assert.equal((await saved()).game.vsBot, true);
 assert.equal((await saved()).game.botDifficulty, 'easy');
 assert.equal((await saved()).matches[0].botDifficulty, 'easy');
 await winShanghai();
 await page.locator('#another-mode').click();
 await pick('golf');
 assert.equal(await botOption.isChecked(), true);
 assert.ok(await level('Easy').isChecked());
 assert.equal(await fields.first().inputValue(), 'Alex');
 await level('Expert').check();
 await roll(0.99);
 await page.locator('#shuffle-starter').click();
 assert.equal(await page.locator('#shuffle-starter-result').innerText(), 'Bot starts.');
 // At this roll only Expert hits the target double.
 await roll(0.52);
 await start();
 assert.match(await page.locator('#bot-last-visit').innerText(), /D1/);
 assert.equal((await saved()).game.botDifficulty, 'expert');
 assert.equal((await saved()).game.players[1].score, 1);
 assert.equal((await saved()).game.starter, 1);

 // A pre-difficulty save still plays as Medium offline and records its actual checkout.
 await roll(0.20);
 const checkout = {...createGame('x01', ['Alex', 'Bot'], {start: 301}, 1), vsBot: true, matchId: 'bot-checkout'};
 checkout.players[1].score = 32;
 await page.evaluate(checkout => {
  const state = JSON.parse(sessionStorage.getItem('bot-game'));
  sessionStorage.setItem('bot-game', JSON.stringify({...state, game: checkout, history: []}));
 }, checkout);
 await page.evaluate(() => navigator.serviceWorker.ready);
 await page.context().setOffline(true);
 await page.reload();
 assert.equal(await page.locator('#winner-title').innerText(), 'Bot wins!');
 await page.locator('#match-history').click();
 assert.match(await page.locator('.history-variant').first().innerText(), /Bot \(Medium\)/);
 await page.locator('.history-card summary').first().click();
 assert.match(await page.locator('.history-finish').first().innerText(), /Bot threw D16/);
 await page.locator('#history-search').fill('Easy');
 assert.equal(await page.locator('.history-card').count(), 2);
 assert.equal(await page.locator('.history-variant').first().innerText(), 'Bot (Easy)');
 assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
 assert.deepEqual(errors, []);
 console.log('Bot checks passed for all four levels, human play, save retry, reload, Undo, rematch, mode switching, shuffled starter, legacy offline checkout and searchable history.');
} finally {
 await browser.close();
}
