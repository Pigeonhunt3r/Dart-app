import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {throwHit,finishVisit,enterScore} from './controls.mjs';
import {LANGUAGES,translate} from '../src/i18n.js';
import {MODES} from '../src/engine.js';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:3000';
const page=await browser.newPage({locale:'en-GB',viewport:{width:390,height:844}});
async function startGame(){
 const fields=page.locator('[name=player]');
 for(let i=0;i<await fields.count();i++)if(!(await fields.nth(i).inputValue()).trim())await fields.nth(i).fill(`Player ${i+1}`);
 await page.locator('.start-button').click();
}
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto(base);await page.locator('.game-card').first().waitFor();
assert.equal(await page.locator('html').getAttribute('lang'),'en');
assert.match(await page.locator('h1').innerText(),/One throw/i);
assert.equal(await page.locator('.game-card').count(),12);
for(const id of ['x01','cricket','cutthroat','around','clock','shanghai','halve','countup','baseball','killer','elimination','golf']){
 await page.locator(`[data-rules=${id}]`).click();
 assert.match(await page.locator('dialog').innerText(),/The aim/);
 assert.match(await page.locator('dialog').innerText(),/How to play/);
 assert.match(await page.locator('dialog').innerText(),/An example/);
 assert.doesNotMatch(await page.locator('dialog').innerText(),/[æøåÆØÅ]/);
 await page.locator('#close-rules').click();
}
await page.locator('[data-mode=x01]').click();await page.locator('#remove-player').click();
await page.locator('[name=player]').first().fill('Spilleregler <Anna>');
await startGame();
assert.match(await page.locator('.active-player').innerText(),/Spilleregler <Anna>/);
for(const digit of [1,0,0])await page.locator(`[data-score-digit="${digit}"]`).click();
assert.match(await page.locator('#score-done').innerText(),/Done[\s\S]*100/);
await page.locator('#score-done').click();assert.equal(await page.locator('.active-player > strong').innerText(),'401');
// Explicit app language survives reload and can return to the system language.
const savedBeforeLanguage=await page.evaluate(()=>localStorage.getItem('dartclub'));
await page.locator('#language').click();await page.locator('#app-language').selectOption('da');await page.locator('#save-language').click();
await page.waitForFunction(()=>document.documentElement.lang==='da'&&document.querySelector('#language')?.textContent==='DA');
assert.match(await page.locator('#rules').innerText(),/Spilleregler/);
assert.equal(await page.evaluate(()=>localStorage.getItem('dartclub')),savedBeforeLanguage);
await page.reload();assert.equal(await page.locator('html').getAttribute('lang'),'da');
await page.locator('#language').click();await page.locator('#app-language').selectOption('en');await page.locator('#save-language').click();
await page.waitForFunction(()=>document.documentElement.lang==='en'&&document.querySelector('#language')?.textContent==='EN');
assert.equal(await page.locator('.active-player > strong').innerText(),'401');
await page.locator('#language').click();await page.locator('#app-language').selectOption('system');await page.locator('#save-language').click();
await page.waitForFunction(()=>document.documentElement.lang==='en'&&!!document.querySelector('.active-player'));
assert.equal(await page.evaluate(()=>localStorage.getItem('oche-language')),null);
await page.reload();assert.equal(await page.locator('.active-player > strong').innerText(),'401');
assert.match(await page.locator('.active-player').innerText(),/Spilleregler <Anna>/);
await page.locator('#undo').click();assert.equal(await page.locator('.active-player > strong').innerText(),'501');
await page.locator('#about').click();assert.match(await page.locator('dialog').innerText(),/No ads, accounts/);
await page.locator('#clear-data').click();await page.locator('#confirm-accept').click();
await page.locator('[data-mode=x01]').click();await page.locator('#start').selectOption('301');await startGame();
for(let i=0;i<3;i++)await throwHit(page,20,3);
await finishVisit(page);await page.locator('[data-special=miss]').click();await finishVisit(page);
assert.match(await page.locator('.checkout').innerText(),/CHECKOUT OPTIONS/);
assert.match(await page.locator('.checkout').innerText(),/Triple/);assert.match(await page.locator('.checkout').innerText(),/Double/);
await throwHit(page,20,3);await throwHit(page,15,3);await throwHit(page,8,2);
assert.match(await page.locator('.winner').innerText(),/Player 1 wins!/);
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.context().setOffline(true);await page.reload();
assert.match(await page.locator('.winner').innerText(),/Player 1 wins!/);await page.context().setOffline(false);
await page.close();
for(const {locale,native,language,label} of [
 {locale:'da-DK',language:'da',label:'Spilleregler'},
 {locale:'it-IT',language:'en',label:'Rules'},
 {locale:'en-US',native:'da-DK',language:'da',label:'Spilleregler'},
 {locale:'da-DK',native:'en-GB',language:'en',label:'Rules'}
]){
 const localized=await browser.newPage({locale});
 if(native)await localized.addInitScript(value=>{window.OcheLocale={language:()=>value};},native);
 await localized.goto(base);await localized.locator('.game-card').first().waitFor();
 assert.equal(await localized.locator('html').getAttribute('lang'),language);
 assert.equal(await localized.locator('#rules').innerText(),`${label} →`);
 await localized.close();
}
for(const locale of ['en-US','da-DK','de-DE','es-MX','fr-CA','pt-BR']){
 const oldWebView=await browser.newPage({locale});
 await oldWebView.addInitScript(()=>{window.structuredClone=undefined;});
 await oldWebView.goto(base);
 assert.equal(await oldWebView.locator('#app').innerText(),translate('Update Android System WebView, Chrome or Safari to use Oche Club, then open the app again.',locale));
 assert.equal(await oldWebView.locator('.game-card').count(),0);
 await oldWebView.close();
}
// Full translated flows, not just a translated language-picker label.
for(const [locale,code] of [['de-AT','de'],['es-MX','es'],['fr-CA','fr'],['pt-PT','pt-BR']]){
 const context=await browser.newContext({locale,viewport:{width:390,height:844}}),localized=await context.newPage();
 localized.on('pageerror',error=>errors.push(`${code}: ${error.message}`));
 const text=key=>translate(key,code),saved=()=>localized.evaluate(()=>localStorage.getItem('dartclub'));
 async function chooseLanguage(value,expected){
  await localized.locator('#language').click();
  assert.deepEqual(await localized.locator('#app-language option').evaluateAll(options=>options.map(option=>option.value)),['system',...LANGUAGES.map(language=>language.code)]);
  await localized.locator('#app-language').selectOption(value);await localized.locator('#save-language').click();
  await localized.waitForFunction(language=>document.documentElement.lang===language&&Boolean(document.querySelector('.match')),expected);
 }
 await localized.goto(base);await localized.locator('.game-card').first().waitFor();
 assert.equal(await localized.locator('html').getAttribute('lang'),code);
 assert.equal(await localized.title(),text('Oche Club · One more throw'));
 for(const mode of MODES){
  await localized.locator(`[data-rules=${mode.id}]`).click();
  assert.equal(await localized.locator('#rule-copy').innerText(),text(mode.rules),`${code}: ${mode.id} rules`);
  assert.ok((await localized.locator('#rule-content h4').allTextContents()).includes(text('The aim')));
  await localized.locator('#rule-content summary').click();
  assert.equal(await localized.locator('#rule-content dt').first().innerText(),text('Single'));
  await localized.locator('#close-rules').click();
 }
 for(const width of [320,390,412,1440]){
  await localized.setViewportSize({width,height:844});
  assert.ok(await localized.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${code}: home must fit at ${width}px`);
 }
 await localized.setViewportSize({width:390,height:844});
 await localized.locator('[data-mode=x01]').click();await localized.locator('#remove-player').click();
 assert.equal(await localized.locator('[name=player]').getAttribute('placeholder'),text('Your name'));
 await localized.locator('[name=player]').fill('Ana&Bø'+'x'.repeat(18));await localized.locator('#start').selectOption('301');await localized.locator('.start-button').click();
 assert.equal(await localized.locator('.scoreboard .panel-title>span').innerText(),'1 '+text('PLAYER'));
 await enterScore(localized,180);await enterScore(localized,118);
 assert.equal(await localized.locator('.active-player>strong').innerText(),'3');
 assert.ok((await localized.locator('.checkout-route small').allTextContents()).includes(text('Single')+' 1'));
 // A third-dart automatic Bust must remain a Bust even when its display is translated.
 await throwHit(localized,1);await throwHit(localized,0);await throwHit(localized,2);
 assert.equal(await localized.locator('.turn-message').innerText(),text('Bust! Points from this turn are cancelled.'));
 await localized.reload();assert.equal(await localized.locator('.turn-message').innerText(),text('Bust! Points from this turn are cancelled.'));
 await finishVisit(localized);
 assert.equal(await localized.evaluate(()=>JSON.parse(localStorage.getItem('dartclub')).game.lastVisit.bust),true);
 const average=new Intl.NumberFormat(code,{minimumFractionDigits:2,maximumFractionDigits:2}).format(298/9*3);
 assert.equal(await localized.locator('[data-average-player="0"]').innerText(),average);
 assert.equal(await localized.locator('#bust').innerText(),text('Bust'));
 const before=await saved();
 await localized.locator('#calculator').click();assert.equal(await localized.locator('[data-board-n="20"][data-board-m="1"]').first().getAttribute('aria-label'),text('Single')+' 20');
 assert.ok((await localized.locator('#calculator-done').innerText()).includes(text('Done')));
 assert.equal(await localized.locator('#calculator-bullseye').innerText(),text('Bullseye')+' · 50');
 await localized.locator('#calculator-miss').click();assert.equal(await localized.locator('#calculator-total').innerText(),'0');
 await localized.locator('#close-calculator').click();assert.equal(await saved(),before);
 await localized.locator('#about').click();assert.ok((await localized.locator('dialog').innerText()).includes(text('Privacy and your data')));await localized.locator('#close-about').click();
 await localized.locator('#leave').click();assert.equal(await localized.locator('#confirm-title').innerText(),text('End this game?'));await localized.locator('#confirm-cancel').click();
 for(const width of [320,390,412,1440]){
  await localized.setViewportSize({width,height:844});
  assert.ok(await localized.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${code}: match must fit at ${width}px`);
 }
 await localized.setViewportSize({width:390,height:844});
 await localized.evaluate(()=>navigator.serviceWorker.ready);await localized.reload();await context.setOffline(true);
 await chooseLanguage('en','en');assert.equal(await saved(),before);
 await localized.reload();await localized.locator('.match').waitFor();assert.equal(await saved(),before);
 await chooseLanguage('system',code);assert.equal(await saved(),before);
 assert.equal(await localized.evaluate(()=>localStorage.getItem('oche-language')),null);
 assert.equal(await localized.locator('.active-player>strong').innerText(),'3');
 await throwHit(localized,1);await throwHit(localized,1,2);
 await localized.locator('.winner').waitFor();
 assert.ok(await localized.locator('.winner').evaluate(element=>{const r=element.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&document.activeElement===element;}),`${code}: the translated winner and actions must remain visible on a phone`);
 const winner=await localized.evaluate(()=>JSON.parse(localStorage.getItem('dartclub')).game.players[0].name);
 assert.equal(await localized.locator('#winner-title').innerText(),translate('{players} wins!',code,{players:winner}));
 const won=await saved();await chooseLanguage('en','en');assert.equal(await saved(),won);
 assert.equal(await localized.locator('#winner-title').innerText(),translate('{players} wins!','en',{players:winner}));
 await chooseLanguage('system',code);assert.equal(await saved(),won);
 assert.equal(await localized.locator('#winner-title').innerText(),translate('{players} wins!',code,{players:winner}));
 await context.close();
}
assert.deepEqual(errors,[]);
console.log('Language checks passed: six offline languages, all rulebooks, regional/device/native priority, manual/system selection, translated checkout/calculator/privacy/dialogs, third-dart Bust and averages, unchanged saved names/scores, offline switching and phone/desktop layouts.');
await browser.close();
