import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {throwHit,rematchInPlayerOrder} from './controls.mjs';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({locale:'en-US',viewport:{width:390,height:844}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
await page.addInitScript(()=>{window.OcheGameStore={load:()=>sessionStorage.getItem('native-game'),save:value=>{
 if(sessionStorage.getItem('fail-save')==='yes')return false;
 sessionStorage.setItem('native-game',value);return true;
}};});
const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('native-game')));
const fail=value=>page.evaluate(value=>sessionStorage.setItem('fail-save',value?'yes':'no'),value);
async function hit(n,m,method,extended){
 if(method==='calculator'){
  if(extended)await page.locator('#calculator-credit').selectOption(typeof n==='string'?n:'number');
  await page.locator(typeof n==='string'?'#calculator-ring':n===25?(m===2?'#calculator-bullseye':'#calculator-bull'):`[data-board-n="${n}"][data-board-m="${m}"]`).first().click();
 }else if(typeof n==='string'){
  await page.locator(`[data-hit="${n}"]`).click();await page.locator('#add-dart').click();
 }else await throwHit(page,n,m);
}
await page.goto(process.env.TEST_BASE_URL||'http://127.0.0.1:3000');
for(const cricketVariant of ['classic','extended'])for(const method of ['inline','calculator'])for(const cricketWin of ['close','points'])for(const lead of [false,true]){
 await page.evaluate(()=>{sessionStorage.removeItem('native-game');sessionStorage.removeItem('fail-save');});await page.reload();
 await page.locator('[data-mode=cricket]').click();
 for(const [i,name] of ['Alex','Bo'].entries())await page.locator('[name=player]').nth(i).fill(name);
 assert.equal(await page.locator('#cricket-win-rule').inputValue(),'close');
 await page.locator('#cricket-variant').selectOption(cricketVariant);await page.locator('#cricket-win-rule').selectOption(cricketWin);await page.locator('.start-button').click();
 assert.equal((await saved()).game.options.cricketWin,cricketWin);
 const route=[[15,3],[16,3],[17,3],[18,3],[19,3],[20,3],...(cricketVariant==='extended'?[...Array.from({length:3},()=>['double',2]),...Array.from({length:3},()=>['triple',3])]:[]),[25,2],[25,1]];
 for(let dart=0;dart<route.length;dart+=3){
  assert.equal((await saved()).game.active,0);
  if(lead&&dart===0){await throwHit(page,20,3);await throwHit(page,20);}
  await page.locator('#next').click();
  assert.equal((await saved()).game.active,1);
  const visit=route.slice(dart,dart+3),last=dart+3>=route.length;
  if(method==='calculator')await page.locator('#calculator').click();
  for(let index=0;index<visit.length;index++){
   const [n,m]=visit[index],winning=last&&index===visit.length-1;
   if(winning&&method==='inline')await fail(true);
   await hit(n,m,method,cricketVariant==='extended');
   if(winning&&method==='inline'){
    assert.equal((await saved()).game.winner,null);assert.equal((await saved()).matches.length,0);
    await fail(false);await page.locator('#add-dart').click();
   }
  }
  if(method==='calculator'){
   if(last){await fail(true);await page.locator('#calculator-done').click();assert.equal((await saved()).game.winner,null);assert.equal((await saved()).matches.length,0);await fail(false);}
   await page.locator('#calculator-done').click();
  }
  if(!last)await page.locator('#next').click();
 }
 if(lead&&cricketWin==='points'){
  const closed=await saved();assert.equal(closed.game.winner,null);assert.equal(closed.matches.length,0);
  assert.deepEqual(closed.game.players.map(player=>player.score),[20,0]);
  assert.ok(Object.values(closed.game.players[1].marks).every(value=>value===3));
  assert.match(await page.locator('.cricket-win-rule').innerText(),/highest or tied score/);
  await page.reload();assert.equal((await saved()).game.winner,null);
  // Old unfinished matches keep their existing scored rule after an update.
  await page.evaluate(()=>{const value=JSON.parse(sessionStorage.getItem('native-game'));delete value.game.options.cricketWin;for(const state of value.history)delete state.options.cricketWin;sessionStorage.setItem('native-game',JSON.stringify(value));});
  await page.reload();assert.equal(await page.locator('.winner').count(),0);assert.match(await page.locator('.match-heading').innerText(),/Scored Cricket/);
  await page.locator('#next').click();assert.equal((await saved()).game.options.cricketWin,'points');
  await page.locator('#leave').click();await page.locator('#confirm-accept').click();continue;
 }
 await page.locator('.winner').waitFor();
 const completed=await saved();assert.equal(completed.game.active,1);assert.deepEqual(completed.game.winner,[1]);
 assert.equal(completed.matches.length,1);assert.deepEqual(completed.matches[0].winner,[1]);
 assert.deepEqual(completed.game.players.map(player=>player.score),[lead?20:0,0]);
 assert.equal(completed.matches[0].options.cricketWin,cricketWin);
 assert.match(await page.locator('#winner-title').innerText(),/Bo wins/);
 assert.equal(await page.locator('[data-hit-average-player="1"]').innerText(),'3.00');
 await page.reload();await page.locator('.winner').waitFor();assert.deepEqual((await saved()).matches,completed.matches);
 await page.locator('#match-history').click();await page.locator('.history-card summary').click();
 assert.match(await page.locator('.history-winner').innerText(),/Bo wins/);
 assert.match(await page.locator('.history-player-winner').innerText(),/Bo/);
 assert.match(await page.locator('.history-variant').innerText(),cricketWin==='close'?/First to close/:/Scored Cricket/);await page.locator('#close-history').click();
 await page.locator('#undo').click();assert.equal((await saved()).game.winner,null);assert.equal((await saved()).matches.length,0);
 if(method==='calculator')await page.locator('#calculator').click();
 for(const [n,m] of (method==='calculator'?route.slice(-2):route.slice(-1)))await hit(n,m,method,cricketVariant==='extended');
 if(method==='calculator')await page.locator('#calculator-done').click();
 await page.locator('.winner').waitFor();assert.equal((await saved()).matches[0].id,completed.matches[0].id);
 assert.deepEqual((await saved()).matches[0].winner,[1]);
 await rematchInPlayerOrder(page);assert.equal((await saved()).game.options.cricketWin,cricketWin);
 await page.locator('#leave').click();await page.locator('#confirm-accept').click();
 await page.locator('#match-history').click();assert.match(await page.locator('.history-winner').innerText(),/Bo wins/);await page.locator('#close-history').click();
}
assert.deepEqual(errors,[]);await browser.close();
console.log('Cricket second-player winner checks passed: classic/extended, inline/calculator, first-to-close wins behind on points, explicit scored rules, ties, failed save/retry, correct history winner/variant, reload, Undo/replay, rematch and legacy scored saves.');
