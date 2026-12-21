import {execFileSync} from 'node:child_process';
import {mkdir,writeFile,appendFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {backgroundAnrPackage} from './emulator-focus.mjs';

// This smoke test is deliberately limited to an isolated Android emulator.
// It never uninstalls an app or clears its saved data.
const sdk=process.env.ANDROID_HOME || '/workspace/.android-sdk';
const serial=process.env.ANDROID_SERIAL || 'emulator-5554';
const apk=path.resolve(process.env.APK_PATH || 'android/app/build/outputs/apk/debug/app-debug.apk');
const adb=path.join(sdk,'platform-tools/adb');
const aapt=path.join(sdk,'build-tools/35.0.0/aapt');
assert.ok(serial.startsWith('emulator-'),'Use an isolated emulator, not a personal device.');
assert.ok(existsSync(apk),`APK not found: ${apk}`);
const run=(file,args,options={})=>execFileSync(file,args,{encoding:'utf8',timeout:45000,maxBuffer:8*1024*1024,...options});
const android=(...args)=>run(adb,['-s',serial,...args]);
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check,message,timeout=45000){
 const stop=Date.now()+timeout;let detail,recoveries=0;
 while(Date.now()<stop){try{const value=await check();if(value)return value;}catch(error){
  detail=error;
  // Repeat only a readiness check after a proven transport loss, never a score input.
  if(recoveries<1&&/^CDP (timeout|connection closed)/.test(error.message)&&await restoreLostDebugConnection()){recoveries++;continue;}
 }
  await pause(500);
 }
 throw new Error(`${message}${detail?' ('+detail.message+')':''}`);
}
const badging=run(aapt,['dump','badging',apk]);
const packageName=badging.match(/^package: name='([^']+)'/m)?.[1];
const versionCode=Number(badging.match(/versionCode='(\d+)'/)?.[1]);
const starterDialog=versionCode>=33?'.starter-dialog':'.rematch-dialog';
const openStarterDialog=`${starterDialog}[open]`;
const playerTwoChoice=versionCode>=33?'[data-starter-index="1"]':'[data-rematch-starter="1"]';
const durableStorage=versionCode>=3,tapInput=versionCode>=7,guidedVariants=versionCode>=8,autoVisit=versionCode>=9,themedDialogs=versionCode>=10,averages=versionCode>=11;
const activity=badging.match(/^launchable-activity: name='([^']+)'/m)?.[1];
assert.ok(packageName&&activity,'APK must declare a launchable activity.');
assert.equal(android('shell','getprop','ro.kernel.qemu').trim(),'1','Device must be an emulator.');
assert.equal(android('shell','getprop','sys.boot_completed').trim(),'1','Emulator must finish booting.');
await mkdir('artifacts',{recursive:true});
const api=android('shell','getprop','ro.build.version.sdk').trim();
const reportPrefix=`artifacts/android-api${api}`;

let cdp,port,debugPid,lastClick,lastGesture,stage='install';
class CDP {
 constructor(socket){this.socket=socket;this.next=1;this.pending=new Map();socket.addEventListener('message',event=>{
  const data=JSON.parse(event.data);const item=this.pending.get(data.id);if(!item)return;
  clearTimeout(item.timer);this.pending.delete(data.id);
  if(data.error)item.reject(new Error(JSON.stringify(data.error)));else item.resolve(data.result);
 });}
 async call(method,params={}){
  if(this.socket.readyState!==WebSocket.OPEN)throw new Error('CDP connection closed');
  const id=this.next++;
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error(`CDP timeout: ${method}`));},15000);
   this.pending.set(id,{resolve,reject,timer});this.socket.send(JSON.stringify({id,method,params}));
  });
 }
 // A deliberately closing WebView may disappear before acknowledging its final input.
 send(method,params={}){this.socket.send(JSON.stringify({id:this.next++,method,params}));}
 async evaluate(expression){
  const reply=await this.call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(reply.exceptionDetails)throw new Error('WebView JavaScript exception: '+JSON.stringify(reply.exceptionDetails));
  return reply.result?.value;
 }
 close(){for(const item of this.pending.values()){clearTimeout(item.timer);item.reject(new Error('CDP closed'));}this.pending.clear();this.socket.close();}
}
async function connectWebView(){
 const pid=await until(()=>android('shell','pidof',packageName).trim().split(/\s+/)[0],'App process did not start.');
 debugPid=pid;
 port=await until(()=>{
  try{return android('forward','tcp:0',`localabstract:webview_devtools_remote_${pid}`).trim();}catch{return null;}
 },'Could not forward WebView debugging socket.');
 const target=await until(async()=>{
  const response=await fetch(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(3000)});
  const targets=await response.json();return targets.find(item=>item.type==='page'&&item.url.startsWith('https://appassets.androidplatform.net/assets/www/'));
 },'Bundled Android WebView did not expose the app page.');
 const socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('WebView socket connection timeout')),10000);
  socket.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});
  socket.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('WebView socket connection failed'));},{once:true});
 });
 cdp=new CDP(socket);
 await cdp.call('Runtime.enable');
 // DevTools can advertise the requested app URL while its document is still
 // about:blank. Wait for the packaged app to render before reading its state.
 await until(()=>cdp.evaluate("location.href.startsWith('https://appassets.androidplatform.net/assets/www/')&&Boolean(document.querySelector('.game-card,.match'))"),'The bundled app did not render after connecting to its WebView.');
}
function closeWebView(removeForward=true){
 if(cdp){cdp.close();cdp=null;}
 if(port&&removeForward){try{android('forward','--remove',`tcp:${port}`);}catch{}}
 port=null;debugPid=null;
}
async function restoreLostDebugConnection(){
 if(!cdp||!port||!debugPid)return false;
 const forwards=android('forward','--list').trim().split('\n').map(line=>line.trim().split(/\s+/));
 if(forwards.some(parts=>parts[0]===serial&&parts[1]===`tcp:${port}`))return false;
 const livePid=android('shell','pidof',packageName).trim().split(/\s+/)[0];
 if(livePid!==debugPid)return false; // A crashed/restarted app must still fail its checks.
 const expectedPid=debugPid;closeWebView(false);await connectWebView();
 assert.equal(debugPid,expectedPid,'Debug transport recovery must not hide an app restart.');
 console.log('Restored lost ADB debugging transport; app process and game were not restarted.');
 return true;
}
async function click(selector,{closesPage=false}={}){
 const hit=await cdp.evaluate(`(()=>{const element=document.querySelector(${JSON.stringify(selector)});if(!element||element.disabled)return null;element.scrollIntoView({block:'center',inline:'center'});const r=element.getBoundingClientRect();if(!r.width||!r.height)return null;const x=r.left+r.width/2,y=r.top+r.height/2;const target=document.elementFromPoint(x,y);return {x,y,target:target?.outerHTML.slice(0,350)};})()`);
 assert.ok(hit,`Missing, hidden or disabled app control: ${selector}`);
 lastClick={selector,...hit};
 // Use real renderer input: SVG dart fields have no HTMLElement.click() method.
 await cdp.call('Input.dispatchMouseEvent',{type:'mousePressed',x:hit.x,y:hit.y,button:'left',clickCount:1});
 const release={type:'mouseReleased',x:hit.x,y:hit.y,button:'left',clickCount:1};
 if(closesPage)cdp.send('Input.dispatchMouseEvent',release);else await cdp.call('Input.dispatchMouseEvent',release);
}

async function activeScore(score){
 await until(()=>cdp.evaluate(`document.querySelector('.active-player > strong')?.textContent.trim()===${JSON.stringify(String(score))}`),`Active score did not become ${score}.`);
}
async function waitForStarterDialog(message){
 await until(()=>cdp.evaluate(`Boolean(document.querySelector(${JSON.stringify(openStarterDialog)}))`),message);
}
async function averageStats(index,scored,darts){
 if(!averages)return;
 const language=await cdp.evaluate('document.documentElement.lang');
 const expected=darts?new Intl.NumberFormat(language,{minimumFractionDigits:2,maximumFractionDigits:2}).format(3*scored/darts):'—';
 await until(()=>cdp.evaluate(`document.querySelector('[data-average-player="${index}"]')?.textContent.trim()===${JSON.stringify(expected)}`),`Player ${index+1} average did not become ${expected}.`);
 assert.deepEqual(await cdp.evaluate(`JSON.parse(window.OcheGameStore.load()).game.players[${index}].scoringStats`),{points:scored,darts},'Displayed average must match durable points and dart counts.');
}
async function recordedScore(score,expectedDarts=3){
 if(!autoVisit)return activeScore(score);
 await until(()=>cdp.evaluate(`(()=>{const saved=JSON.parse(window.OcheGameStore.load()),rows=document.querySelectorAll('.player-row');return saved.game.players[0].score===${score}&&saved.game.active===1&&saved.game.darts.length===0&&rows[0]?.querySelector('strong')?.textContent.trim()===${JSON.stringify(String(score))}&&rows[1]?.classList.contains('active-player');})()`),`Done must save Player 1's score ${score} and advance exactly once to Player 2.`);
 await activeScore(501);
 assert.equal(await cdp.evaluate("document.querySelectorAll('#next').length"),0,'X01 Done must not require a second Next player action.');
 await averageStats(0,501-score,expectedDarts);
}
// Bound flaky emulator diagnostic calls so a transient service timeout can be retried.
function diagnostic(service,...args){
 return run(adb,['-s',serial,'shell','dumpsys','-t','5',service,...args],{timeout:10000});
}
async function prepareNativeBack(){
 // Renderer readiness does not imply the Android window has focus after locale recreation.
 let waitedForSystemUi=false,systemUiGuard;
 const stoppedBackgroundApps=new Set(),backgroundGuards=[];
 await until(async()=>{
  const activities=diagnostic('activity','activities');
  const windows=diagnostic('window');
  const blocker=backgroundAnrPackage(windows);
  if(blocker&&!stoppedBackgroundApps.has(blocker)){
   backgroundGuards.push({owner:blocker,pid:android('shell','pidof',packageName).trim(),saved:await cdp.evaluate('window.OcheGameStore.load()')});
   android('shell','am','force-stop',blocker);stoppedBackgroundApps.add(blocker);
   return false;
  }
  if(!waitedForSystemUi&&windows.split('\n').some(line=>line.includes('mCurrentFocus')&&line.includes('Application Not Responding: com.android.systemui'))){
   // A cold isolated emulator's System UI can stall during locale recreation.
   // Choose its actual Wait button; never dismiss an ANR belonging to our app.
   const pid=android('shell','pidof',packageName).trim(),saved=await cdp.evaluate('window.OcheGameStore.load()');
   android('shell','rm','-f','/data/local/tmp/oche-systemui-anr.xml');
   android('shell','uiautomator','dump','/data/local/tmp/oche-systemui-anr.xml');
   const xml=android('shell','cat','/data/local/tmp/oche-systemui-anr.xml');
   const node=xml.match(/<node\b[^>]*resource-id="android:id\/aerr_wait"[^>]*>/)?.[0];
   const bounds=node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
   assert.ok(bounds,'System UI ANR did not expose its Wait button.');
   const [left,top,right,bottom]=bounds.slice(1).map(Number);
   assert.ok(right>left&&bottom>top,'System UI Wait button must be visible.');
   systemUiGuard={pid,saved};
   android('shell','input','tap',String(Math.round((left+right)/2)),String(Math.round((top+bottom)/2)));
   waitedForSystemUi=true;
   return false;
  }
  return activities.split('\n').some(line=>/ResumedActivity/.test(line)&&line.includes(packageName))
   &&windows.split('\n').some(line=>line.includes('mCurrentFocus')&&line.includes(packageName));
 },'App did not regain the native window focus before Back.');
 for(const guard of backgroundGuards){
  assert.equal(android('shell','pidof',packageName).trim(),guard.pid,'Background ANR recovery must not restart the app.');
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),guard.saved,'Background ANR recovery must preserve the entire saved game.');
  console.log(`Stopped the isolated emulator background ANR in ${guard.owner}; app process and saved game are unchanged.`);
 }
 if(systemUiGuard){
  assert.equal(android('shell','pidof',packageName).trim(),systemUiGuard.pid,'Waiting for System UI must not restart the app.');
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),systemUiGuard.saved,'Waiting for System UI must keep the complete saved game.');
  console.log('Chose Wait for the isolated emulator System UI ANR; app process and saved game are unchanged.');
 }
 // Back first dismisses an IME if one is visible; that must not count as an exit request.
 const imeVisible=()=>{const state=diagnostic('input_method');if(!/mInputShown=|isInputViewShown=/.test(state))throw Error('IME diagnostic was incomplete.');return /mInputShown=true|isInputViewShown=true/.test(state);};
 const keyboard=await until(()=>({visible:imeVisible()}),'Android IME state could not be read.');
 if(keyboard.visible){
  android('shell','input','keyevent','4');
  await until(()=>!imeVisible(),'Keyboard did not close before the native Back test.');
 }
 // Wait for the actual accessibility window, rather than only the CDP document.
 await until(()=>{
  android('shell','uiautomator','dump','/data/local/tmp/oche-window.xml');
  return android('shell','cat','/data/local/tmp/oche-window.xml').includes(`package="${packageName}"`);
 },'App accessibility window was not ready before Back.');
}
async function openThemedExit(title){
 await prepareNativeBack();
 android('shell','input','keyevent','4');
 await until(()=>cdp.evaluate(`Boolean(document.querySelector('.confirmation-dialog[open]'))&&document.querySelector('#confirm-title')?.textContent.trim()===${JSON.stringify(title)}`),`Themed exit dialog did not appear: ${title}`);
 assert.equal(await cdp.evaluate("document.querySelectorAll('dialog[open]').length"),1,'Exit confirmation must be one app dialog.');
}
async function cancelThemedDialog(){
 await click('#confirm-cancel');
 await until(()=>cdp.evaluate("!document.querySelector('.confirmation-dialog[open]')"),'Cancel did not dismiss the app confirmation.');
}
async function hitDart(n,m=1){
 if(!tapInput){await click(`[data-mult="${m}"]`);await click(`[data-hit="${n}"]`);return;}
 const hasTab=await cdp.evaluate("Boolean(document.querySelector('#hits-tab'))");
 if(hasTab)await click('#hits-tab');
 for(let i=0;i<m;i++)await click(`[data-hit="${n}"]`);
 await click('#add-dart');
}
async function totalVisit(total){
 if(tapInput){
  await click('#score-tab');
  for(const digit of String(total))await click(`[data-score-digit="${digit}"]`);
  await click('#score-done');
 }else{
  await click('#calculator');await click('#total-tab');
  for(const digit of String(total))await click(`[data-digit="${digit}"]`);
  await click('#calculator-done');
 }
}
async function typePlayers(names){
 for(const [index,name] of names.entries()){
  await click(`#players label:nth-child(${index+1}) input`);
  await cdp.call('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2});
  await cdp.call('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2});
  await cdp.call('Input.insertText',{text:name});
 }
 await cdp.evaluate('document.activeElement.blur()');
}
function launch(){
 // CDP renderer input does not wake an idle Android display. Real Back needs an
 // awake, unlocked emulator, including after process death and locale changes.
 android('shell','input','keyevent','224'); // KEYCODE_WAKEUP is idempotent.
 android('shell','wm','dismiss-keyguard');
 const output=android('shell','am','start','-W','-n',`${packageName}/${activity}`);
 assert.ok(!/^Error:/m.test(output),output);
}
try{
 // These tests drive WebView through CDP; unlike physical touches this does not
 // reset Android's display idle timer. Keep this isolated emulator awake.
 android('shell','settings','put','system','screen_off_timeout','2147483647');
 // Check that an earlier installed app survives install and reinstall.
 const earlierApp={
  'dk.pigeonarmy.ocheclub.preview':{id:'dk.pigeonarmy.ocheclub',apk:'downloads/v1.0.0-alpha.1/OcheClub-1.0.0-debug.apk'},
  'dk.pigeonarmy.ocheclub.preview2':{id:'dk.pigeonarmy.ocheclub.preview',apk:'downloads/v1.0.27-alpha.2/OcheClub-1.0.27-preview.apk'}
 }[packageName];
 if(earlierApp){
  assert.match(android('install','-r',path.resolve(earlierApp.apk)),/Success/);
  assert.match(android('shell','pm','path',earlierApp.id),/package:/);
 }
 // Only the signed Preview release can replace the prior signed Preview in place.
 const previousPreview={
  'OcheClub-1.0.32-preview.apk':'downloads/v1.0.31-alpha.1/OcheClub-1.0.31-preview.apk',
  'OcheClub-1.0.35-preview.apk':'downloads/v1.0.34-alpha.1/OcheClub-1.0.34-preview.apk',
  'OcheClub-1.0.37-preview.apk':'downloads/v1.0.36-alpha.1/OcheClub-1.0.36-preview.apk'
 }[path.basename(apk)];
 let savedBeforeUpgrade;
 if(packageName==='dk.pigeonarmy.ocheclub.preview2'&&previousPreview){
  stage='previous Preview 2';
  assert.match(android('install','-r',path.resolve(previousPreview)),/Success/);
  launch();await connectWebView();
  await until(()=>cdp.evaluate("document.querySelectorAll('.game-card').length===12"),'Previous Preview did not open on the isolated emulator.');
  await click('[data-mode="shanghai"]');
  if(versionCode>=39){await click('#play-bot');await typePlayers(['Player 1']);}
  else await typePlayers(['Player 1','Player 2']);
  await click('.start-button');await activeScore(0);
  for(const multiplier of [1,2,3])await hitDart(1,multiplier);
  await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner'))"),'Previous Preview failed to finish a real Shanghai match.');
  savedBeforeUpgrade=await cdp.evaluate('window.OcheGameStore.load()');
  assert.equal(JSON.parse(savedBeforeUpgrade).matches.length,1);
  closeWebView();
 }
 stage='install';
 console.log(`Installing ${path.basename(apk)} as ${packageName}`);
 const installed=android('install','-r',apk);assert.match(installed,/Success/,'Android package installer rejected the APK.');
 assert.match(android('shell','pm','path',packageName),/package:/);
 // Exercise same-certificate updates too; failures retain adb's actual install reason.
 assert.match(android('install','-r',apk),/Success/);
 if(earlierApp){
  assert.match(android('shell','pm','path',earlierApp.id),/package:/);
  console.log(`Verified coexistence with ${earlierApp.id}.`);
 }
 console.log('APK installation and same-certificate reinstall passed.');
 stage='launch';android('logcat','-c');launch();await connectWebView();
 if(savedBeforeUpgrade){
  stage='in-place Preview 2 upgrade';
  await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner'))"),'The updated Preview must reopen the previous match result.');
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedBeforeUpgrade,'Updating the APK must preserve the saved result and history.');
  if(versionCode>=39){
   assert.match(await cdp.evaluate("document.querySelector('.bot-level').textContent"),/Medium/);
   console.log('Preview 2 upgrade passed with the prior bot result, history and original Medium difficulty.');
  }else{
   await click('#another-mode');
   await waitForStarterDialog('The updated Preview must open the Bull picker immediately from the previous version’s match result.');
   await click('#close-starter');
   await until(()=>cdp.evaluate("!document.querySelector('.starter-dialog')"),'Closing the Bull chooser must return to the upgraded result.');
   console.log('Preview 2 upgrade passed with the prior result and Bull chooser.');
  }
  // Retract the test win and end the test game before running the fresh-session checks.
  await click('#undo');await click('#leave');await click('#confirm-accept');
 }
 await until(()=>cdp.evaluate("document.querySelectorAll('.game-card').length===12"),'Android WebView did not render the 12 game cards.');
 if(tapInput){
  assert.match(await cdp.evaluate('window.OcheLocale.language()'),/^en/,'The English emulator system language must reach the app.');
  assert.equal(await cdp.evaluate('document.documentElement.lang'),'en');
 }
 if(durableStorage)assert.equal(await cdp.evaluate("typeof window.OcheGameStore?.load"),'function','Android durable game store is missing.');
 if(themedDialogs)assert.equal(await cdp.evaluate("typeof window.OcheApp?.close"),'function','Android close-app bridge is missing.');
 stage='player names';await click('[data-mode="x01"]');
 // Type names through renderer input, as fresh games no longer have defaults.
 await typePlayers(['Player 1','Player 2']);
 assert.deepEqual(await cdp.evaluate("[...document.querySelectorAll('[name=player]')].map(input=>input.value)"),['Player 1','Player 2']);
 await cdp.evaluate('document.activeElement.blur()');
 stage='dartboard score';await click('.start-button');await activeScore(501);
 if(averages){
  await averageStats(0,0,0);await averageStats(1,0,0);
  assert.equal(await cdp.evaluate("['html','.input-panel'].every(selector=>{const channels=getComputedStyle(document.querySelector(selector)).backgroundColor.match(/[0-9.]+/g).map(Number);return channels.slice(0,3).every(value=>value<100)&&(channels.length<4||channels[3]>.9);})"),true,'App and scoring panel backgrounds must be dark.');
 }
 if(guidedVariants){
  assert.equal(await cdp.evaluate("document.querySelectorAll('.match-score-strip .player-row').length"),2,'Every named player must appear above score entry.');
  assert.equal(await cdp.evaluate("document.querySelectorAll('.player-row').length"),2,'The top score strip must not duplicate player scores.');
  assert.equal(await cdp.evaluate("document.querySelector('.match-score-strip').getBoundingClientRect().bottom <= document.querySelector('.input-panel').getBoundingClientRect().top+1"),true,'Player scores must precede the input controls.');
  assert.ok((await cdp.evaluate("document.querySelector('#turn-guide')?.textContent||''")).trim(),'The match must explain the next action.');
 }
 if(versionCode>=14){
  stage='empty Done records zero';
  for(const method of ['keypad','exact','board','total']){
   let done='#score-done';
   if(method==='exact'){await click('#hits-tab');done='#finish-turn';}
   else if(method==='board'||method==='total'){
    await click('#calculator');if(method==='total')await click('#total-tab');done='#calculator-done';
   }
   assert.equal(await cdp.evaluate(`Boolean(document.querySelector('${done}'))&&!document.querySelector('${done}').disabled`),true,'Empty Done must remain enabled.');
   await click(done);await recordedScore(501);
   assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).history.length'),1,'A zero-point visit must be one saved action.');
   assert.deepEqual(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.lastVisit'),{player:0,name:'Player 1',score:501,total:0,bust:false});
   await click('#undo');await activeScore(501);await averageStats(0,0,0);
   assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.active'),0,'Undo must restore the player before the empty visit.');
   await click('#score-tab');
  }
 }
 await click('#calculator');
 if(versionCode>=13)assert.equal(await cdp.evaluate("document.querySelector('#calculator-total').textContent.trim()"),'0');
 await click('[data-board-n="20"][data-board-m="3"]');
 if(versionCode>=13){
  assert.equal(await cdp.evaluate("document.querySelector('#calculator-total').textContent.trim()"),'60');
  assert.equal(await cdp.evaluate("document.querySelector('#calculator-running-total').textContent.trim()"),'60');
 }
 if(versionCode>=24)assert.equal(await cdp.evaluate("document.querySelector('.calculator-sum').nextElementSibling.classList.contains('board-container')"),true,'The live total must be immediately above the dartboard.');
 await click('#calculator-done');await recordedScore(441);
 if(autoVisit)assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).history.length'),1,'Calculator Done must save the partial visit and advance in one undo action.');
 await click('#undo');await activeScore(501);await averageStats(0,0,0);
 if(autoVisit)assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.active'),0,'One undo must restore Player 1 as well as the score.');
 if(versionCode>=13){
  stage='live numeric calculator total';
  await click('#calculator');await click('#total-tab');
  if(versionCode>=24)assert.equal(await cdp.evaluate("document.querySelector('.calculator-number-total').nextElementSibling.classList.contains('total-keypad')"),true,'The entered total must be immediately above the number pad.');
  for(const [digit,total] of [[1,'1'],[0,'10'],[0,'100'],['⌫','10'],['C','0']]){
   await click(`[data-digit="${digit}"]`);
   assert.equal(await cdp.evaluate("document.querySelector('#total-display').textContent.trim()"),total);
   assert.equal(await cdp.evaluate("document.querySelector('#calculator-running-total').textContent.trim()"),total);
  }
  if(versionCode>=25){
   stage='adding calculator scores';
   const before=await cdp.evaluate('window.OcheGameStore.load()');
   for(const digit of [2,0,'+',1,9])await click(`[data-digit="${digit}"]`);
   assert.equal(await cdp.evaluate("document.querySelector('#total-display').textContent.trim()"),'39');
   assert.equal(await cdp.evaluate("document.querySelector('.calculator-number-equation').textContent.trim()"),'20 + 19 =');
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),before,'Addition must remain a draft until Done.');
   await click('#calculator-done');await recordedScore(462);
   await click('#undo');await activeScore(501);await averageStats(0,0,0);
   await click('#calculator');
  }
  await click('#close-calculator');await activeScore(501);
 }
 if(tapInput){
  stage='tap-to-cycle exact dart';
  assert.equal(await cdp.evaluate("document.querySelectorAll('#calculator svg').length"),1,'The calculator launcher must show a dartboard icon.');
  assert.equal(await cdp.evaluate("document.querySelectorAll('[data-mult]').length"),0,'Legacy multiplier controls must be removed.');
  await click('#hits-tab');
  if(versionCode>=24){
   assert.equal(await cdp.evaluate("document.querySelector('#hit-total').textContent.trim()"),'0');
   assert.equal(await cdp.evaluate("document.querySelector('.visit-total').nextElementSibling.classList.contains('hit-pad')"),true,'The turn total must be immediately above the hit buttons.');
  }
  const saved=await cdp.evaluate('window.OcheGameStore.load()');
  for(const label of ['20','D20','T20']){
   await click('[data-hit="20"]');await activeScore(501);
   assert.ok((await cdp.evaluate("document.querySelector('#pending-dart').textContent")).includes(label),'Repeated target taps must update the pending dart.');
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),saved,'Pending taps must not change the saved match.');
  }
  await click('#add-dart');await activeScore(441);await averageStats(0,60,1);
  if(versionCode>=24)assert.equal(await cdp.evaluate("document.querySelector('#hit-total').textContent.trim()"),'60');
  assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.darts.length'),1,'Triple entry must record one dart.');
  await click('#undo');await activeScore(501);await averageStats(0,0,0);
  if(versionCode>=24)assert.equal(await cdp.evaluate("document.querySelector('#hit-total').textContent.trim()"),'0');
  await click('#score-tab');
  assert.equal(await cdp.evaluate("document.querySelectorAll('[data-score-digit]').length"),versionCode>=26?13:12,'The regular number pad must be visible in the match.');
 }
 if(versionCode>=26){
  stage='main 501 calculator';
  const before=await cdp.evaluate('window.OcheGameStore.load()');
  for(const digit of [2,0,'+',1,9,'+',5])await click(`[data-score-digit="${digit}"]`);
  assert.equal(await cdp.evaluate("document.querySelector('#score-display').textContent.trim()"),'44');
  assert.equal(await cdp.evaluate("document.querySelector('.score-equation').textContent.trim()"),'20 + 19 + 5 =');
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),before,'Main-pad addition must remain a draft until Done.');
  await cdp.evaluate("document.querySelector('.score-entry').scrollIntoView({block:'center'})");
  await writeFile(`${reportPrefix}-main-calculator.png`,execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:8*1024*1024}));
  await click('#score-done');await recordedScore(457);
  await click('#undo');await activeScore(501);await averageStats(0,0,0);
 }
 stage='numeric score';await totalVisit(100);await recordedScore(401);
 if(await cdp.evaluate("typeof window.OcheGameStore?.load==='function'")){
  const persisted=await cdp.evaluate('JSON.parse(window.OcheGameStore.load())');
  assert.equal(persisted.game.players[autoVisit?0:persisted.game.active].score,401,'Numeric score must be committed before it is shown.');
 }
 // Kill/relaunch the native process, not only the document, and verify persisted state.
 console.log('Native dartboard, undo and numeric score passed.');
 stage='process-death persistence';closeWebView();android('shell','am','force-stop',packageName);launch();await connectWebView();await recordedScore(401);
 if(averages){
  await cdp.evaluate('window.scrollTo(0,0)');
  await writeFile(`${reportPrefix}-averages.png`,execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:8*1024*1024}));
 }
 if(Number(badging.match(/versionCode='(\d+)'/)?.[1])>=4){
  stage='Danish Android app language';
  closeWebView();android('shell','am','force-stop',packageName);
  android('shell','cmd','locale','set-app-locales',packageName,'--user','0','--locales','da');
  launch();await connectWebView();await recordedScore(401);
  assert.equal(await cdp.evaluate('document.documentElement.lang'),'da');
  assert.match(await cdp.evaluate('document.querySelector("#rules").textContent'),/Spilleregler/);
  assert.match(await cdp.evaluate('window.OcheLocale.language()'),/^da/);
  if(themedDialogs){
   const savedBeforeExit=await cdp.evaluate('window.OcheGameStore.load()');
   await openThemedExit('Luk Oche Club?');
   await cancelThemedDialog();
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedBeforeExit,'Cancelling exit must preserve the saved game.');
   // A second real Android Back dismisses the top app dialog without another popup.
   await openThemedExit('Luk Oche Club?');
   android('shell','input','keyevent','4');
   await until(()=>cdp.evaluate("!document.querySelector('dialog[open]')"),'Android Back did not dismiss the themed exit dialog.');
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedBeforeExit,'Dismissing exit with Back must preserve the saved game.');
  }else{
   // Older previews used an Android resource dialog rather than the app's own design.
   await prepareNativeBack();
   android('shell','input','keyevent','4');
   await until(()=>{
    android('shell','uiautomator','dump','/data/local/tmp/oche-window.xml');
    return android('shell','cat','/data/local/tmp/oche-window.xml').includes('Luk Oche Club?');
   },'Danish native exit dialog did not appear.');
   android('shell','input','keyevent','4');
  }
  stage='English Android app language';
  closeWebView();android('shell','am','force-stop',packageName);
  android('shell','cmd','locale','set-app-locales',packageName,'--user','0','--locales','en');
  launch();await connectWebView();await recordedScore(401);
  assert.equal(await cdp.evaluate('document.documentElement.lang'),'en');
  assert.match(await cdp.evaluate('document.querySelector("#rules").textContent'),/Rules/);
  if(themedDialogs){
   stage='English themed confirmations';
   const savedBeforeConfirmation=await cdp.evaluate('window.OcheGameStore.load()');
   await openThemedExit('Close Oche Club?');
   await cancelThemedDialog();
   await click('#leave');
   await until(()=>cdp.evaluate("Boolean(document.querySelector('.confirmation-dialog[open]'))"),'End game did not use a themed confirmation.');
   assert.match(await cdp.evaluate("document.querySelector('#confirm-title').textContent"),/End.*game/i);
   await cancelThemedDialog();
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedBeforeConfirmation,'Cancelling End game must preserve score, player and history.');
  }
  if(tapInput){
   stage='in-app language selection';
   const savedBeforeLanguage=await cdp.evaluate('window.OcheGameStore.load()');
   await click('#language');
   await cdp.evaluate("document.querySelector('#app-language').value='da'");
   await click('#save-language');
   await until(()=>cdp.evaluate("document.documentElement.lang==='da'&&document.querySelector('#language')?.textContent==='DA'"),'In-app Danish selection did not apply.');
   assert.equal(await cdp.evaluate('window.OcheLocale.preference()'),'da');
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedBeforeLanguage,'Language selection must preserve the saved game.');
   closeWebView();android('shell','am','force-stop',packageName);launch();await connectWebView();await recordedScore(401);
   assert.equal(await cdp.evaluate('document.documentElement.lang'),'da','Manual language must survive a process restart.');
   await click('#language');
   await cdp.evaluate("document.querySelector('#app-language').value='system'");
   await click('#save-language');
   await until(()=>cdp.evaluate("document.documentElement.lang==='en'&&document.querySelector('#language')?.textContent==='EN'"),'System language must restore the English Android app locale.');
   assert.equal(await cdp.evaluate('window.OcheLocale.preference()'),'system');
   await recordedScore(401);
  }
 }
 if(Number(badging.match(/versionCode='(\d+)'/)?.[1])>=6){
  stage='finished game session';
  // Complete the real 401 game: two 180 visits, then single 1 and double 20.
  async function passOpponent(){if(!autoVisit)await click('#next');if(tapInput)await click('#hits-tab');await click('[data-special="miss"]');await click(autoVisit?'#finish-turn':'#next');}
  for(const total of [180,180]){await passOpponent();await totalVisit(total);}
  await recordedScore(41,9);await passOpponent();
  if(autoVisit)assert.equal(await cdp.evaluate("document.querySelectorAll('.checkout-option').length"),3,'Double-out help must show three legal alternatives when at least three exist.');
  if(versionCode>=35){
   await click('#score-tab');
   for(const digit of [4,1])await click(`[data-score-digit="${digit}"]`);
   assert.deepEqual(await cdp.evaluate("[...document.querySelectorAll('#score-finish option')].map(option=>option.textContent)"),['Choose the finish','Double out','Bullseye (50)','Single, triple or outer bull (bust)']);
   await cdp.evaluate(`(()=>{
    for(const [id,value] of [['score-finish','double'],['score-darts','2']]){
     const select=document.getElementById(id);
     select.value=value;
     select.dispatchEvent(new Event('change',{bubbles:true}));
    }
   })()`);
   await click('#score-done');
   await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner'))"),'A numeric Double out must complete the 501 game.');
   assert.deepEqual(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).matches.at(-1).winningFinish'),{kind:'total',player:0,total:41,dartsUsed:2,finalHit:'double'});
   await click('#undo');await activeScore(41);
  }
  await hitDart(1);await hitDart(20,2);
  await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner #rematch')&&document.querySelector('#another-mode')&&document.querySelector('#end-session'))"),'Completed game did not offer all three session choices.');
  await averageStats(0,501,11);
  const completedX01=await cdp.evaluate('window.OcheGameStore.load()');
  await click('#another-mode');
  if(versionCode>=34){
   await waitForStarterDialog('Another mode must open the Bull chooser before showing the game picker.');
   assert.equal(await cdp.evaluate("document.querySelector('#continue-roster')"),null);
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),completedX01,'Choosing another mode must retain the completed result until the new game starts.');
   await click(`${openStarterDialog} ${playerTwoChoice}`);
   await until(()=>cdp.evaluate("document.querySelector('#next-starter-name')?.textContent==='Player 2 starts.'"),'The mode picker must show the chosen starter.');
  }
  await click('[data-mode="shanghai"]');
  const roster=()=>cdp.evaluate("[...document.querySelectorAll('[name=player]')].map(input=>input.value)");
  assert.deepEqual(await roster(),['Player 1','Player 2'],'Next mode must carry the named roster.');
  if(versionCode>=31&&versionCode<33){
   await cdp.evaluate('(()=>{const original=Math.random;Math.random=()=>{Math.random=original;return 0.9;};})()');
   await click('#shuffle-starter');
   assert.equal(await cdp.evaluate("document.querySelector('#shuffle-starter-result').textContent"),'Player 2 starts.');
  }
  if(versionCode===33)assert.equal(await cdp.evaluate("document.querySelector('#start-label').textContent"),'Choose starter');
  if(versionCode>=34)assert.equal(await cdp.evaluate("document.querySelector('#chosen-starter-result').textContent"),'Player 2 starts.');
  await click('.start-button');
  if(versionCode===33){
   await waitForStarterDialog('Choosing the starter in another mode must show the Bull chooser.');
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),completedX01,'Choosing another mode must retain the completed result until the new game starts.');
   await click(`${openStarterDialog} ${playerTwoChoice}`);
  }
  await activeScore(0);
  if(versionCode>=31){
   const nextGame=await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game');
   assert.equal(nextGame.mode,'shanghai');
   assert.equal(nextGame.starter,1,'The chosen starter in the new mode must be saved on disk.');
   assert.equal(nextGame.active,1,'The chosen starter in the new mode must throw first.');
   assert.deepEqual(nextGame.players.map(player=>player.name),['Player 1','Player 2']);
   assert.equal(await cdp.evaluate("document.querySelector('.active-player .player-name b').textContent"),'Player 2');
  }
  if(versionCode>=34){
   const inProgress=await cdp.evaluate('window.OcheGameStore.load()');
   await click('#leave');await click('#confirm-alternative');
   await waitForStarterDialog('End game must offer another mode with the same players and open the Bull chooser.');
   assert.equal(await cdp.evaluate("document.querySelectorAll('dialog[open]').length"),1);
   await click(`${openStarterDialog} ${playerTwoChoice}`);
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),inProgress,'Viewing modes must preserve an unfinished game until a new one starts.');
   await click('#back-result');await activeScore(0);
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),inProgress,'Returning from the mode picker must preserve the unfinished game.');
  }
  async function winShanghai(){
   for(const multiplier of [1,2,3])await hitDart(1,multiplier);
   await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner'))"),'Shanghai did not finish naturally.');
  }
  await winShanghai();
  const completedShanghai=await cdp.evaluate('window.OcheGameStore.load()');
  await click('#rematch');
  if(versionCode>=32){
   await waitForStarterDialog('Multiplayer rematch must show the Bull starter chooser.');
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),completedShanghai,'Opening the chooser must leave the result intact.');
   await prepareNativeBack();
   android('shell','input','keyevent','4');
   await until(()=>cdp.evaluate(`!document.querySelector(${JSON.stringify(starterDialog)})`),'Android Back must close the starter chooser.');
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),completedShanghai,'Closing the chooser must leave the result intact.');
   await click('#rematch');
   await waitForStarterDialog('The Bull starter chooser must reopen after Back.');
   await click(`${openStarterDialog} ${playerTwoChoice}`);
   const nextGame=await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game');
   assert.equal(nextGame.starter,1,'The closest player to Bull must be saved as starter.');
   assert.equal(nextGame.active,1,'The closest player to Bull must throw first.');
   assert.equal(await cdp.evaluate("document.querySelector('.active-player .player-name b').textContent"),'Player 2');
  }
  await activeScore(0);
  if(tapInput){
   assert.ok((await cdp.evaluate("document.querySelector('#pending-dart').textContent")).includes('—'),'Rematch must clear the pending dart.');
   assert.equal(await cdp.evaluate("document.querySelector('#add-dart').disabled"),true,'Rematch must require a new dart selection.');
  }else assert.equal(await cdp.evaluate("document.querySelector('[data-mult=\"1\"]').getAttribute('aria-pressed')"),'true','Rematch must reset dart input to Single.');
  assert.equal(await cdp.evaluate("document.querySelector('#undo').disabled"),true,'Rematch must clear undo history.');
  await winShanghai();await click('#end-session');
  assert.equal(await cdp.evaluate("document.querySelectorAll('.game-card').length"),12);
  if(versionCode>=23){
   const ended=await cdp.evaluate('JSON.parse(window.OcheGameStore.load())');
   assert.equal(ended.game,null,'End session must clear the active game.');assert.deepEqual(ended.history,[]);
   assert.deepEqual(ended.matches.map(match=>match.mode),['x01','shanghai','shanghai'],'Completed games must survive rematches and ending the session.');
   assert.deepEqual(ended.matches[0].winner,[0]);assert.deepEqual(ended.matches[0].players[0].scoringStats,{points:501,darts:11});
   stage='match history persistence';
   await click('#match-history');await until(()=>cdp.evaluate("document.querySelectorAll('.history-card').length===3"),'Completed results must appear in native match history.');
   await click('.history-card summary');assert.match(await cdp.evaluate("document.querySelector('.history-results').textContent"),/Player 1/);
   await click('#close-history');
   const archived=await cdp.evaluate('window.OcheGameStore.load()');await closeWebView();android('shell','am','force-stop',packageName);launch();await connectWebView();
   await until(()=>cdp.evaluate("document.querySelectorAll('.game-card').length===12"),'Home did not return after restarting with only match history.');
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),archived,'History must survive force-stop with no active game.');
   await click('#match-history');assert.equal(await cdp.evaluate("document.querySelectorAll('.history-card').length"),3);
   await click('#clear-history');await click('#confirm-cancel');assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),archived,'Cancelling history deletion must preserve results.');
   await click('#close-history');
  }else assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),'','End session must delete the saved roster and result.');
  await click('[data-mode="x01"]');
  assert.deepEqual(await roster(),['',''],'A new session must require names again.');
  console.log('Native named-session checks passed: real X01 finish, Shanghai rematch, same roster in another mode and session deletion.');
 }
 if(guidedVariants){
  stage='extended Around the World';
  await click('#back');await click('[data-mode="around"]');await click('#remove-player');await typePlayers(['Player 1']);await click('.start-button');
  const progress=()=>cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.players[0].progress');
  assert.equal(await cdp.evaluate("document.querySelectorAll('.match-score-strip .player-row').length"),1);
  const aroundSteps=versionCode>=18?[[1,3,4],[4,3,7],[7,3,10],[10,3,13],[13,3,16],[16,3,19],[19,3,22]]:[[1,3,4],[4,2,6],[6,3,9],[9,3,12],[12,3,15],[15,3,18],[18,3,21]];
  for(const[n,m,expected]of aroundSteps){
   await hitDart(n,m);assert.equal(await progress(),expected,'Doubles and triples must advance through the numeric route.');await click('#next');
  }
  if(versionCode<18){
   assert.match(await cdp.evaluate("document.querySelector('#turn-guide').textContent"),/Double/i);
   if(autoVisit){await click('[data-hit="double"]');await click('#add-dart');}else await hitDart(20,2);
   assert.equal(await progress(),22);await click('#next');
  }else{
   assert.equal(await progress(),22,'T19 must carry its skip past Double to Triple.');
  }
  assert.match(await cdp.evaluate("document.querySelector('#turn-guide').textContent"),/Triple/i);
  if(autoVisit){await click('[data-hit="triple"]');await click('#add-dart');}else await hitDart(20,3);
  assert.equal(await progress(),23);await click('#next');
  assert.match(await cdp.evaluate("document.querySelector('#turn-guide').textContent"),/Bull/i);
  await hitDart(25);await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner'))"),'Around must finish only after Double, Triple and Bull.');
  assert.equal(await progress(),24);
  if(versionCode>=18){
   await until(()=>cdp.evaluate("(()=>{const e=document.querySelector('.winner'),r=e?.getBoundingClientRect();return e&&r.top>=0&&r.bottom<=innerHeight&&document.activeElement===e;})()"),'The Around winner must be in view and focused after the final bull.');
   assert.match(await cdp.evaluate("document.querySelector('#winner-title').textContent"),/Player 1 wins/);
  }
  stage='extended Cricket targets';
  await click('#another-mode');await click('[data-mode="cricket"]');await click('.start-button');
  const rows=await cdp.evaluate("[...document.querySelectorAll('.cricket-scroll tbody tr>th')].map(row=>row.textContent.trim())");
  assert.equal(rows.length,9);assert.match(rows[6],/Double/i);assert.match(rows[7],/Triple/i);assert.match(rows[8],/Bull/i);
  if(versionCode>=21)assert.deepEqual(rows.slice(0,6),['15','16','17','18','19','20'],'Cricket numbers must appear in ascending order.');
  if(versionCode>=19){
   stage='Cricket scoreboard page scrolling';
   await prepareNativeBack();
   const before=await cdp.evaluate("(async()=>{const e=document.querySelector('.cricket-scroll');e.scrollTop=e.scrollHeight;e.scrollIntoView({block:'center'});await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));window.__ocheSwipe=null;document.addEventListener('touchstart',event=>{window.__ocheSwipe={onBoard:Boolean(event.target.closest('.cricket-scroll')),x:event.touches[0].clientX,y:event.touches[0].clientY};},{once:true,passive:true});return {page:scrollY,table:e.scrollTop,scale:devicePixelRatio};})()");
   if(versionCode>=20)assert.equal(await cdp.evaluate("(()=>{const e=document.querySelector('.cricket-scroll');return e.scrollHeight<=e.clientHeight;})()"),true,'All Cricket targets must be visible without internal vertical scrolling.');
   // Drive Android's touchscreen, including the WebView's native gesture handling.
   // Accessibility bounds are screen pixels and already include the system insets.
   android('shell','uiautomator','dump','/data/local/tmp/oche-window.xml');
   const xml=android('shell','cat','/data/local/tmp/oche-window.xml');
   const bull=[...xml.matchAll(/<node\b[^>]*>/g)].map(([node])=>{
    if(!/(?:text|content-desc)="Bull"/.test(node))return null;
    const bounds=node.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
    if(!bounds)return null;
    const [left,top,right,bottom]=bounds.slice(1).map(Number);
    return right>left&&bottom>top?{left,top,right,bottom}:null;
   }).find(Boolean);
   assert.ok(bull,'The final Bull row must be visible to the Android touchscreen test.');
   const x=Math.round((bull.left+bull.right)/2),y=Math.round((bull.top+bull.bottom)/2),endY=Math.max(1,Math.round(y-120*before.scale));
   lastGesture={before,bull,x,y,endY};
   android('shell','input','touchscreen','swipe',String(x),String(y),String(x),String(endY),'400');
   await until(()=>cdp.evaluate("Boolean(window.__ocheSwipe)"),'Android must deliver the swipe to the app.');
   assert.equal(await cdp.evaluate('window.__ocheSwipe.onBoard'),true,'The native swipe must start inside the scoreboard.');
   await until(()=>cdp.evaluate(`scrollY>${before.page}`),'Swiping up over the Cricket scoreboard must scroll down the page.');
   assert.equal(await cdp.evaluate("document.querySelector('.cricket-scroll').scrollTop"),before.table,'The target rows must stay in place while the page scrolls.');
   await pause(250);
   stage='extended Cricket targets';
  }
  await click('[data-hit="double"]');
  if(versionCode>=16){
   assert.equal(await cdp.evaluate("document.querySelectorAll('#category-number').length"),0,'Cricket ring marks must not ask for a number.');
   assert.equal(await cdp.evaluate("document.querySelector('#add-dart').disabled"),false,'A Double selection must be ready to add.');
   if(versionCode<20)assert.equal(await cdp.evaluate("(()=>{const e=document.querySelector('.cricket-scroll');e.scrollTop=e.scrollHeight;return e.scrollTop>0&&e.clientHeight<=300;})()"),true,'The earlier Cricket scoreboard must scroll in a bounded panel.');
  }else{
   assert.equal(await cdp.evaluate("document.querySelector('#add-dart').disabled"),true,'Category entry must require an actual numbered field.');
   await cdp.evaluate("(()=>{const select=document.querySelector('#category-number');select.value='20';select.dispatchEvent(new Event('change',{bubbles:true}));})()");
  }
  await click('#add-dart');
  const categoryState=await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game');
  assert.equal(categoryState.players[0].marks.double,1);assert.equal(categoryState.players[0].marks[20]||0,0,'A category hit must not also count toward its number.');
  await click('#undo');assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.players[0].marks.double||0'),0);
  if(versionCode>=16){
   await click('#calculator');
   await cdp.evaluate("(()=>{const e=document.querySelector('#calculator-credit');e.value='triple';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
   await click('#calculator-ring');await click('#calculator-done');
   assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.players[0].marks.triple'),1);
   assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.darts[0].n'),null);
   await click('#undo');
  }
  console.log('Native guided-variant checks passed: all scores on top, per-mode guidance, accelerated Around route and Double/Triple/Bull finish, nine Cricket targets and exclusive category credit.');
 }
 if(averages){
  stage='Count Up average';
  await click('#leave');await click('#confirm-accept');
  await click('[data-mode="countup"]');await click('#remove-player');await typePlayers(['Player 1']);await click('.start-button');
  await averageStats(0,0,0);await totalVisit(60);await averageStats(0,60,3);
  await click('#next');await totalVisit(120);await averageStats(0,180,6);
  await cdp.evaluate('window.scrollTo(0,0)');
  await writeFile(`${reportPrefix}-countup-average.png`,execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:8*1024*1024}));
 }
 if(versionCode>=22){
  stage='six-language Android support';
  const savedBeforeLanguages=await cdp.evaluate('window.OcheGameStore.load()');
  assert.equal(await cdp.evaluate("window.OcheLocale.setPreference('system')"),true);
  for(const {locale,language,rules,done,close} of [
   {locale:'de-DE',language:'de',rules:'Regeln',done:'Fertig',close:'Oche Club schließen?'},
   {locale:'es-MX',language:'es',rules:'Reglas',done:'Listo',close:'¿Cerrar Oche Club?'},
   {locale:'fr-CA',language:'fr',rules:'Règles',done:'Valider',close:'Fermer Oche Club ?'},
   {locale:'pt-BR',language:'pt-BR',rules:'Regras',done:'Concluir',close:'Fechar Oche Club?'}
  ]){
   stage='Android language '+language;
   closeWebView();android('shell','am','force-stop',packageName);
   android('shell','cmd','locale','set-app-locales',packageName,'--user','0','--locales',locale);
   launch();await connectWebView();
   await until(()=>cdp.evaluate(`document.documentElement.lang===${JSON.stringify(language)}&&Boolean(document.querySelector('.match'))`),'The app did not follow Android language '+language);
   assert.ok((await cdp.evaluate("document.querySelector('#rules').textContent")).includes(rules));
   assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedBeforeLanguages,'Changing Android language must preserve the complete match and names.');
   await averageStats(0,180,6);
   await click('#calculator');assert.ok((await cdp.evaluate("document.querySelector('#calculator-done').textContent")).includes(done));await click('#close-calculator');
   await openThemedExit(close);await cancelThemedDialog();
  }
  stage='native manual language override and restart';
  await click('#language');
  assert.deepEqual(await cdp.evaluate("[...document.querySelectorAll('#app-language option')].map(option=>option.value)"),['system','en','da','de','es','fr','pt-BR']);
  await cdp.evaluate("document.querySelector('#app-language').value='es'");await click('#save-language');
  await until(()=>cdp.evaluate("document.documentElement.lang==='es'&&Boolean(document.querySelector('.match'))"),'Manual Spanish did not override Android Portuguese.');
  closeWebView();android('shell','am','force-stop',packageName);launch();await connectWebView();
  assert.equal(await cdp.evaluate('document.documentElement.lang'),'es','The manual language must survive process death.');
  await click('#language');await cdp.evaluate("document.querySelector('#app-language').value='system'");await click('#save-language');
  await until(()=>cdp.evaluate("document.documentElement.lang==='pt-BR'&&Boolean(document.querySelector('.match'))"),'System language did not restore Portuguese.');
  closeWebView();android('shell','am','force-stop',packageName);android('shell','cmd','locale','set-app-locales',packageName,'--user','0','--locales','en');
  launch();await connectWebView();assert.equal(await cdp.evaluate('document.documentElement.lang'),'en');
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedBeforeLanguages);await averageStats(0,180,6);
  stage='emulator debugging transport recovery';
  const processBeforeRecovery=debugPid;
  android('forward','--remove',`tcp:${port}`);cdp.socket.close();
  await until(()=>cdp.evaluate("Boolean(document.querySelector('.match'))"),'The dropped emulator debugging transport was not restored.');
  assert.equal(debugPid,processBeforeRecovery,'Transport recovery must not restart the app.');
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedBeforeLanguages,'Transport recovery must preserve the entire game.');
  await averageStats(0,180,6);
  console.log('Native multilingual checks passed: German, Spanish, French and Brazilian Portuguese system locales, translated calculators/exits, manual override/restart, return to system, saved names/scores/averages preserved.');
 }
 const activities=android('shell','dumpsys','activity','activities');
 assert.ok(activities.split('\n').some(line=>/ResumedActivity/.test(line)&&line.includes(packageName)),'App is not the resumed Android activity.');
 const crashes=android('logcat','-d','-b','crash');
 await writeFile(`${reportPrefix}-crash-log.txt`,crashes);
 assert.ok(!crashes.includes(packageName),'Android recorded an app crash. See artifacts/android-crash-log.txt.');
 const screenshot=execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:8*1024*1024});
 await writeFile(`${reportPrefix}-native.png`,screenshot);
 if(themedDialogs){
  stage='confirmed app close and relaunch';
  const savedBeforeClose=await cdp.evaluate('window.OcheGameStore.load()');
  await openThemedExit('Close Oche Club?');
  await click('#confirm-accept',{closesPage:true});
  await until(()=>!android('shell','dumpsys','activity','activities').split('\n').some(line=>/ResumedActivity/.test(line)&&line.includes(packageName)),'Close app did not finish its Android Activity.');
  closeWebView();launch();await connectWebView();
  await until(()=>cdp.evaluate(`window.OcheGameStore.load()===${JSON.stringify(savedBeforeClose)}`),'Saved game changed after a confirmed close and relaunch.');
  await until(()=>cdp.evaluate("Boolean(document.querySelector('.match'))&&!document.querySelector('dialog[open]')"),'Relaunch did not restore the saved match without a popup.');
  await averageStats(0,180,6);
  console.log('Native themed-dialog checks passed: English/Danish exit, Cancel, Android Back dismissal, End game cancellation, confirmed Activity close and saved-game relaunch.');
 }

 if(versionCode>=27){
  stage='Cricket history after an opponent penalty';
  const baseline=await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).matches.length');
  await click('#leave');await click('#confirm-accept');await click('[data-mode="cutthroat"]');
  await click('#add-player');await typePlayers(['Alex','Bo','Casey']);await click('.start-button');
  assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.options.cricketVariant'),'extended');
  const turns=[[[15,3],[16,3],[17,3]],[[20,3],[20,1]],[[15,3]],[[18,3],[19,3],[20,3]],[],[],[['double',2],['double',2],['double',2]],[],[],[['triple',3],['triple',3],['triple',3]],[],[],[[25,2],[25,1]],[],[[15,3]]];
  for(let turn=0;turn<turns.length;turn++){
   const last=turn===turns.length-1;
   if(last){
    const before=await cdp.evaluate('JSON.parse(window.OcheGameStore.load())');
    assert.equal(before.game.active,2);assert.equal(before.game.winner,null);
    assert.deepEqual(before.game.players.map(player=>player.score),[20,0,20]);assert.equal(before.matches.length,baseline);
   }
   for(const [n,m] of turns[turn]){
    if(typeof n==='string'){await click(`[data-hit="${n}"]`);await click('#add-dart');}
    else await hitDart(n,m);
   }
   if(!last)await click('#next');
  }
  await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner'))"),'An opponent penalty must finish Cut-throat Cricket.');
  const completed=await cdp.evaluate('JSON.parse(window.OcheGameStore.load())');
  assert.equal(completed.game.active,2);assert.deepEqual(completed.game.winner,[0]);
  assert.equal(completed.matches.length,baseline+1);assert.equal(completed.matches.at(-1).mode,'cutthroat');
  assert.deepEqual(completed.matches.at(-1).winner,[0]);assert.deepEqual(completed.matches.at(-1).players.map(player=>player.score),[20,45,20]);
  if(versionCode>=28){
   assert.deepEqual(completed.matches.at(-1).players[0].hitStats,{hits:14,darts:15});
   assert.equal(await cdp.evaluate("document.querySelector('[data-hit-average-player=\"0\"]').textContent"),'2.80');
  }
  await click('#end-session');const ended=await cdp.evaluate('window.OcheGameStore.load()');
  assert.equal(JSON.parse(ended).game,null);assert.equal(JSON.parse(ended).matches.length,baseline+1);
  closeWebView();android('shell','am','force-stop',packageName);launch();await connectWebView();
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),ended,'Cricket history must survive ending the session and a process stop.');
  await click('#match-history');
  assert.equal(await cdp.evaluate("document.querySelector('.history-card').dataset.matchId"),completed.game.matchId);
  assert.match(await cdp.evaluate("document.querySelector('.history-winner').textContent"),/Alex wins/);
  if(versionCode>=28){await click('.history-card summary');assert.match(await cdp.evaluate("document.querySelector('.history-results').textContent"),/Hits \/ turn[\s\S]*2\.80/);}
  await writeFile(`${reportPrefix}-cricket-history.png`,execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:8*1024*1024}));
  await click('#close-history');assert.ok(!android('logcat','-d','-b','crash').includes(packageName),'Android recorded a crash during the Cricket history checks.');
  console.log('Native Cricket history passed: natural three-player opponent-penalty win, correct winner/scores, session ending and process-death persistence.');
 }

 if(versionCode>=28){
  stage='Halve-it Bullseye scoring';
  await click('[data-mode="halve"]');await click('#remove-player');await typePlayers(['Alex']);await click('.start-button');
  assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.options.bullseyeOnTriple'),true);
  for(let round=1;round<=9;round++){
   assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.round'),round);
   if([3,6,9].includes(round)){
    assert.equal(await cdp.evaluate("Boolean(document.querySelector('[data-hit=\"25\"]')&&document.querySelector('[data-hit=\"bullseye\"]'))"),true,'Bull and Bullseye must be available on Double and Triple.');
    if(round===3){
     await click('#calculator');
     assert.equal(await cdp.evaluate("document.querySelector('.calculator-bulls').nextElementSibling.classList.contains('board-container')"),true);
     await click('#calculator-bullseye');await click('#calculator-done');
     if(versionCode>=36){
      const savedVisit=await cdp.evaluate('window.OcheGameStore.load()');
      await click('#calculator');await click('#calculator-done');
      await until(()=>cdp.evaluate("!document.querySelector('.calculator-dialog[open]')"),'Confirming existing darts must close the calculator.');
      assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),savedVisit,'Confirming existing darts must not write an Undo entry.');
     }
    }else if(versionCode>=36&&round===9){
     await click('[data-hit="25"]');await click('[data-hit="25"]');await click('#add-dart');
     assert.deepEqual(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.darts[0]'),{n:25,m:1},'Repeated Bull 25 taps must stay Bull 25.');
    }else{await click('[data-hit="bullseye"]');await click('#add-dart');}
   }
   await click('#next');
   if(round===3)assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.players[0].score'),60,'Double Bull must add 50, not halve 10.');
   if(round===6)assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.players[0].score'),65,'The Triple house rule must add 50, not halve 15.');
  }
  await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner'))"),'Halve-it did not finish after Bull.');
  assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.players[0].score'),versionCode>=36?41:66);
  assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).matches.at(-1).options.bullseyeOnTriple'),true);
  await click('#end-session');
  stage='Cricket successful-dart averages';
  await click('[data-mode="cricket"]');await typePlayers(['Alex','Bo']);await click('.start-button');
  async function hitAvg(index,value){assert.equal(await cdp.evaluate(`document.querySelector('[data-hit-average-player="${index}"]').textContent`),value);}
  await hitAvg(0,'—');await hitDart(20,3);await click('[data-special="miss"]');await click('[data-special="miss"]');await hitAvg(0,'1.00');await click('#next');
  await hitDart(15);await hitDart(16,2);await hitDart(25);await hitAvg(1,'3.00');await click('#next');
  await hitDart(19,3);await hitDart(18,2);await hitDart(25,2);await hitAvg(0,'2.00');await hitAvg(1,'3.00');
  const persisted=await cdp.evaluate('window.OcheGameStore.load()');
  assert.deepEqual(JSON.parse(persisted).game.players[0].hitStats,{hits:4,darts:6});
  closeWebView();android('shell','am','force-stop',packageName);launch();await connectWebView();
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),persisted);await hitAvg(0,'2.00');await hitAvg(1,'3.00');
  await cdp.evaluate('window.scrollTo(0,0)');
  await writeFile(`${reportPrefix}-cricket-hit-averages.png`,execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:8*1024*1024}));
  assert.ok(!android('logcat','-d','-b','crash').includes(packageName),'Android recorded a crash during Bull/hit-average checks.');
  console.log('Native Halve-it and hit averages passed: Double/Triple Bullseye, both Bull options, 1/2/3 successful target darts, weighted player-specific counters and process-death persistence.');
 }

 if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,`\nAndroid API ${api}: exact APK installation, same-key reinstall, real scoring and process-death persistence passed. For versionCode 4+, English/Danish Android app language passed; versions 4–9 also check the former native exit dialog. For versionCode 6+, named-player entry, rematch, cross-mode roster reuse and session ending passed. For versionCode 7+, the visible regular keypad, atomic repeated-tap triple entry and durable in-app language selection also passed. For versionCode 8+, top scores, mode guidance, accelerated Around with Double/Triple/Bull stages and extended Cricket category credit also passed. For versionCode 9+, calculator and numeric Done advance once, one undo restores the pre-calculator turn, the next player persists across process death and language changes, checkout help shows three legal alternatives, and the Around Double/Triple buttons complete their stages. For versionCode 10+, English/Danish themed exit dialogs, Cancel, Back dismissal, End game cancellation and confirmed Close app/relaunch preserve the saved match. For versionCode 11+, dark app/scoring surfaces, per-player X01/Count Up three-dart averages, exact hits, numeric visits, undo, process-death recovery, English/Danish formatting and close/relaunch persistence also passed. For versionCode 27+, a natural three-player Cut-throat game detects an opponent-turn winner and retains the result after session ending and process death. For versionCode 28+, Bullseye scores on Halve-it Double/Triple house rounds, and player-specific Cricket successful-dart averages survive process death and remain in match history.\n`);
 if(versionCode>=29){
  stage='Cricket second-player first-to-close win';
  await click('#leave');await click('#confirm-accept');
  const baseline=await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).matches.length');
  await click('[data-mode="cricket"]');await typePlayers(['Alex','Bo']);
  assert.equal(await cdp.evaluate("document.querySelector('#cricket-win-rule').value"),'close');
  await click('.start-button');
  const route=[[15,3],[16,3],[17,3],[18,3],[19,3],[20,3],['double',2],['double',2],['double',2],['triple',3],['triple',3],['triple',3],[25,2],[25,1]];
  for(let dart=0;dart<route.length;dart+=3){
   assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.active'),0);
   if(dart===0){await hitDart(20,3);await hitDart(20);}
   await click('#next');assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.active'),1);
   const last=dart+3>=route.length;
   if(last){
    await click('#calculator');await click('#calculator-bullseye');await click('#calculator-bull');
    assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.winner'),null,'A calculator draft must not prematurely save the result.');
    await click('#calculator-done');
   }else{
    for(const [n,m] of route.slice(dart,dart+3)){
     if(typeof n==='string'){await click(`[data-hit="${n}"]`);await click('#add-dart');}
     else await hitDart(n,m);
    }
    await click('#next');
   }
  }
  await until(()=>cdp.evaluate("Boolean(document.querySelector('.winner'))"),'Player 2 must win immediately after closing all rows.');
  const completed=await cdp.evaluate('JSON.parse(window.OcheGameStore.load())');
  assert.equal(completed.game.active,1);assert.deepEqual(completed.game.winner,[1]);
  assert.deepEqual(completed.game.players.map(player=>player.score),[20,0]);
  assert.equal(completed.matches.length,baseline+1);assert.deepEqual(completed.matches.at(-1).winner,[1]);
  assert.equal(completed.matches.at(-1).options.cricketWin,'close');
  assert.match(await cdp.evaluate("document.querySelector('#winner-title').textContent"),/Bo wins/);
  await writeFile(`${reportPrefix}-cricket-second-player.png`,execFileSync(adb,['-s',serial,'exec-out','screencap','-p'],{timeout:15000,maxBuffer:8*1024*1024}));
  await click('#undo');assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).matches.length'),baseline);
  await click('#calculator');await click('#calculator-bullseye');await click('#calculator-bull');await click('#calculator-done');
  assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).matches.at(-1).id'),completed.game.matchId);
  await click('#rematch');
  if(versionCode>=32){
   await waitForStarterDialog('Cricket rematch must show the starter chooser.');
   await click(`${openStarterDialog} ${versionCode>=33?'#starter-player-order':'#rematch-player-order'}`);
  }
  assert.equal(await cdp.evaluate('JSON.parse(window.OcheGameStore.load()).game.options.cricketWin'),'close');
  await click('#leave');await click('#confirm-accept');
  const ended=await cdp.evaluate('window.OcheGameStore.load()');
  closeWebView();android('shell','am','force-stop',packageName);launch();await connectWebView();
  assert.equal(await cdp.evaluate('window.OcheGameStore.load()'),ended);
  await click('#match-history');assert.match(await cdp.evaluate("document.querySelector('.history-winner').textContent"),/Bo wins/);
  assert.match(await cdp.evaluate("document.querySelector('.history-variant').textContent"),/First to close/);await click('#close-history');
  assert.ok(!android('logcat','-d','-b','crash').includes(packageName),'Android recorded a crash during the second-player win checks.');
  console.log('Native Cricket second-player win passed: real two-player game, first closure wins despite a lower score, calculator completion, correct history, Undo/replay, rematch rule and process-death persistence.');
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,'\nVersionCode 29: player 2 wins a complete first-to-close Cricket match despite a lower point total, with calculator completion, correct history, Undo/replay, rematch rules and process-death persistence.\n');
 }
 if(versionCode>=38){
  stage='solo play against the bot';
  await click('[data-mode="countup"]');await click('#play-bot');await typePlayers(['Alex']);
  assert.equal(await cdp.evaluate("document.querySelectorAll('[name=player]:enabled').length"),1);
  if(versionCode>=39){
   assert.equal(await cdp.evaluate("document.querySelector('#bot-difficulty :checked').value"),'medium');
   await click('#bot-difficulty input[value="expert"]');
  }
  await click('.start-button');await hitDart(20);
  const before=await cdp.evaluate('JSON.parse(window.OcheGameStore.load())');
  await click('#next');
  await until(()=>cdp.evaluate("Boolean(document.querySelector('#bot-last-visit'))"),'The app must play and show the bot\'s turn automatically.');
  const completed=await cdp.evaluate('JSON.parse(window.OcheGameStore.load())');
  assert.equal(completed.game.vsBot,true);
  if(versionCode>=39)assert.equal(completed.game.botDifficulty,'expert');
  assert.equal(completed.game.active,0);
  assert.equal(completed.game.players[0].score,20);
  assert.equal(completed.game.lastBotVisit.darts.length,3);
  const botScore=completed.game.lastBotVisit.darts.reduce((total,dart)=>total+dart.n*dart.m,0);
  assert.equal(completed.game.players[1].score,botScore);
  assert.equal(completed.history.length,before.history.length+1);
  closeWebView();android('shell','am','force-stop',packageName);launch();await connectWebView();
  assert.deepEqual(await cdp.evaluate('JSON.parse(window.OcheGameStore.load())'),completed);
  await click('#undo');
  assert.deepEqual(await cdp.evaluate('JSON.parse(window.OcheGameStore.load())'),before);
  if(versionCode>=39){
   assert.match(await cdp.evaluate("document.querySelector('.bot-level').textContent"),/Expert/);
   console.log('Native bot difficulty passed with Expert selected, restored and kept through Undo.');
  }
  console.log('Native bot play passed: one human name, automated visit with three real darts, return to the human, process-death persistence and Undo.');
 }
 console.log('Native Android smoke passed: install, same-key reinstall, launch, 12-game UI, dartboard Done, undo, numeric score, repeated-tap exact dart entry and process-death persistence.');
}catch(error){
 let web;
 if(cdp){try{web=await cdp.evaluate("({url:location.href,cards:document.querySelectorAll('.game-card').length,player:document.querySelector('.active-player')?.innerText,dialog:document.querySelector('dialog[open]')?.innerText,darts:[...document.querySelectorAll('.dart-slot')].map(e=>e.innerText),scroll:{page:scrollY,table:document.querySelector('.cricket-scroll')?.scrollTop,behavior:document.querySelector('.cricket-scroll')&&getComputedStyle(document.querySelector('.cricket-scroll')).overscrollBehavior,swipe:window.__ocheSwipe},body:document.body.innerText.slice(0,1800)})");}catch{}}
 let native;
 try{
  native={
   activities:android('shell','dumpsys','activity','activities').split('\n').filter(line=>/ResumedActivity|mFocusedApp/.test(line)),
   focus:android('shell','dumpsys','window').split('\n').filter(line=>/mCurrentFocus|mFocusedApp|mShowingLockscreen/.test(line)),
   power:android('shell','dumpsys','power').split('\n').filter(line=>/mWakefulness=|mStayOn=|mScreenOffTimeoutSetting=|Display Power:/.test(line))
  };
 }catch{}
 const detail=JSON.stringify({api,stage,error:error.message,lastClick,lastGesture,native,web});
 console.error('::error title=Native Android diagnostic::'+detail.slice(0,5000).replaceAll('%','%25').replaceAll('\r','%0D').replaceAll('\n','%0A'));
 if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,'\n## Native Android diagnostic\n\n    '+detail.replaceAll('\n','\n    ')+'\n');
 try{await writeFile(`${reportPrefix}-failure-logcat.txt`,android('logcat','-d','-t','1000'));}catch{}
 try{
  android('shell','uiautomator','dump','/data/local/tmp/oche-window.xml');
  await writeFile(`${reportPrefix}-failure-window.txt`,android('shell','cat','/data/local/tmp/oche-window.xml'));
 }catch{}
 try{await writeFile(`${reportPrefix}-failure-focus-ime.txt`,android('shell','dumpsys','window')+'\n'+android('shell','dumpsys','input_method'));}catch{}
 throw error;
}finally{closeWebView();}
