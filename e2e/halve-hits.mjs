import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {throwHit,rematchInPlayerOrder} from './controls.mjs';
import {createGame,throwDart,endTurn,cricketTargets} from '../src/engine.js';
import {prepareMatchState} from '../src/match-history.js';
import {LANGUAGES,translate} from '../src/i18n.js';

await mkdir('artifacts',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3000',errors=[];
async function openPage(locale='en-US'){
 const page=await browser.newPage({locale,viewport:{width:390,height:844}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.OcheGameStore={load:()=>sessionStorage.getItem('feature-game'),save:value=>{if(sessionStorage.getItem('fail-save')==='yes')return false;sessionStorage.setItem('feature-game',value);return true;}};});
 await page.goto(base);return page;
}
const page=await openPage(),saved=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('feature-game')));
const fail=value=>page.evaluate(value=>sessionStorage.setItem('fail-save',value?'yes':'no'),value);
const avg=index=>page.locator(`[data-hit-average-player="${index}"]`).innerText();
async function fresh(mode,{players=1,standard=false}={}){
 await page.evaluate(()=>{sessionStorage.removeItem('feature-game');sessionStorage.removeItem('fail-save');});await page.reload();
 await page.locator(`[data-mode="${mode}"]`).click();
 if(players===1)await page.locator('#remove-player').click();
 if(players===3)await page.locator('#add-player').click();
 for(let i=0;i<players;i++)await page.locator('[name=player]').nth(i).fill(['Alex','Bo','Casey'][i]);
 if(mode==='halve')await page.locator('#halve-variant').selectOption(standard?'standard':'house');
 await page.locator('.start-button').click();
}
async function bullVisit(method,n=25,m=2){
 if(method==='calculator'){
  const before=await saved();await page.locator('#calculator').click();
  assert.equal(await page.locator('#calculator-bull').isEnabled(),true);assert.equal(await page.locator('#calculator-bullseye').isEnabled(),true);
  assert.ok(await page.locator('.calculator-bulls').evaluate(el=>el.nextElementSibling.classList.contains('board-container')),'Halve-it Bull choices must be before the board.');
  await page.locator(m===2?'#calculator-bullseye':'#calculator-bull').click();
  await page.locator('#calculator-miss').click();await page.locator('#calculator-miss').click();
  assert.deepEqual(await saved(),before,'Calculator hits must remain a draft until Done.');
  await page.locator('#calculator-done').click();
 }else{
  assert.equal(await page.locator('[data-hit="bullseye"]').isEnabled(),true);
  const field=page.locator(m===2?'[data-hit="bullseye"]':'[data-hit="25"]');
  await field.click();await field.click();await page.locator('#add-dart').click();
  assert.deepEqual((await saved()).game.darts[0],{n,m});
  await throwHit(page,0);await throwHit(page,0);
 }
}

for(const method of ['inline','calculator']){
 await fresh('halve');assert.equal((await saved()).game.options.bullseyeOnTriple,true);
 await page.locator('#next').click();await page.locator('#next').click();assert.equal((await saved()).game.round,3);
 assert.equal((await saved()).game.players[0].score,10);
 await bullVisit(method);assert.match(await page.locator('#turn-guide').innerText(),/add 50 points/);
 const before=await saved();await fail(true);await page.locator('#next').click();assert.deepEqual(await saved(),before);
 await fail(false);await page.locator('#next').click();assert.equal((await saved()).game.players[0].score,60);
 await page.locator('#undo').click();assert.deepEqual(await saved(),before);await page.locator('#next').click();
 await page.locator('#next').click();await page.locator('#next').click();assert.equal((await saved()).game.round,6);
 assert.match(await page.locator('#turn-guide').innerText(),/Triple or Bullseye/);assert.equal((await saved()).game.players[0].score,15);
 await bullVisit(method);assert.match(await page.locator('#turn-guide').innerText(),/add 50 points/);
 await page.locator('#next').click();assert.equal((await saved()).game.players[0].score,65);
 await page.locator('#next').click();await page.locator('#next').click();assert.equal((await saved()).game.round,9);
 await bullVisit(method,25,method==='inline'?1:2);await page.locator('#next').click();await page.locator('.winner').waitFor();
 const completed=await saved();assert.equal(completed.game.players[0].score,method==='inline'?41:66);
 assert.equal(completed.matches[0].options.bullseyeOnTriple,true);
 await page.locator('#match-history').click();assert.match(await page.locator('.history-variant').innerText(),/Bullseye on Triple/);await page.locator('#close-history').click();
 await page.reload();await page.locator('.winner').waitFor();assert.deepEqual((await saved()).matches,completed.matches);
 await rematchInPlayerOrder(page);assert.equal((await saved()).game.options.bullseyeOnTriple,true);
}
await fresh('halve',{standard:true});for(let i=0;i<5;i++)await page.locator('#next').click();
assert.equal((await saved()).game.round,6);assert.equal((await saved()).game.options.bullseyeOnTriple,false);
await bullVisit('inline');assert.match(await page.locator('#turn-guide').innerText(),/halve to 0/);
await page.locator('#next').click();assert.equal((await saved()).game.players[0].score,0);

for(const mode of ['cricket','cutthroat']){
 await fresh(mode,{players:3});assert.equal(await avg(0),'—');
 await throwHit(page,20,3);await throwHit(page,0);await throwHit(page,0);assert.equal(await avg(0),'1.00');assert.equal(await avg(1),'—');await page.locator('#next').click();
 await throwHit(page,15,2);await throwHit(page,16);await throwHit(page,0);assert.equal(await avg(1),'2.00');await page.locator('#next').click();
 await throwHit(page,17);await throwHit(page,18,3);await throwHit(page,25,2);assert.equal(await avg(2),'3.00');await page.locator('#next').click();
 const before=await saved();await fail(true);await throwHit(page,19,3);assert.deepEqual(await saved(),before);assert.equal(await avg(0),'1.00');
 await fail(false);await page.locator('#add-dart').click();await throwHit(page,18,2);await throwHit(page,25);
 assert.equal(await avg(0),'2.00');assert.equal(await avg(1),'2.00');assert.equal(await avg(2),'3.00');
 await page.locator('#undo').click();assert.equal(await avg(0),'1.80');await throwHit(page,25);assert.equal(await avg(0),'2.00');
 const persisted=await saved();await page.reload();assert.deepEqual(await saved(),persisted);assert.equal(await avg(0),'2.00');
 await page.locator('.averages-note summary').click();assert.match(await page.locator('.averages-note').innerText(),/Each dart.*counts once/);
 await page.locator('.match-score-strip').screenshot({path:`artifacts/${mode}-hit-averages.png`});
 for(const width of [320,390,1440]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await page.setViewportSize({width:390,height:844});
}
// Persist the completed Cricket metric, and retain older records without made-up values.
let game={...createGame('cricket',['Alex']),matchId:'hit-history'},matches=[];
const apply=next=>{({game,matches}=prepareMatchState(matches,game,next));};
for(const [n,m,category] of [[15,3],[16,3],[17,3],[18,3],[19,3],[20,3],...[...Array(3)].map(()=>[null,2,'double']),...[...Array(3)].map(()=>[null,3,'triple']),[25,2],[25,1]]){
 if(game.darts.length===3)apply(endTurn(game));apply(throwDart(game,n,m,category));
}
const completed={version:1,game,history:[],matches};
await page.evaluate(value=>sessionStorage.setItem('feature-game',JSON.stringify(value)),completed);await page.reload();await page.locator('.winner').waitFor();
assert.equal(await avg(0),'3.00');await page.locator('#match-history').click();await page.locator('.history-card summary').click();
assert.match(await page.locator('.history-results').innerText(),/Hits \/ turn.*3\.00/s);await page.locator('#close-history').click();
const legacy=structuredClone(completed);for(const player of legacy.game.players)delete player.hitStats;for(const record of legacy.matches)for(const player of record.players)delete player.hitStats;
await page.evaluate(value=>sessionStorage.setItem('feature-game',JSON.stringify(value)),legacy);await page.reload();assert.equal(await avg(0),'—');
await page.locator('#match-history').click();await page.locator('.history-card summary').click();assert.match(await page.locator('.history-results').innerText(),/—/);await page.locator('#close-history').click();
await rematchInPlayerOrder(page);assert.deepEqual((await saved()).game.players[0].hitStats,{hits:0,darts:0});
// An older unfinished Halve-it match adopts the explicitly requested house rule.
const oldHalve={version:1,game:{...createGame('halve',['Alex']),round:6,matchId:'old-halve'},history:[],matches:[]};delete oldHalve.game.options.bullseyeOnTriple;
await page.evaluate(value=>sessionStorage.setItem('feature-game',JSON.stringify(value)),oldHalve);await page.reload();
assert.match(await page.locator('#turn-guide').innerText(),/Triple or Bullseye/);await bullVisit('inline');await page.locator('#next').click();assert.equal((await saved()).game.players[0].score,90);

for(const {code} of LANGUAGES){
 const localized=await openPage(code);
 await localized.evaluate(value=>sessionStorage.setItem('feature-game',JSON.stringify(value)),completed);await localized.reload();
 assert.match(await localized.locator('[data-hit-average-player="0"]').innerText(),/3[.,]00/);
 assert.equal(await localized.locator('.player-average > span').innerText(),translate('Hits / turn',code));
 await localized.locator('#match-history').click();await localized.locator('.history-card summary').click();assert.ok((await localized.locator('.history-results').innerText()).includes(translate('Hits / turn',code)));await localized.locator('#close-history').click();
 await localized.evaluate(value=>sessionStorage.setItem('feature-game',JSON.stringify(value)),{...oldHalve,game:{...oldHalve.game,options:{...oldHalve.game.options,bullseyeOnTriple:true}}});await localized.reload();
 assert.equal(await localized.locator('.guide-target').innerText(),translate('Triple or Bullseye',code));
 await localized.locator('#calculator').click();for(const width of [320,390]){await localized.setViewportSize({width,height:844});assert.ok(await localized.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth));}
 await localized.close();
}
assert.deepEqual(errors,[]);console.log('Halve-it and Cricket hit-average checks passed: Bullseye Double/Triple house/standard, explicit Bull options, correct add/halve previews, retry/Undo/history, 1/2/3 and weighted per-player hit averages, legacy saves and six-language layouts.');
await browser.close();
