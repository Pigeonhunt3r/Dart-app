import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {throwHit,enterScore,finishVisit,rematchInPlayerOrder,chooseAnotherModeInPlayerOrder} from './controls.mjs';
import {LANGUAGES,translate} from '../src/i18n.js';
import {MAX_MATCHES} from '../src/match-history.js';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3000';
const page=await browser.newPage({locale:'en-US',viewport:{width:390,height:844}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
await page.addInitScript(()=>{window.OcheGameStore={load:()=>sessionStorage.getItem('native-game'),save:value=>{
 if(sessionStorage.getItem('fail-save')==='yes')return false;
 sessionStorage.setItem('native-game',value);return true;
}};});
const saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('native-game')));
const fail=value=>page.evaluate(value=>sessionStorage.setItem('fail-save',value?'yes':'no'),value);
const openHistory=async()=>{await page.locator('#match-history').click();await page.locator('#history-title').waitFor();};
async function winShanghai(){for(const m of [1,2,3])await throwHit(page,1,m);await page.locator('.winner').waitFor();}
async function start(mode,names=['Ana <3> & Bø','Bea']){
 await page.locator(`[data-mode=${mode}]`).click();
 for(let i=0;i<names.length;i++)await page.locator('[name=player]').nth(i).fill(names[i]);
 await page.locator('.start-button').click();
}
await page.goto(base);await openHistory();
assert.equal(await page.locator('.history-card').count(),0);assert.match(await page.locator('.history-empty').innerText(),/Finish a game/);
assert.equal(await page.locator('#clear-history').isDisabled(),true);await page.locator('#close-history').click();
assert.equal(await page.locator('#match-history').evaluate(button=>button===document.activeElement),true);

// A winning score and its result commit together; a rejected save is retryable.
await start('shanghai');await throwHit(page,1);await throwHit(page,1,2);await fail(true);await throwHit(page,1,3);
assert.equal((await saved()).matches.length,0);assert.equal((await saved()).game.winner,null);
assert.match(await page.locator('.storage-warning').innerText(),/could not be saved/);
await fail(false);await page.locator('#add-dart').click();await page.locator('.winner').waitFor();
let archive=(await saved()).matches;assert.equal(archive.length,1);const firstId=archive[0].id;
await openHistory();await page.locator('.history-card summary').click();
assert.match(await page.locator('.history-results').innerText(),/Ana <3> & Bø/);assert.equal(await page.locator('.history-results tbody tr').count(),2);
assert.match(await page.locator('.history-finish').innerText(),/Ana <3> & Bø threw 1 → D1 → T1/);
assert.equal(await page.locator('.history-player-winner').count(),1);assert.equal(await page.locator('.history-card img').count(),0);
await page.locator('#history-search').fill('BØ');assert.equal(await page.locator('.history-card').count(),1);
await page.locator('#history-search').fill('no such player');assert.match(await page.locator('.history-empty').innerText(),/No matches found/);
await page.locator('#close-history').click();await page.reload();await page.locator('.winner').waitFor();
assert.equal((await saved()).matches.length,1);
await page.locator('#undo').click();assert.equal((await saved()).matches.length,0);
await throwHit(page,1,3);assert.equal((await saved()).matches.length,1);assert.equal((await saved()).matches[0].id,firstId);
const completedShanghai=await saved();
await page.locator('#rematch').click();await fail(true);
const playerTwo=page.locator('[data-starter-index="1"]');
await playerTwo.click();
assert.match(await page.locator('#starter-error').innerText(),/could not be saved/);
assert.equal(await playerTwo.isVisible(),true);
assert.deepEqual(await saved(),completedShanghai);
await fail(false);await playerTwo.click();await winShanghai();
archive=(await saved()).matches;assert.equal(archive.length,2);assert.notEqual(archive[1].id,firstId);
assert.deepEqual(archive[1].winner,[1]);

// A calculator checkout in another mode retains the earlier matches and exact average.
await chooseAnotherModeInPlayerOrder(page);await page.locator('[data-mode=x01]').click();await page.locator('#start').selectOption('301');
const completedBeforeSwitch=await saved();
await fail(true);await page.locator('.start-button').click();
assert.match(await page.locator('#form-error').innerText(),/could not be saved/);
assert.deepEqual(await saved(),completedBeforeSwitch);
await fail(false);await page.locator('.start-button').click();
await enterScore(page,180);await enterScore(page,0);
await page.locator('#calculator').click();await page.locator('#total-tab').click();
for(const digit of ['1','2','1'])await page.locator(`[data-digit="${digit}"]`).click();
await page.locator('#finish-choice').selectOption('double');await page.locator('#finish-darts').selectOption('3');await page.locator('#calculator-done').click();
await page.locator('.winner').waitFor();archive=(await saved()).matches;assert.equal(archive.length,3);
assert.deepEqual(archive[2].players[0].scoringStats,{points:301,darts:6});
assert.deepEqual(archive[2].winningFinish,{kind:'total',player:0,total:121,dartsUsed:3,finalHit:'double'});
await openHistory();await page.locator('.history-card summary').first().click();
assert.match(await page.locator('.history-variant').first().innerText(),/301.*Double out/);
assert.match(await page.locator('.history-results').first().innerText(),/150\.50/);
assert.match(await page.locator('.history-finish').first().innerText(),/scored 121 in 3 darts · Final dart: Double/);
const fixture=await saved();
await mkdir('artifacts',{recursive:true});await page.screenshot({path:'artifacts/match-history-mobile.png'});

// Clearing completed results is durable even while their live result remains open.
await page.locator('#clear-history').click();await page.locator('#confirm-cancel').click();assert.equal((await saved()).matches.length,3);
await fail(true);await page.locator('#clear-history').click();await page.locator('#confirm-accept').click();
assert.match(await page.locator('.confirmation-error').innerText(),/could not be saved/);assert.equal((await saved()).matches.length,3);
await fail(false);await page.locator('#confirm-accept').click();assert.equal(await page.locator('.history-card').count(),0);
assert.deepEqual((await saved()).game,fixture.game);
await page.reload();await page.locator('.winner').waitFor();assert.equal((await saved()).matches.length,0);
await rematchInPlayerOrder(page);await enterScore(page,180);await enterScore(page,0);
for(const digit of ['1','2','1'])await page.locator(`[data-score-digit="${digit}"]`).click();
await page.locator('#score-finish').selectOption('double');await page.locator('#score-done').click();await page.locator('.winner').waitFor();
assert.equal((await saved()).matches.length,1);
await page.locator('#end-session').click();assert.equal((await saved()).game,null);assert.equal((await saved()).matches.length,1);
await page.reload();await page.locator('.game-card').first().waitFor();await openHistory();assert.equal(await page.locator('.history-card').count(),1);await page.locator('#close-history').click();

// History deletion keeps an ongoing match AND its unsubmitted keypad input.
await start('x01',['Alex','Bo']);for(const digit of ['6','0','+','4','0'])await page.locator(`[data-score-digit="${digit}"]`).click();
const ongoing=(await saved()).game;await openHistory();await page.locator('#clear-history').click();await page.locator('#confirm-accept').click();
assert.deepEqual((await saved()).game,ongoing);await page.locator('#close-history').click();assert.equal(await page.locator('#score-display').innerText(),'100');
await page.locator('#score-done').click();assert.equal((await saved()).game.players[0].score,401);
await page.locator('#leave').click();await page.locator('#confirm-accept').click();

// Round-based shared wins preserve both winners and a zero-point average.
await start('countup',['Alex','Bo']);
for(let visit=0;visit<16;visit++){await enterScore(page,0);await finishVisit(page);}
await page.locator('.winner').waitFor();assert.deepEqual((await saved()).matches[0].winner,[0,1]);
await openHistory();await page.locator('.history-card summary').click();assert.equal(await page.locator('.history-player-winner').count(),2);
assert.match(await page.locator('.history-finish').innerText(),/end of the final round/);
assert.equal(await page.locator('.history-results tbody td').filter({hasText:'0.00'}).count(),2);
await page.locator('#close-history').click();
await page.locator('#about').click();await page.locator('#clear-data').click();await page.locator('#confirm-accept').click();
assert.equal(await page.evaluate(()=>window.OcheGameStore.load()),'');await page.reload();await openHistory();assert.equal(await page.locator('.history-card').count(),0);

// Browsers and the offline PWA render saved results in every supported language.
for(const {code} of LANGUAGES){
 const localized=await browser.newPage({locale:code,viewport:{width:390,height:844}});
 localized.on('pageerror',error=>errors.push(`${code}: ${error.message}`));
 await localized.addInitScript(({fixture,code})=>{if(!localStorage.getItem('history-fixture')){localStorage.setItem('dartclub',JSON.stringify({...fixture,game:null,history:[]}));localStorage.setItem('oche-language',code);localStorage.setItem('history-fixture','yes');}},{fixture,code});
 await localized.goto(base);await localized.locator('#match-history').click();
 assert.equal(await localized.locator('#history-title').innerText(),translate('Match history',code));
 await localized.locator('.history-card summary').first().click();
 assert.ok((await localized.locator('.history-winner').first().innerText()).includes('Ana <3> & Bø'));
 assert.ok((await localized.locator('.history-finish').first().innerText()).startsWith(translate('Winning finish',code)));
 assert.match(await localized.locator('.history-results').first().innerText(),/150[.,]50/);
 for(const width of [320,390,1440]){
  await localized.setViewportSize({width,height:844});
  assert.ok(await localized.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${code}: header fits ${width}px`);
  assert.ok(await localized.locator('dialog').evaluate(element=>element.scrollWidth<=element.clientWidth),`${code}: history fits ${width}px`);
 }
 await localized.evaluate(()=>navigator.serviceWorker.ready);await localized.reload();await localized.context().setOffline(true);await localized.reload();
 await localized.locator('#match-history').click();assert.equal(await localized.locator('.history-card').count(),3);
 assert.equal(await localized.locator('#history-title').innerText(),translate('Match history',code));
 await localized.context().close();
}
// Upgrade the one completed result that older versions still have saved. Its
// original finish date was never tracked, so the UI must not invent one.
const legacy=structuredClone(fixture);delete legacy.matches;delete legacy.game.matchId;delete legacy.game.historyRecorded;
for(const state of legacy.history){delete state.matchId;delete state.historyRecorded;}
legacy.history.push({damaged:true});
const oldPage=await browser.newPage({locale:'en-US'});
oldPage.on('pageerror',error=>errors.push(error.message));
await oldPage.addInitScript(legacy=>{if(!localStorage.getItem('legacy-imported')){localStorage.setItem('dartclub',JSON.stringify(legacy));localStorage.setItem('legacy-imported','yes');}},legacy);
await oldPage.goto(base);await oldPage.locator('.winner').waitFor();
assert.match(await oldPage.locator('.storage-warning').innerText(),/Some saved game data could not be recovered/);
assert.equal(await oldPage.evaluate(()=>JSON.parse(localStorage.getItem('dartclub')).matches.length),1);
await oldPage.locator('#match-history').click();assert.equal(await oldPage.locator('.history-date-unknown').innerText(),'Date unavailable');
const imported=await oldPage.evaluate(()=>localStorage.getItem('dartclub'));await oldPage.reload();await oldPage.locator('.winner').waitFor();
assert.equal(await oldPage.evaluate(()=>localStorage.getItem('dartclub')),imported);
await oldPage.locator('#end-session').click();await oldPage.reload();await oldPage.locator('#match-history').click();
assert.equal(await oldPage.locator('.history-card').count(),1);
await oldPage.context().close();

// After a rejected import write, retry when leaving the result or discard it when clearing history.
const olderMatches=fixture.matches.slice(0,-1);
for(const action of ['end','switch','clear']){
 const pending={...legacy,matches:olderMatches};
 await page.evaluate(pending=>sessionStorage.setItem('native-game',JSON.stringify(pending)),pending);
 await fail(true);await page.reload();await page.locator('.winner').waitFor();
 assert.match(await page.locator('.storage-warning').innerText(),/could not be saved/);
 assert.deepEqual(await saved(),pending);
 await fail(false);
 if(action==='clear'){
  await openHistory();await page.locator('#clear-history').click();await page.locator('#confirm-accept').click();
  assert.deepEqual((await saved()).matches,[]);
  assert.deepEqual((await saved()).game.winner,legacy.game.winner);
  await page.reload();await page.locator('.winner').waitFor();
  assert.deepEqual((await saved()).matches,[]);
 }else{
  if(action==='end')await page.locator('#end-session').click();
  else{
   await chooseAnotherModeInPlayerOrder(page);await page.locator('[data-mode=golf]').click();await page.locator('.start-button').click();
  }
  const recovered=await saved();
  assert.equal(recovered.game?.mode,action==='end'?undefined:'golf');
  assert.deepEqual(recovered.matches.slice(0,-1),olderMatches);
  assert.equal(recovered.matches.length,olderMatches.length+1);
  assert.equal(recovered.matches.at(-1).imported,true);
  assert.deepEqual(recovered.matches.at(-1).winningFinish,legacy.game.winningFinish);
 }
}

// Undo at the archive cap restores the displaced record after a reload and failed save.
const capped=Array.from({length:MAX_MATCHES},(_,index)=>({...fixture.matches[0],id:`capped-${index}`}));
await page.evaluate(matches=>sessionStorage.setItem('native-game',JSON.stringify({version:1,game:null,history:[],matches})),capped);
await page.reload();await start('shanghai');await winShanghai();
const winAtCap=await saved();
assert.equal(winAtCap.matches.length,MAX_MATCHES);
assert.equal(winAtCap.matches[0].id,capped[1].id);
await page.reload();await page.locator('.winner').waitFor();
await fail(true);await page.locator('#undo').click();
assert.deepEqual(await saved(),winAtCap);
await fail(false);await page.locator('#undo').click();
assert.deepEqual((await saved()).matches,capped);
assert.equal((await saved()).game.winner,null);

// Cricket results, including zero-point wins, survive reload and session ending.
for(const cricketVariant of ['classic','extended'])for(const method of ['inline','calculator']){
 await page.evaluate(()=>{sessionStorage.removeItem('native-game');sessionStorage.removeItem('fail-save');});await page.reload();
 await page.locator('[data-mode=cricket]').click();await page.locator('#remove-player').click();
 await page.locator('[name=player]').fill('Alex');await page.locator('#cricket-variant').selectOption(cricketVariant);await page.locator('.start-button').click();
 const route=[[15,3],[16,3],[17,3],[18,3],[19,3],[20,3],...(cricketVariant==='extended'?[...Array.from({length:3},()=>['double',2]),...Array.from({length:3},()=>['triple',3])]:[]),[25,2],[25,1]];
 for(let i=0;i<route.length;i++){
  const [n,m]=route[i];
  if(method==='calculator'){
   if(i%3===0)await page.locator('#calculator').click();
   if(typeof n==='string'){await page.locator('#calculator-credit').selectOption(n);await page.locator('#calculator-ring').click();}
   else{if(cricketVariant==='extended')await page.locator('#calculator-credit').selectOption('number');await page.locator(n===25?(m===2?'#calculator-bullseye':'#calculator-bull'):`[data-board-n="${n}"][data-board-m="${m}"]`).first().click();}
   if(i%3===2||i===route.length-1)await page.locator('#calculator-done').click();
  }else{
   for(let tap=0;tap<(typeof n==='string'?1:m);tap++)await page.locator(`[data-hit="${n}"]`).click();await page.locator('#add-dart').click();
  }
  if(i%3===2&&i<route.length-1)await page.locator('#next').click();
 }
 await page.locator('.winner').waitFor();const completed=await saved();assert.equal(completed.matches.length,1);
 assert.equal(completed.matches[0].mode,'cricket');assert.deepEqual(completed.matches[0].winner,[0]);
 assert.equal(completed.matches[0].players[0].score,0);assert.equal(completed.matches[0].players[0].marks[25],3);
 await openHistory();assert.equal(await page.locator('.history-card').count(),1);assert.match(await page.locator('.history-winner').innerText(),/Alex wins/);await page.locator('#close-history').click();
 await page.reload();await page.locator('.winner').waitFor();assert.deepEqual((await saved()).matches,completed.matches);
 if(method==='inline'){
  await rematchInPlayerOrder(page);assert.notEqual((await saved()).game.matchId,completed.game.matchId);
  await page.locator('#leave').click();assert.match(await page.locator('#confirm-description').innerText(),/no winner yet/);await page.locator('#confirm-accept').click();
 }else if(cricketVariant==='classic'){
  await page.locator('#leave').click();assert.match(await page.locator('#confirm-description').innerText(),/Completed matches stay/);await page.locator('#confirm-accept').click();
 }else await page.locator('#end-session').click();
 await openHistory();assert.equal(await page.locator('.history-card').count(),1);await page.locator('#close-history').click();
}

// Play a legal Cut-throat game in which Casey's penalty makes Alex the winner.
for(const cricketVariant of ['classic','extended'])for(const method of ['inline','calculator']){
 await page.evaluate(()=>{sessionStorage.removeItem('native-game');sessionStorage.removeItem('fail-save');});await page.reload();
 await page.locator('[data-mode=cutthroat]').click();await page.locator('#add-player').click();
 for(const [i,name] of ['Alex','Bo','Casey'].entries())await page.locator('[name=player]').nth(i).fill(name);
 await page.locator('#cricket-variant').selectOption(cricketVariant);await page.locator('.start-button').click();
 const turns=[[[15,3],[16,3],[17,3]],[[20,3],[20,1]],[[15,3]],[[18,3],[19,3],[20,3]],[],[],...(cricketVariant==='extended'?[[['double',2],['double',2],['double',2]],[],[],[['triple',3],['triple',3],['triple',3]],[],[]]:[]),[[25,2],[25,1]],[],[[15,3]]];
 for(let turn=0;turn<turns.length;turn++){
  const last=turn===turns.length-1;
  if(last){const before=await saved();assert.equal(before.game.active,2);assert.equal(before.game.winner,null);assert.deepEqual(before.game.players.map(player=>player.score),[20,0,20]);assert.equal(before.matches.length,0);}
  if(method==='calculator'&&turns[turn].length)await page.locator('#calculator').click();
  for(const [n,m] of turns[turn]){
   if(method==='calculator'){
    if(cricketVariant==='extended')await page.locator('#calculator-credit').selectOption(typeof n==='string'?n:'number');
    await page.locator(typeof n==='string'?'#calculator-ring':n===25?(m===2?'#calculator-bullseye':'#calculator-bull'):`[data-board-n="${n}"][data-board-m="${m}"]`).first().click();
   }else if(typeof n==='string'){await page.locator(`[data-hit="${n}"]`).click();await page.locator('#add-dart').click();}
   else await throwHit(page,n,m);
  }
  if(method==='calculator'&&turns[turn].length){
   if(last){await fail(true);await page.locator('#calculator-done').click();assert.equal((await saved()).matches.length,0);assert.equal((await saved()).game.winner,null);await fail(false);}
   await page.locator('#calculator-done').click();
  }
  if(!last)await page.locator('#next').click();
 }
 await page.locator('.winner').waitFor();const completed=await saved();
 assert.equal(completed.game.active,2);assert.deepEqual(completed.game.winner,[0]);assert.equal(completed.matches.length,1);
 assert.deepEqual(completed.matches[0].players.map(player=>player.score),[20,45,20]);assert.deepEqual(completed.matches[0].winner,[0]);
 await openHistory();assert.match(await page.locator('.history-winner').innerText(),/Alex wins/);await page.locator('.history-card summary').click();assert.equal(await page.locator('.history-results tbody tr').count(),3);await page.locator('#close-history').click();
 await page.locator('#undo').click();assert.equal((await saved()).matches.length,0);assert.equal((await saved()).game.winner,null);
 await throwHit(page,15,3);const replayed=await saved();assert.equal(replayed.matches[0].id,completed.matches[0].id);
 assert.deepEqual(replayed.matches[0].players,completed.matches[0].players);assert.deepEqual(replayed.matches[0].winner,completed.matches[0].winner);
 assert.ok(Date.parse(replayed.matches[0].completedAt)>=Date.parse(completed.matches[0].completedAt));
 await page.reload();await page.locator('.winner').waitFor();assert.deepEqual((await saved()).matches,replayed.matches);
 await page.locator('#end-session').click();await openHistory();assert.equal(await page.locator('.history-card').count(),1);await page.locator('#close-history').click();
}
assert.deepEqual(errors,[]);
console.log('Match history checks passed: atomic completion/retry, dates, escaped names, search, Undo at the 200-match limit, legacy result recovery, rematch, cross-mode/calculator results, exact averages, ties, reload, privacy deletion, durable history-only deletion, retained draft input and six-language offline/mobile layouts.');
await browser.close();
