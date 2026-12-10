import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {enterScore,throwHit} from './controls.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({locale:'en-US',viewport:{width:412,height:915}});
await page.addInitScript(()=>{window.OcheGameStore={load:()=>sessionStorage.getItem('game'),save:value=>{if(sessionStorage.getItem('fail')==='yes')return false;sessionStorage.setItem('game',value);return true;}};});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto(process.env.TEST_BASE_URL||'http://127.0.0.1:3000');
const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('game')));
const fail=value=>page.evaluate(value=>sessionStorage.setItem('fail',value?'yes':'no'),value);
await page.locator('[data-mode=x01]').click();
await page.locator('[name=player]').nth(0).fill('Alex');await page.locator('[name=player]').nth(1).fill('Bo');
await page.locator('.start-button').click();
// Blank Done confirms a zero-point visit rather than requiring a typed zero.
async function zeroVisit(act){
 const before=await saved();await act();const after=await saved();
 assert.equal(after.game.active,1);assert.equal(after.game.players[0].score,501);
 assert.deepEqual(after.game.players[0].scoringStats,{points:0,darts:3});
 assert.equal(after.game.darts.length,0);assert.equal(after.game.lastVisit.total,0);
 assert.equal(after.game.lastVisit.bust,false);assert.equal(after.history.length,before.history.length+1);
 assert.match(await page.locator('#visit-feedback').innerText(),/Alex scored 0/);
 await page.reload();assert.deepEqual(await saved(),after);
 await page.locator('#undo').click();assert.deepEqual(await saved(),before);
}
assert.equal(await page.locator('#score-done').isEnabled(),true);
assert.match(await page.locator('#score-done').innerText(),/0 points/);
await zeroVisit(()=>page.locator('#score-done').click());
await zeroVisit(async()=>{
 for(const digit of ['1','2','C'])await page.locator(`[data-score-digit="${digit}"]`).click();
 await page.locator('#score-done').click();
});
await zeroVisit(async()=>{
 await page.locator('[data-score-digit="5"]').click();await page.locator('[data-score-digit="⌫"]').click();
 await page.locator('#score-done').click();
});
await zeroVisit(async()=>{await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('Enter');});
await zeroVisit(async()=>{await page.locator('#hits-tab').click();await page.locator('#finish-turn').click();});
await zeroVisit(async()=>{
 await page.locator('#hits-tab').click();await page.locator('[data-hit="20"]').click();
 await page.locator('#finish-turn').click(); // An unconfirmed selection is not a recorded hit.
});
for(const method of ['board','total']){
 await zeroVisit(async()=>{
  await page.locator('#calculator').click();if(method==='total')await page.locator('#total-tab').click();
  assert.equal(await page.locator('#calculator-done').isEnabled(),true);
  await page.locator('#calculator-done').click();
 });
}
await zeroVisit(async()=>{
 await page.locator('#calculator').click();await page.locator('[data-board-n="20"][data-board-m="3"]').click();
 await page.locator('#calculator-undo').click();await page.locator('#calculator-done').click();
});
// A failed zero-point save stays available for a single successful retry.
for(const modal of [false,true]){
 const before=await saved();if(modal)await page.locator('#calculator').click();
 await fail(true);await page.locator(modal?'#calculator-done':'#score-done').click();
 assert.deepEqual(await saved(),before);
 assert.match(await page.locator(modal?'.calculator-error':'.storage-warning').innerText(),/could not be saved/);
 await fail(false);await page.locator(modal?'#calculator-done':'#score-done').click();
 assert.equal((await saved()).game.active,1);assert.equal((await saved()).history.length,1);
 assert.deepEqual((await saved()).game.players[0].scoringStats,{points:0,darts:3});
 await page.locator('#undo').click();assert.deepEqual(await saved(),before);
}
// The main 501 pad uses the same addition controls as the photo's pop-up pad.
{
 const before=await saved();await page.locator('#score-tab').click();
 for(const value of [2,0,'+',1,9,'+',5])await page.locator(`[data-score-digit="${value}"]`).click();
 assert.equal(await page.locator('#score-display').innerText(),'44');
 assert.equal(await page.locator('.score-equation').innerText(),'20 + 19 + 5 =');
 await page.locator('[data-score-digit="⌫"]').click();
 await page.locator('[data-score-digit="⌫"]').click();
 await page.locator('[data-score-digit="⌫"]').click();
 assert.equal(await page.locator('#score-display').innerText(),'21');
 await page.locator('[data-score-digit="C"]').click();assert.equal(await page.locator('#score-display').innerText(),'0');
 await page.keyboard.type('20+19');assert.equal(await page.locator('#score-display').innerText(),'39');
 await page.locator('#match-rules').click();await page.locator('#close-rules').click();
 assert.equal(await page.locator('#score-display').innerText(),'39');
 const keypadStyle=selector=>page.locator(selector).evaluateAll(buttons=>buttons.map(button=>{const s=getComputedStyle(button);return {key:button.dataset.calcKey,font:s.fontSize,height:s.minHeight,radius:s.borderRadius,column:s.gridColumn,row:s.gridRow,padding:s.padding,color:s.color,background:s.backgroundColor};}));
 const mainStyle=await keypadStyle('.score-entry [data-calc-key]');
 await page.locator('#calculator').click();await page.locator('#total-tab').click();
 const keys=await page.locator('dialog [data-calc-key]').evaluateAll(buttons=>buttons.map(button=>button.dataset.calcKey));
 assert.deepEqual(await page.locator('.score-entry [data-calc-key]').evaluateAll(buttons=>buttons.map(button=>button.dataset.calcKey)),keys);
 assert.deepEqual(await keypadStyle('dialog [data-calc-key]'),mainStyle,'The main pad must match the photographed calculator layout and styling.');
 await page.locator('#close-calculator').click();assert.equal(await page.locator('#score-display').innerText(),'39');
 assert.deepEqual(await saved(),before);
 await fail(true);await page.locator('#score-done').click();
 assert.deepEqual(await saved(),before);assert.equal(await page.locator('#score-display').innerText(),'39');
 await fail(false);await page.locator('#score-done').click();
 const after=await saved();assert.equal(after.game.players[0].score,462);assert.equal(after.game.active,1);
 assert.equal(after.history.length,before.history.length+1);assert.deepEqual(after.game.players[0].scoringStats,{points:39,darts:3});
 assert.equal(await page.locator('#score-display').innerText(),'0');
 await page.locator('#undo').click();assert.deepEqual(await saved(),before);
}
// Numeric addition stays a draft across a failed save; retry records the sum once.
{
 const before=await saved();
 await page.locator('#calculator').click();await page.locator('#total-tab').click();
 for(const value of [2,0,'+',1,9,'+'])await page.locator(`[data-digit="${value}"]`).click();
 assert.equal(await page.locator('#total-display').innerText(),'39');
 await fail(true);await page.locator('#calculator-done').click();
 assert.deepEqual(await saved(),before);assert.equal(await page.locator('#total-display').innerText(),'39');
 assert.match(await page.locator('.calculator-error').innerText(),/could not be saved/);
 await fail(false);await page.locator('#calculator-done').click();
 const after=await saved();assert.equal(after.game.players[0].score,462);assert.equal(after.game.active,1);
 assert.equal(after.history.length,before.history.length+1);assert.deepEqual(after.game.players[0].scoringStats,{points:39,darts:3});
 await page.locator('#undo').click();assert.deepEqual(await saved(),before);
}
// A partial dartboard visit is one atomic action including the player handoff.
await page.locator('#calculator').click();await page.locator('[data-board-n="20"][data-board-m="3"]').click();
await fail(true);await page.locator('#calculator-done').click();
assert.equal(await page.locator('dialog[open]').count(),1);assert.match(await page.locator('.calculator-error').innerText(),/could not be saved/);
assert.equal((await saved()).game.active,0);assert.equal((await saved()).game.players[0].score,501);
assert.match(await page.locator('.board-preview').innerText(),/T20/);
await fail(false);await page.locator('#calculator-done').click();
let data=await saved();assert.equal(data.game.active,1);assert.equal(data.game.players[0].score,441);assert.equal(data.game.darts.length,0);assert.equal(data.history.length,1);
assert.equal(await page.locator('#next').count(),0);assert.match(await page.locator('#visit-feedback').innerText(),/Alex scored 60. 441 remaining/);
await page.reload();data=await saved();assert.equal(data.game.active,1);assert.match(await page.locator('.active-player').innerText(),/Bo/);
await page.locator('#undo').click();data=await saved();assert.equal(data.game.active,0);assert.equal(data.game.players[0].score,501);assert.equal(data.history.length,0);
// Inline Done and calculator Bust use the same single-save handoff.
await enterScore(page,100);data=await saved();assert.equal(data.game.active,1);assert.equal(data.game.players[0].score,401);assert.equal(data.history.length,1);
await page.locator('#calculator').click();await page.locator('[data-board-n="20"][data-board-m="3"]').click();await page.locator('#calculator-bust').click();
data=await saved();assert.equal(data.game.active,0);assert.equal(data.game.players[1].score,501);assert.equal(data.game.round,2);assert.match(await page.locator('#visit-feedback').innerText(),/Bo: Bust/);
await page.locator('#undo').click();assert.equal((await saved()).game.active,1);
await page.locator('#undo').click();assert.equal((await saved()).game.active,0);assert.equal((await saved()).game.players[0].score,501);
// A visible Done ends exact-hit input too, including if the user switches tabs.
await throwHit(page,20,3);await page.locator('#score-tab').click();assert.match(await page.locator('.input-hint').first().innerText(),/Press Done/);
assert.equal(await page.locator('#score-done').isEnabled(),true);await page.locator('#score-done').click();assert.equal((await saved()).game.active,1);assert.equal((await saved()).game.players[0].score,441);
assert.equal(await page.locator('#next').count(),0);
// Reaching 141 naturally gives three legal choices, and winning Done keeps the winner.
await page.locator('#undo').click();await page.locator('#undo').click();
for(const total of [180,180]){await enterScore(page,total);await throwHit(page,0);await page.locator('#finish-turn').click();}
assert.equal((await saved()).game.players[0].score,141);assert.equal(await page.locator('.checkout-option').count(),3);
await page.locator('#score-tab').click();
for(const digit of [6,0,'+',5,7,'+',2,4])await page.locator(`[data-score-digit="${digit}"]`).click();
assert.equal(await page.locator('#score-display').innerText(),'141');
await page.locator('#score-finish').selectOption('double');await page.locator('#score-done').click();
await page.locator('.winner').waitFor();assert.deepEqual((await saved()).game.winner,[0]);
await page.locator('#undo').click();assert.equal((await saved()).game.players[0].score,141);
await page.locator('#calculator').click();await page.locator('#total-tab').click();
for(const digit of [6,0,'+',5,7,'+',2,4])await page.locator(`[data-digit="${digit}"]`).click();
assert.equal(await page.locator('#total-display').innerText(),'141');
await page.locator('#finish-choice').selectOption('double');await page.locator('#calculator-done').click();
await page.locator('.winner').waitFor();assert.deepEqual((await saved()).game.winner,[0]);
await page.locator('#undo').click();assert.equal((await saved()).game.players[0].score,141);
await page.locator('#calculator').click();
for(const[n,m]of [[20,3],[19,3],[12,2]])await page.locator(`[data-board-n="${n}"][data-board-m="${m}"]`).click();
await page.locator('#calculator-done').click();await page.locator('.winner').waitFor();
data=await saved();assert.deepEqual(data.game.winner,[0]);assert.equal(data.game.active,0);assert.equal(data.game.players[0].score,0);
await page.locator('#undo').click();
for(let dart=0;dart<3;dart++)await throwHit(page,20,3);
assert.equal((await saved()).game.players[0].score,141,'The third-dart bust cancels the first two hits.');
assert.equal(await page.locator('#hit-total').innerText(),'0');
assert.match(await page.locator('.turn-message').innerText(),/Bust/);
await page.reload();await page.locator('#hits-tab').click();assert.equal(await page.locator('#hit-total').innerText(),'0');
// All modes can finish an untouched turn; missed-turn rules still apply.
for(const mode of ['x01','cricket','cutthroat','around','clock','shanghai','halve','countup','baseball','killer','elimination','golf']){
 await page.evaluate(()=>sessionStorage.removeItem('game'));await page.reload();
 await page.locator(`[data-mode="${mode}"]`).click();
 await page.locator('[name=player]').nth(0).fill('Alex');await page.locator('[name=player]').nth(1).fill('Bo');
 await page.locator('.start-button').click();const before=await saved();
 if(mode==='baseball'){
  await throwHit(page,1,3);const recorded=await saved();
  await page.locator('#calculator').click();await page.locator('[data-board-n="1"][data-board-m="2"]').click();
  await page.locator('#calculator-undo').click();await page.locator('#calculator-done').click();
  assert.deepEqual(await saved(),recorded,'Undoing all draft hits must not add another saved action.');
  await page.locator('#undo').click();assert.deepEqual(await saved(),before);
 }
 await page.locator('#calculator').click();await page.locator('#calculator-done').click();
 assert.equal((await saved()).game.active,mode==='x01'?1:0);
 assert.equal((await saved()).history.length,1);
 assert.equal((await saved()).game.players[0].score,before.game.players[0].score);
 assert.deepEqual((await saved()).game.players[0].marks,before.game.players[0].marks);
 if(mode!=='x01'){
  const recorded=await saved();
  await page.locator('#calculator').click();await page.locator('#calculator-done').click();
  assert.deepEqual(await saved(),recorded,'Confirming a visit already recorded must not consume Undo.');
 }
 await page.locator('#undo').click();assert.deepEqual(await saved(),before);
 if(mode==='countup'){
  await throwHit(page,20,3);await page.locator('#score-tab').click();
  assert.equal(await page.locator('#score-done').isEnabled(),true);await page.locator('#score-done').click();
  assert.equal((await saved()).game.active,1);assert.equal((await saved()).game.players[0].score,60);
  assert.deepEqual((await saved()).game.players[0].scoringStats,{points:60,darts:3});
  await page.locator('#undo').click();await page.locator('#undo').click();assert.deepEqual(await saved(),before);
 }
 const done=page.locator(mode==='x01'||mode==='countup'?'#score-done':'#next');
 assert.equal(await done.isEnabled(),true);await done.click();
 if(mode==='countup'){
  assert.deepEqual((await saved()).game.players[0].scoringStats,{points:0,darts:3});
  assert.equal(await page.locator('#score-done').isEnabled(),true);await page.locator('#score-done').click();
 }
 const after=await saved();assert.equal(after.game.active,1);assert.equal(after.game.darts.length,0);
 assert.equal(after.game.players[0].score,mode==='x01'?501:mode==='halve'?20:mode==='golf'?5:0);
 if(mode!=='countup'){await page.locator('#undo').click();assert.deepEqual(await saved(),before);}
}
assert.deepEqual(errors,[]);
console.log('Visit checks passed: empty/cleared/keyboard/exact/calculator Done, zero-point averages, all-mode missed turns, zero-save retry, one-save Done handoff, partial board entries, failed-save draft/retry, reload, score/player undo, Bust, exact-hit Done, three checkout options and winning result.');
await browser.close();
