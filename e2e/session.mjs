import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {throwHit,finishVisit,chooseAnotherModeInPlayerOrder} from './controls.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({locale:'en-US',viewport:{width:390,height:844},hasTouch:true});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto(process.env.TEST_BASE_URL||'http://127.0.0.1:3000');
const fields=()=>page.locator('[name=player]');
const shuffle=page.locator('#shuffle-starter');
const shuffleResult=page.locator('#shuffle-starter-result');
async function choose(mode){await page.locator(`[data-mode=${mode}]`).click();}
async function names(values){for(let i=0;i<values.length;i++)await fields().nth(i).fill(values[i]);}
async function shuffleWith(sample){
 await page.evaluate(value=>{const original=Math.random;Math.random=()=>{Math.random=original;return value;};},sample);
 await shuffle.click();
}
async function winShanghai(){for(const mult of [1,2,3])await throwHit(page,1,mult);await page.locator('.winner').waitFor();}
async function freshShanghai(){await choose('shanghai');await names(['A','B']);await page.locator('.start-button').click();}
async function assertFresh(){await page.locator('.game-card').first().waitFor();assert.equal(await page.locator('.game-card').count(),12);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dartclub'))?.game??null),null);await choose('shanghai');assert.deepEqual(await fields().evaluateAll(inputs=>inputs.map(input=>input.value)),['','']);await page.locator('#back').click();}

// Every fresh mode starts with required empty fields, rather than generated names.
for(const id of ['x01','cricket','cutthroat','around','clock','shanghai','halve','countup','baseball','killer','elimination','golf']){
 await choose(id);assert.deepEqual(await fields().evaluateAll(inputs=>inputs.map(input=>input.value)),['','']);
 await page.locator('.start-button').click();assert.equal(await page.locator('.active-player').count(),0);
 assert.equal(await fields().first().evaluate(input=>input.validity.valueMissing),true);
 await page.locator('#back').click();
}

// Shuffle picks from the complete roster and keeps the chosen starter through reload.
await choose('shanghai');
assert.equal(await shuffle.isDisabled(),true);
await names(['A','B']);
await page.locator('#add-player').click();
assert.equal(await shuffle.isDisabled(),true);
await fields().nth(2).fill('A');
await shuffleWith(.99);
assert.equal(await shuffleResult.innerText(),'PLAYER 3 · A starts.');
await fields().nth(2).fill('C');
assert.equal(await shuffleResult.textContent(),'');
await shuffleWith(.01);
assert.equal(await shuffleResult.innerText(),'A starts.');
await shuffleWith(.99);
assert.equal(await shuffleResult.innerText(),'C starts.');
assert.deepEqual(await fields().evaluateAll(inputs=>inputs.map(input=>input.value)),['A','B','C']);
await page.locator('.start-button').click();
assert.equal(await page.locator('.active-player .player-name b').innerText(),'C');
await page.reload();
assert.equal(await page.locator('.active-player .player-name b').innerText(),'C');
await finishVisit(page);
assert.equal(await page.locator('.active-player .player-name b').innerText(),'A');
await page.locator('#leave').click();await page.locator('#confirm-accept').click();

await choose('shanghai');await names(['   ','B']);await page.locator('.start-button').click();
assert.equal(await page.locator('.active-player').count(),0);
assert.ok((await page.locator('#form-error').innerText()).trim()||await fields().first().evaluate(input=>!input.checkValidity()));
const specialName='<B & ">';
await names([' A ',specialName]);await page.locator('.start-button').click();
assert.deepEqual(await page.locator('.player-name > b').allTextContents(),['A',specialName]);
await winShanghai();
for(const id of ['rematch','another-mode','end-session'])assert.equal(await page.locator(`#${id}`).count(),1);
const finished=await page.evaluate(()=>localStorage.getItem('dartclub'));
await page.locator('#rematch').tap();
const starterDialog=page.getByRole('dialog',{name:'Closest to Bull starts'});
await starterDialog.waitFor();
assert.equal(await page.locator('.active-player').count(),0);
assert.equal(await page.evaluate(()=>localStorage.getItem('dartclub')),finished);
await page.keyboard.press('Escape');
await starterDialog.waitFor({state:'hidden'});
assert.equal(await page.locator('#rematch').evaluate(button=>button===document.activeElement),true);
assert.equal(await page.evaluate(()=>localStorage.getItem('dartclub')),finished);
await page.locator('#rematch').tap();
await starterDialog.getByRole('button',{name:'PLAYER 2 · '+specialName,exact:true}).tap();
await starterDialog.waitFor({state:'hidden'});
assert.equal(await page.locator('.active-player > strong').innerText(),'0');
assert.equal(await page.locator('.active-player .player-name > b').innerText(),specialName);
assert.deepEqual(await page.locator('.player-name > b').allTextContents(),['A',specialName]);
assert.match(await page.locator('#pending-dart').innerText(),/—/);assert.equal(await page.locator('#add-dart').isDisabled(),true);
assert.equal(await page.locator('#undo').isDisabled(),true);
await page.reload();assert.equal(await page.locator('.active-player .player-name > b').innerText(),specialName);
await winShanghai();await page.locator('#another-mode').tap();
await starterDialog.waitFor();
assert.equal(await page.locator('#continue-roster').count(),0);
const completedRematch=await page.evaluate(()=>localStorage.getItem('dartclub'));
await starterDialog.getByRole('button',{name:'PLAYER 2 · '+specialName,exact:true}).tap();
assert.equal(await page.locator('#next-starter-name').innerText(),specialName+' starts.');
assert.equal(await page.evaluate(()=>localStorage.getItem('dartclub')),completedRematch);
assert.match(await page.locator('#continue-roster').innerText(),/A/);assert.ok((await page.locator('#continue-roster').innerText()).includes(specialName));
await page.reload();await page.locator('.winner').waitFor();
assert.deepEqual(await page.locator('.player-name > b').allTextContents(),['A',specialName]);
await chooseAnotherModeInPlayerOrder(page);
await page.locator('#back-result').click();await page.locator('.winner').waitFor();
await chooseAnotherModeInPlayerOrder(page);assert.equal(await page.evaluate(()=>window.ocheClubBack()),true);await page.locator('.winner').waitFor();
await page.locator('#another-mode').tap();
await starterDialog.getByRole('button',{name:'PLAYER 2 · '+specialName,exact:true}).tap();
await choose('cricket');
assert.deepEqual(await fields().evaluateAll(inputs=>inputs.map(input=>input.value)),['A',specialName]);
assert.equal(await page.locator('#chosen-starter-result').innerText(),specialName+' starts.');
assert.equal(await page.locator('#start-label').innerText(),'Start game');
const chooseStarter=page.getByRole('button',{name:'Choose starter',exact:true});
await page.locator('#cricket-variant').selectOption('classic');
await page.locator('#cricket-win-rule').selectOption('points');
await fields().nth(1).fill('Updated');
await chooseStarter.tap();
await starterDialog.waitFor();
assert.equal(await starterDialog.getByRole('button',{name:'PLAYER 2 · Updated',exact:true}).isVisible(),true);
assert.equal(await page.locator('.active-player').count(),0);
assert.equal(await page.evaluate(()=>localStorage.getItem('dartclub')),completedRematch);
assert.equal(await page.evaluate(()=>window.ocheClubBack()),true);
await starterDialog.waitFor({state:'hidden'});
assert.equal(await chooseStarter.evaluate(button=>button===document.activeElement),true);
assert.equal(await fields().nth(1).inputValue(),'Updated');
assert.equal(await page.locator('#cricket-variant').inputValue(),'classic');
await fields().nth(1).fill(specialName);
await shuffleWith(.01);
assert.equal(await shuffleResult.innerText(),'A starts.');
await chooseStarter.tap();
assert.equal(await starterDialog.getByRole('button',{name:'Use shuffle result · PLAYER 1 · A',exact:true}).isVisible(),true);
await starterDialog.getByRole('button',{name:'PLAYER 2 · '+specialName,exact:true}).tap();
assert.deepEqual(await page.locator('.player-name > b').allTextContents(),['A',specialName]);
let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('dartclub')));
assert.equal(saved.game.mode,'cricket');assert.deepEqual(saved.history,[]);assert.equal(saved.game.winner,null);assert.ok(saved.game.players.every(player=>player.score===0));
assert.equal(saved.game.options.cricketVariant,'classic');assert.equal(saved.game.options.cricketWin,'points');
assert.equal(saved.game.active,1);assert.equal(saved.game.starter,1);
assert.deepEqual(saved.matches,JSON.parse(completedRematch).matches);
await page.reload();assert.equal(await page.locator('.active-player .player-name > b').innerText(),specialName);
await finishVisit(page);assert.equal(await page.locator('.active-player .player-name > b').innerText(),'A');
await page.locator('#leave').click();await page.locator('#confirm-accept').click();await assertFresh();

// The End game menu can carry the group into a new mode, with the old game available until it starts.
await freshShanghai();await throwHit(page,1);
const unfinished=await page.evaluate(()=>localStorage.getItem('dartclub'));
await page.locator('#leave').tap();await page.locator('#confirm-alternative').tap();
await starterDialog.waitFor();
assert.equal(await page.locator('dialog[open]').count(),1);
assert.equal(await page.evaluate(()=>localStorage.getItem('dartclub')),unfinished);
await starterDialog.getByRole('button',{name:'PLAYER 2 · B',exact:true}).tap();
assert.equal(await page.locator('#next-starter-name').innerText(),'B starts.');
assert.match(await page.locator('#back-result').innerText(),/Keep playing/);
await page.locator('#back-result').tap();
assert.equal(await page.evaluate(()=>localStorage.getItem('dartclub')),unfinished);
await page.locator('#leave').tap();await page.locator('#confirm-alternative').tap();
await starterDialog.getByRole('button',{name:'PLAYER 2 · B',exact:true}).tap();
await choose('x01');
assert.equal(await page.locator('#chosen-starter-result').innerText(),'B starts.');
await page.getByRole('button',{name:'Start game',exact:true}).tap();
assert.equal(await page.locator('.active-player .player-name b').innerText(),'B');
assert.equal(await starterDialog.count(),0);
const switched=await page.evaluate(()=>JSON.parse(localStorage.getItem('dartclub')));
assert.equal(switched.game.mode,'x01');
assert.deepEqual(switched.matches,JSON.parse(unfinished).matches);
await page.locator('#leave').click();await page.locator('#confirm-accept').click();

// Ending a completed game clears the active roster/result while retaining the archive.
await freshShanghai();await winShanghai();await page.locator('#end-session').click();await assertFresh();await page.reload();await assertFresh();

// A solo roster can continue into a multiplayer mode by adding a named player.
await choose('shanghai');await page.locator('#remove-player').click();await names(['A']);assert.equal(await shuffle.isVisible(),false);await page.locator('.start-button').click();
await winShanghai();await page.locator('#rematch').tap();
assert.equal(await page.locator('.starter-dialog').count(),0);
assert.equal(await page.locator('.active-player .player-name > b').innerText(),'A');
await winShanghai();await page.locator('#another-mode').click();await choose('killer');
assert.deepEqual(await fields().evaluateAll(inputs=>inputs.map(input=>input.value)),['A']);
assert.equal(await chooseStarter.count(),0);
await page.locator('.start-button').click();assert.equal(await page.locator('.active-player').count(),0);assert.match(await page.locator('#form-error').innerText(),/at least two/i);
await page.locator('#add-player').click();assert.equal(await fields().nth(1).inputValue(),'');await fields().nth(1).fill('B');
await shuffleWith(.99);await chooseStarter.tap();
await starterDialog.getByRole('button',{name:'Use shuffle result · PLAYER 2 · B',exact:true}).tap();
assert.deepEqual(await page.locator('.player-name > b').allTextContents(),['A','B']);
assert.equal(await page.locator('.active-player .player-name > b').innerText(),'B');
await page.locator('#leave').click();await page.locator('#confirm-accept').click();

// Rematch retains a non-default X01 start/out rule, resetting score, input and undo.
await choose('x01');await names(['A','B']);await page.locator('#start').selectOption('301');await page.locator('#out').selectOption('straight');await page.locator('.start-button').click();
for(let i=0;i<3;i++)await throwHit(page,20,3);
await finishVisit(page);await page.locator('[data-special=miss]').click();await finishVisit(page);
await throwHit(page,20,3);await throwHit(page,15,3);await throwHit(page,8,2);
await page.locator('#rematch').tap();await starterDialog.getByRole('button',{name:'Use player order'}).tap();
assert.equal(await page.locator('.active-player > strong').innerText(),'301');assert.match(await page.locator('.match-info').innerText(),/any field/);
assert.equal(await page.locator('.active-player .player-name > b').innerText(),'A');
assert.equal(await page.locator('[data-score-digit]').count(),13);await page.locator('#hits-tab').click();
assert.match(await page.locator('#pending-dart').innerText(),/—/);assert.equal(await page.locator('#add-dart').isDisabled(),true);assert.equal(await page.locator('#undo').isDisabled(),true);
saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('dartclub')));assert.equal(saved.game.options.doubleOut,false);assert.equal(saved.game.options.start,301);assert.deepEqual(saved.game.players.map(player=>player.name),['A','B']);
await page.locator('#leave').click();await page.locator('#confirm-accept').click();

// Ending from the next-mode picker also forgets the reused roster.
await freshShanghai();await winShanghai();await chooseAnotherModeInPlayerOrder(page);await page.locator('#end-roster').click();await assertFresh();
assert.deepEqual(errors,[]);
console.log('Session checks passed: required names, shuffled starters, player order after reload, closest-to-Bull selection, rematches, roster reuse and end-session deletion.');
await browser.close();
