import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {throwHit,finishVisit} from './controls.mjs';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({locale:'en-US',viewport:{width:390,height:844},hasTouch:true});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto(process.env.TEST_BASE_URL||'http://127.0.0.1:3000');
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dartclub')));
const state=async()=>(await saved()).game;
async function solo(mode,variant='extended'){
 await page.locator(`[data-mode=${mode}]`).click();
 if(['around','cricket'].includes(mode))await page.locator(`#${mode}-variant`).selectOption(variant);
 await page.locator('#remove-player').click();await page.locator('[name=player]').fill('A');await page.locator('.start-button').click();
}
async function visit(n,m=1){await throwHit(page,n,m);if((await state()).winner===null)await finishVisit(page);}
async function categoryVisit(category){
 await page.locator(`[data-hit=${category}]`).click();await page.locator('#add-dart').click();
 if((await state()).winner===null)await finishVisit(page);
}
async function leave(){await page.locator('#leave').click();await page.locator('#confirm-accept').click();await page.locator('.game-card').first().waitFor();}
async function announcedWinner(){
 await page.locator('.winner').waitFor();
 assert.ok(await page.locator('.winner').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&document.activeElement===e;}),'The named winner and result actions must be in view and focused, not above the scrolled page.');
 assert.match(await page.locator('#winner-title').innerText(),/A wins/);
}

// Extended Around starts with multiplier-based jumps; unconfirmed taps remain drafts.
await solo('around');assert.equal((await state()).options.aroundVariant,'extended');
assert.equal(await page.locator('.match-score-strip .player-row').count(),1);
for(let i=0;i<3;i++)await page.locator('[data-hit="1"]').click();
assert.equal((await state()).players[0].progress,1);await page.locator('#add-dart').click();
assert.equal((await state()).players[0].progress,4);assert.match(await page.locator('#turn-guide .guide-target').innerText(),/\b4\b/);
await page.locator('#undo').click();assert.equal((await state()).players[0].progress,1);
await page.locator('[data-hit=double]').click();await page.locator('[data-hit="1"]').click();assert.equal(await page.locator('#pending-dart').innerText(),'1','A number starts at single after a ring shortcut');
await page.locator('[data-hit=triple]').click();assert.match(await page.locator('#pending-dart').innerText(),/^T1$/);await page.locator('#add-dart').click();await finishVisit(page);
await page.locator('[data-hit=double]').click();assert.match(await page.locator('#pending-dart').innerText(),/^D4$/);await page.locator('#add-dart').click();await finishVisit(page);
for(const[n,m]of [[6,3],[9,3],[12,3],[15,3]])await visit(n,m);
// Late skips carry across the named stages, with Undo and reload preserving the target.
for(const [n,m,expected] of [[18,2,20],[18,3,21]]){
 await throwHit(page,n,m);assert.equal((await state()).players[0].progress,expected);assert.equal((await state()).winner,null);await page.locator('#undo').click();
}
await throwHit(page,18);
for(const [m,expected] of [[2,21],[3,22]]){
 await throwHit(page,19,m);assert.equal((await state()).players[0].progress,expected);await page.locator('#undo').click();
}
await throwHit(page,19);
assert.match(await page.locator('#turn-guide').innerText(),/Double → Triple\. Triple → Bull\./);
for(const [m,expected] of [[2,22],[3,23]]){
 await throwHit(page,20,m);assert.equal((await state()).players[0].progress,expected);assert.equal((await state()).winner,null);await page.locator('#undo').click();
}
await page.reload();assert.equal((await state()).players[0].progress,20);
await page.locator('#undo').click();await page.locator('#undo').click();assert.equal((await state()).players[0].progress,18);
await visit(18,3);
assert.equal((await state()).players[0].progress,21);assert.match(await page.locator('#turn-guide').innerText(),/Double/i);
await visit(25,2);assert.equal((await state()).players[0].progress,21,'Bullseye must not bypass the separate numbered Double stage');
assert.equal(await page.locator('[data-hit=triple]').isDisabled(),true);
await page.locator('[data-hit=double]').click();assert.match(await page.locator('#pending-dart').innerText(),/^Double$/);await page.locator('#add-dart').click();await finishVisit(page);assert.equal((await state()).players[0].progress,22);assert.match(await page.locator('#turn-guide').innerText(),/Triple/i);
assert.equal(await page.locator('[data-hit=double]').isDisabled(),true);
await page.locator('[data-hit=triple]').click();assert.match(await page.locator('#pending-dart').innerText(),/^Triple$/);await page.locator('#add-dart').click();await finishVisit(page);assert.equal((await state()).players[0].progress,23);
assert.equal(await page.locator('[data-hit=double]').isDisabled(),true);assert.equal(await page.locator('[data-hit=triple]').isDisabled(),true);assert.match(await page.locator('#turn-guide').innerText(),/Bull/i);
await visit(25);await announcedWinner();assert.deepEqual((await state()).winner,[0]);
await page.reload();await announcedWinner();
await page.locator('#rematch').click();assert.equal((await state()).options.aroundVariant,'extended');assert.equal((await state()).players[0].progress,1);
// A full skipped finish via the calculator still announces only after Done.
for(const n of [1,4,7,10,13,16])await visit(n,3);
await throwHit(page,19);await page.locator('[data-hit=triple]').click();assert.equal(await page.locator('#pending-dart').innerText(),'T20');await page.locator('#add-dart').click();
assert.equal((await state()).players[0].progress,23);assert.equal((await state()).winner,null);
assert.match(await page.locator('#turn-guide').innerText(),/Hit Bull/);
await page.locator('#calculator').click();await page.locator('#calculator-bullseye').click();
assert.equal((await state()).winner,null);assert.equal(await page.locator('.winner').count(),0);
await page.locator('#calculator-done').click();await announcedWinner();
await page.reload();await announcedWinner();
await page.locator('#undo').click();assert.equal(await page.locator('.winner').count(),0);assert.equal((await state()).players[0].progress,23);
await throwHit(page,25);await announcedWinner();
await page.locator('#rematch').click();assert.equal((await state()).players[0].progress,1);await leave();

// The classic route is selectable and old results retain that rule on rematch.
await solo('around','classic');await visit(1,3);assert.equal((await state()).players[0].progress,2);
for(let n=2;n<=20;n++)await visit(n);await visit(25);await announcedWinner();
await page.evaluate(()=>{const data=JSON.parse(localStorage.getItem('dartclub'));delete data.game.options.aroundVariant;for(const old of data.history)delete old.options.aroundVariant;localStorage.setItem('dartclub',JSON.stringify(data));});
await page.reload();await page.locator('#rematch').click();assert.equal((await state()).options.aroundVariant,'classic');await visit(1,3);assert.equal((await state()).players[0].progress,2);await leave();

// Extended Cricket exposes the two extra targets before Bull, with no guessed field.
await solo('cricket');assert.equal((await state()).options.cricketVariant,'extended');
assert.deepEqual(await page.locator('.hit-pad [data-hit]').evaluateAll(buttons=>buttons.map(button=>button.dataset.hit)),['20','19','18','17','16','15','double','triple','25']);
const labels=await page.locator('.cricket-scroll tbody tr > th').allTextContents();
assert.equal(labels.length,9);assert.match(labels[6],/Double/i);assert.match(labels[7],/Triple/i);assert.match(labels[8],/Bull/i);
const board=page.locator('.cricket-scroll');
assert.equal(await board.getAttribute('tabindex'),'0');
assert.ok(await board.evaluate(e=>e.scrollHeight>e.clientHeight&&e.clientHeight<=300));
await board.hover();const pageTop=await page.evaluate(()=>scrollY);await page.mouse.wheel(0,200);
await page.waitForFunction(()=>document.querySelector('.cricket-scroll').scrollTop>0);
const boardTop=await board.evaluate(e=>e.scrollTop);
assert.equal(await page.evaluate(()=>scrollY),pageTop,'The table scrolls first while it still has rows to reveal.');
assert.ok(await page.locator('.cricket-scroll thead th').first().evaluate(e=>{const r=e.getBoundingClientRect(),b=e.closest('.cricket-scroll').getBoundingClientRect();return Math.abs(r.top-b.top)<=2;}),'Player/target headings stay visible while the table scrolls.');
// Scrolling on either table edge must continue through the page, not trap gestures.
const touch=await page.context().newCDPSession(page);
for(const input of ['wheel','touch'])for(const edge of ['bottom','top']){
 await board.evaluate(async(e,edge)=>{e.scrollTop=edge==='bottom'?e.scrollHeight:0;e.scrollIntoView({block:'center'});await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));},edge);
 const before=await page.evaluate(()=>({page:scrollY,table:document.querySelector('.cricket-scroll').scrollTop}));
 assert.ok(before.page>0,'The page must have room to scroll above the scoreboard.');
 const box=await board.boundingBox(),x=box.x+box.width/2,y=box.y+box.height*(edge==='bottom'?.8:.2),direction=edge==='bottom'?1:-1;
 if(input==='wheel'){await page.mouse.move(x,y);await page.mouse.wheel(0,direction*120);}else{
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let step=1;step<=10;step++){
   await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-direction*step*12}]});
   await page.waitForTimeout(20);
  }
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }
 await page.waitForFunction(({direction,top})=>direction*(scrollY-top)>0,{direction,top:before.page});
 await page.waitForTimeout(250); // Allow the physical gesture's momentum to finish.
 assert.equal(await board.evaluate(e=>e.scrollTop),before.table,`${input} at the ${edge} moves the page, with the table at its limit.`);
}
await touch.detach();
await board.evaluate((e,top)=>{e.scrollTop=top;},boardTop);

await page.locator('[data-hit=double]').click();assert.equal(await page.locator('#category-number').count(),0);assert.equal(await page.locator('#add-dart').isEnabled(),true);
assert.equal(await page.locator('#pending-dart').innerText(),'Double');assert.equal(await board.evaluate(e=>e.scrollTop),boardTop);
assert.equal((await state()).players[0].marks.double||0,0);await page.locator('#add-dart').click();
assert.equal(await board.evaluate(e=>e.scrollTop),boardTop);
assert.equal((await state()).players[0].marks.double,1);assert.equal((await state()).players[0].marks[20]||0,0);
await page.locator('#undo').click();assert.equal((await state()).players[0].marks.double||0,0);
await page.locator('#calculator').click();await page.locator('#calculator-credit').selectOption('double');
assert.equal(await page.locator('[data-board-n]').count(),0);
assert.match(await page.locator('#calculator-ring').innerText(),/Double.*1 closing mark/s);
await page.locator('#calculator-ring').click();assert.equal((await state()).players[0].marks.double||0,0);
assert.match(await page.locator('.board-preview').innerText(),/Double/);
await page.locator('#calculator-credit').selectOption('triple');await page.locator('#calculator-ring').click();
await page.locator('#calculator-undo').click();await page.locator('#calculator-ring').click();
await page.locator('#calculator-done').click();assert.equal((await state()).players[0].marks.double,1);assert.equal((await state()).players[0].marks.triple,1);assert.equal((await state()).players[0].marks[20]||0,0);
assert.equal((await state()).players[0].score,0);assert.equal((await state()).darts[0].n,null);
await page.reload();assert.equal((await state()).players[0].marks.double,1);assert.equal((await state()).players[0].marks.triple,1);
await page.locator('#undo').click();
for(const n of [20,19,18,17,16,15])await visit(n,3);
for(let i=0;i<3;i++)await categoryVisit('double');
for(let i=0;i<3;i++)await categoryVisit('triple');
assert.equal((await state()).winner,null,'Bull still needs closing after all number, Double and Triple targets');
await visit(25,2);await visit(25);await page.locator('.winner').waitFor();await page.locator('#rematch').click();
assert.equal((await state()).options.cricketVariant,'extended');assert.equal(await page.locator('.cricket-scroll tbody tr').count(),9);await leave();

// Original seven-target games stay playable and remain classic after an old-save rematch.
await solo('cricket','classic');assert.equal(await page.locator('.cricket-scroll tbody tr').count(),7);assert.equal(await page.locator('[data-hit=double]').count(),0);
for(const n of [20,19,18,17,16,15])await visit(n,3);await visit(25,2);await visit(25);await page.locator('.winner').waitFor();
await page.evaluate(()=>{const data=JSON.parse(localStorage.getItem('dartclub'));delete data.game.options.cricketVariant;for(const old of data.history)delete old.options.cricketVariant;localStorage.setItem('dartclub',JSON.stringify(data));});
await page.reload();await page.locator('#rematch').click();assert.equal((await state()).options.cricketVariant,'classic');assert.equal(await page.locator('.cricket-scroll tbody tr').count(),7);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
// Horizontal and vertical board positions survive live scoring with eight players.
await leave();await page.locator('[data-mode=cutthroat]').click();
for(let i=2;i<8;i++)await page.locator('#add-player').click();
for(let i=0;i<8;i++)await page.locator('[name=player]').nth(i).fill(`Player ${i+1} with long name`);
await page.locator('.start-button').click();await page.setViewportSize({width:320,height:720});
await board.hover();await page.mouse.wheel(500,200);
await page.waitForFunction(()=>{const e=document.querySelector('.cricket-scroll');return e.scrollLeft>0&&e.scrollTop>0;});
const position=await board.evaluate(e=>({left:e.scrollLeft,top:e.scrollTop}));
assert.ok(await page.locator('.cricket-scroll tbody th').first().evaluate(e=>{const r=e.getBoundingClientRect(),b=e.closest('.cricket-scroll').getBoundingClientRect();return Math.abs(r.left-b.left)<=2;}),'Target labels stay visible when the player columns scroll.');
await page.locator('[data-hit=double]').click();await page.locator('#add-dart').click();
assert.deepEqual(await board.evaluate(e=>({left:e.scrollLeft,top:e.scrollTop})),position);
assert.equal((await state()).players[0].marks.double,1);assert.ok((await state()).players.every(p=>p.score===0));
await page.locator('#undo').click();assert.deepEqual(await board.evaluate(e=>({left:e.scrollLeft,top:e.scrollTop})),position);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(errors,[]);
console.log('Variant checks passed: top player scores, Around skips through final stages, visible/focused inline and calculator winners, win reload/undo, classic and legacy rematches, scrolling Cricket scoreboard with touch/wheel page handoff at both edges, numberless closing marks, scroll preservation, exclusive category credit, calculator drafts, reload and full wins.');
await browser.close();
