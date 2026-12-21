import {t,LANGUAGE,LANGUAGES,languagePreference,saveLanguagePreference} from './i18n.js';
import {guidance} from './guidance.js';
import {createGameStorage} from './storage.js';
import {matchId,prepareMatchState} from './match-history.js';
import {MAX_UNDO,readSavedState} from './state-validation.js';
import {BOT_NAME,BOT_DIFFICULTIES,DEFAULT_BOT_DIFFICULTY,botDifficulty,isBotTurn,playBotTurn} from './bot.js';
import {MODES,createGame,throwDart,endTurn,completeVisit,throwAroundRing,scoreAverage,hitAverage,target,dartLabel,checkout,checkoutOptions,recordTotal,bustTurn,points,gameMessage,isBust,cricketTargets,targetLabel,isExtendedCricket,isExtendedAround,isClosingCricket} from './engine.js';
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gameStorage=createGameStorage({nativeStore:window.OcheGameStore,webStore:{getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value),removeItem:key=>localStorage.removeItem(key)}});
let screen='home';
let game=null,history=[],matches=[],selected='x01',filter=t("All"),storageWarning='',showRules=false,continuingGroup=null;
let inputMethod='total',entry={digits:'',addends:[],finish:'',dartsUsed:3,error:'',pending:null};
let botTimer,pendingBotVisit=null;
function resetEntry(){entry={digits:'',addends:[],finish:'',dartsUsed:3,error:'',pending:null};}
function restoreGame(state){if(state?.options){if(state.mode==='halve'&&state.winner===null&&state.options.bullseyeOnTriple===undefined)state.options.bullseyeOnTriple=true;if(state.mode==='cricket'&&!state.options.cricketWin)state.options.cricketWin='points';if(state.mode==='around'&&!state.options.aroundVariant)state.options.aroundVariant='classic';if(['cricket','cutthroat'].includes(state.mode)&&!state.options.cricketVariant)state.options.cricketVariant='classic';}return state;}
try{
 const saved=readSavedState(gameStorage.read());
 matches=saved.matches;game=restoreGame(saved.game);history=saved.history.map(restoreGame);
 if(saved.damaged)storageWarning=t('Some saved game data could not be recovered.');
}catch{storageWarning=t("Your saved game could not be loaded.");}
function newMatch(mode,names,options,starter,difficulty){return {...createGame(mode,names,options,starter),matchId:matchId(),historyRecorded:false,...(difficulty?{vsBot:true,botDifficulty:difficulty}:{})};}
function commitState(nextGame,nextHistory,nextMatches=matches,archiveOptions){
 const changed=nextGame!==game||nextHistory!==history;
 const prepared=prepareMatchState(nextMatches,game,nextGame,archiveOptions);
 try{gameStorage.write(prepared.game||prepared.matches.length?JSON.stringify({version:1,game:prepared.game,history:nextHistory,matches:prepared.matches}):null);}
 catch{storageWarning=t('Your change could not be saved. Please try again.');return false;}
 game=prepared.game;matches=prepared.matches;history=nextHistory;
 if(changed){resetEntry();pendingBotVisit=null;}
 if(!game)continuingGroup=null;
 storageWarning='';return true;
}
function matchesLeavingGame(){
 if(!game?.winner||game.historyRecorded)return matches;
 return prepareMatchState(matches,game,game,{imported:true}).matches;
}
function startMatch(mode,names,options,starter,error,difficulty){
 try{
  if(!commitState(newMatch(mode,names,options,starter,difficulty),[],matchesLeavingGame())){
   error.textContent=storageWarning;
   return false;
  }
 }catch(err){
  error.textContent=err.message;
  return false;
 }
 continuingGroup=null;
 inputMethod='total';
 render();
 window.scrollTo(0,0);
}
function header(){return `<header><a class="brand" href="./index.html" aria-label="${t("Oche Club home")}"><span class="brandmark">${boardIcon()}</span> OCHE<span class="light">CLUB</span><span class="dot"></span></a><div class="header-right"><span class="online"></span> ${t("READY FOR THE NEXT THROW")} <button class="text-button" id="rules">${t("Rules")} <span>→</span></button><button class="history-button" id="match-history" aria-label="${t('Match history')}" title="${t('Match history')}"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.6 7M3 5v6h6m3-5v6l4 2"/></svg><span>${t('Match history')}</span></button><button class="text-button" id="about">${t("About")}</button><button class="language-button" id="language" aria-label="${t("App language")}" title="${t("App language")}">${LANGUAGES.find(language=>language.code===LANGUAGE).badge}</button></div></header>`;}
function shell(body){app.innerHTML=header()+body+`<footer><span>OCHE CLUB / EST. 2026</span><span>${t("Good company. Sharp darts.")}</span><span>${t("MADE FOR GAME NIGHT")} →</span></footer>${storageWarning?`<p role="status" class="storage-warning">${esc(storageWarning)}</p>`:''}`;$('#rules').onclick=()=>{showRules=true;rules();};$('#about').onclick=about;$('#match-history').onclick=matchHistory;$('#language').onclick=languageSettings;}
function landing(){screen='home';shell(`<main>${continuingGroup?continueBanner():`<section class="hero"><div><p class="eyebrow"><span></span> ${t("YOUR DIGITAL DARTS PARTNER")}</p><h1>${t("One throw.")}<br>${t("Every possibility")}<span class="lime">.</span></h1><p class="hero-description">${t("From the first 501 to the night’s last bullseye.")}<br>${t("Pick your game. Gather your friends. We’ll keep score.")}</p><div class="hero-stats"><span><strong>12</strong> ${t("games & variants")}</span><span><strong>1–8</strong> ${t("players")}</span><span><strong>0</strong> ${t("scoring mistakes")}</span></div></div><div class="board-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="board"><div class="board-label">20</div><div class="board-rings"></div><div class="bull"></div><div class="dart">➶</div></div><span class="float-label">${t('TRIPLE 20')} <b>+60</b></span><span class="art-caption">${t('PRECISION MEETS GOOD TIMES.')}</span></div></section>`}<section class="games-section"><div class="section-heading"><div><p class="eyebrow">${t("FIND YOUR FAVOURITE")}</p><h2>${t("What are we playing?")}</h2></div><div class="filters" role="group" aria-label="${t("Filter games")}">${[t("All"),t("Classics"),t("Precision"),t("Party games")].map(f=>`<button data-filter="${f}" class="${filter===f?'chosen':''}">${f}</button>`).join('')}</div></div><div class="game-grid">${MODES.filter(m=>filter===t("All")||(filter===t("Classics")?['x01','cricket','cutthroat','countup']:filter===t("Precision")?['around','clock','shanghai','halve','golf']:['killer','elimination','baseball']).includes(m.id)).map((m,i)=>`<article class="game-card ${m.id==='x01'?'featured':''}"><button class="card-select" data-mode="${m.id}"><div class="card-top"><span class="game-icon">${modeIcon(m.id)}</span><span class="tag">${m.tag}</span></div><div><h3>${m.name}</h3><p>${m.description}</p></div><div class="card-bottom"><span>${['killer','elimination','cutthroat'].includes(m.id)?'2–8':'1–8'} ${t("PLAYERS")}</span><span class="arrow">→</span></div></button><button class="card-info" data-rules="${m.id}" aria-label="${t("Rules for")} ${m.name}" title="${t("Rules for")} ${m.name}"><span aria-hidden="true">i</span></button></article>`).join('')}</div><div class="bottom-note"><span class="game-icon">${modeIcon('around')}</span><div><b>${t("The rules are always close.")}</b><p>${t("Every game has a short guide so everyone can join in. We use the variants described in each guide.")}</p></div></div></section></main>`);
 document.querySelectorAll('[data-rules]').forEach(b=>b.onclick=()=>rules(b.dataset.rules));document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{selected=b.dataset.mode;setup();});document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;landing();});if(continuingGroup){$('#back-result').onclick=returnToMatch;const end=$('#end-roster');if(end)end.onclick=endSession;}if(showRules)rules();}
function playerField(index,name=''){
 return `<label>${t('PLAYER')} ${index+1}<input name="player" minlength="1" maxlength="24" pattern=".*\\S.*" title="${t('Enter at least one non-space character.')}" placeholder="${index===0?t('Your name'):t('Player’s name')}" value="${esc(name)}" required></label>`;
}
function playerLabel(name,index){return `${t('PLAYER')} ${index+1} · ${name}`;}
function starterMessage(names,index){
 if(index===null)return '';
 const name=names[index];
 const player=names.filter(other=>other===name).length>1?playerLabel(name,index):name;
 return t('{player} starts.',{player});
}
const difficultyLabels={easy:t('Easy'),medium:t('Medium'),hard:t('Hard'),expert:t('Expert')};
function difficultyPicker(selected){
 return `<fieldset id="bot-difficulty" hidden disabled>
  <legend>${t('Bot difficulty')}</legend>
  <div class="bot-levels">${BOT_DIFFICULTIES.map(level=>`<label>
   <input type="radio" name="difficulty" value="${level}" ${level===selected?'checked':''}>
   <span>${difficultyLabels[level]}</span>
  </label>`).join('')}</div>
 </fieldset>`;
}
function setup(){
 screen='setup';const mode=MODES.find(m=>m.id===selected);
 const difficulty=continuingGroup?.botDifficulty;
 const names=difficulty?[continuingGroup.names[0],'']:continuingGroup?.names??['',''];
 const rosterHint=continuingGroup?t('Your players are ready. You can edit their names before starting.'):t('Enter a name for every player (at least one non-space character).');
 const starterControl=continuingGroup?`<div class="setup-starter" hidden><button type="button" class="secondary" id="choose-bull-starter" aria-haspopup="dialog">${t('Closest to Bull starts')}</button><p id="chosen-starter-result" role="status"></p></div>`:'';
 const shuffleControl=`<div class="setup-starter" hidden><button type="button" class="secondary" id="shuffle-starter" disabled>${t('Shuffle starter')}</button><p id="shuffle-starter-result" role="status"></p></div>`;
 shell(`<main class="setup"><button class="text-button back" id="back">← ${t('All games')}</button><p class="eyebrow">${t('GET READY FOR YOUR FIRST DART')}</p><h1>${mode.name}<span class="lime">.</span></h1><div class="setup-columns"><form id="setup-form" class="panel"><h2>${t('Who’s playing?')}</h2><label class="bot-option"><input type="checkbox" id="play-bot" ${difficulty?'checked':''}><span>${t('Play against the bot')}</span></label>
 ${difficultyPicker(difficulty??DEFAULT_BOT_DIFFICULTY)}
 <p class="muted" id="roster-hint">${rosterHint}</p>${starterControl}<div id="players">${names.map((name,index)=>playerField(index,name)).join('')}</div><button type="button" class="secondary" id="add-player">＋ ${t('Add player')}</button><button type="button" class="text-button" id="remove-player">${t('Remove last')}</button>${shuffleControl}${selected==='x01'?`<div class="options"><label>${t('STARTING SCORE')}<select id="start">${[301,501,701,1001].map(n=>`<option ${n===501?'selected':''}>${n}</option>`).join('')}</select></label><label>${t('FINISH')}<select id="out"><option value="double">${t('Double out')}</option><option value="straight">${t('Straight out')}</option></select></label></div>`:''}${selected==='around'?`<label class="variant-option">${t('RULE VARIANT')}<select id="around-variant"><option value="extended">${t('Extended: skips, Double, Triple, Bull')}</option><option value="classic">${t('Classic: 1–20, then Bull')}</option></select></label>`:''}${selected==='halve'?`<label class="variant-option">${t('RULE VARIANT')}<select id="halve-variant"><option value="house">${t('House: Bullseye also scores on Triple')}</option><option value="standard">${t('Standard: numbered triples only')}</option></select></label>`:''}${['cricket','cutthroat'].includes(selected)?`<label class="variant-option">${t('RULE VARIANT')}<select id="cricket-variant"><option value="extended">${t('Extended: numbers, Double, Triple, Bull')}</option><option value="classic">${t('Classic: numbers and Bull')}</option></select></label>`:''}${selected==='cricket'?`<label class="variant-option">${t('WIN CONDITION')}<select id="cricket-win-rule"><option value="close">${t('First to close')}</option><option value="points">${t('Scored Cricket')}</option></select></label><p class="input-hint">${t('First to close every row wins immediately. Points do not decide the winner.')} ${t('Scored Cricket also requires the highest or tied score.')}</p>`:''}${['killer','elimination','cutthroat'].includes(selected)?`<p class="input-hint" id="minimum-roster-hint">${t('This mode needs at least two players. Add another player to continue.')}</p>`:''}<p id="form-error" role="alert"></p><button class="primary start-button"><span id="start-label">${t('Start game')}</span> <span aria-hidden="true">→</span></button></form><aside class="panel rules-panel"><span class="game-icon">${modeIcon(mode.id)}</span><h2>${t('How to play')}</h2><p>${mode.rules}</p><p class="muted">${t('Your game saves automatically on this device. No account needed.')}</p></aside></div></main>`);
 $('#back').onclick=landing;
 const players=$('#players'),startButton=$('.start-button'),startLabel=$('#start-label');
 const botOption=$('#play-bot'),levels=$('#bot-difficulty'),addPlayer=$('#add-player'),removePlayer=$('#remove-player');
 const shuffle=$('#shuffle-starter'),shuffleResult=$('#shuffle-starter-result');
 const pickStarter=$('#choose-bull-starter'),chosenResult=$('#chosen-starter-result');
 const fields=()=>Array.from(players.querySelectorAll('[name=player]'));
 const readNames=()=>{
  const roster=fields().filter(field=>!field.disabled).map(field=>field.value.trim());
  if(botOption.checked)roster.push(BOT_NAME);
  return roster;
 };
 const canChooseBull=()=>Boolean(pickStarter&&!botOption.checked&&fields().length>1);
 let chosenStarter=continuingGroup?.starter??null,shuffledStarter=null;
 function updateOpponent(){
  const vsBot=botOption.checked;
  levels.hidden=levels.disabled=!vsBot;
  for(const field of fields().slice(1)){
   field.disabled=vsBot;
   field.parentElement.hidden=vsBot;
  }
  addPlayer.hidden=vsBot;
  removePlayer.hidden=vsBot;
  const minimumRoster=$('#minimum-roster-hint');
  if(minimumRoster)minimumRoster.hidden=vsBot;
  $('#roster-hint').hidden=vsBot;
 }
 function updateStarterControls(){
  const names=readNames();
  const multiplayer=names.length>1;
  const invalid=!multiplayer||fields().some(field=>!field.validity.valid);
  shuffle.parentElement.hidden=!multiplayer;
  shuffle.disabled=invalid;
  shuffleResult.textContent=starterMessage(names,shuffledStarter);
  if(pickStarter){
   pickStarter.parentElement.hidden=!canChooseBull();
   pickStarter.disabled=invalid;
   chosenResult.textContent=starterMessage(names,chosenStarter);
  }
  const needsChoice=canChooseBull()&&chosenStarter===null;
  startLabel.textContent=t(needsChoice?'Choose starter':'Start game');
  if(needsChoice)startButton.setAttribute('aria-haspopup','dialog');
  else startButton.removeAttribute('aria-haspopup');
 }
 function resetStarter(){chosenStarter=null;shuffledStarter=null;updateStarterControls();}
 botOption.onchange=()=>{updateOpponent();resetStarter();};
 shuffle.onclick=()=>{
  chosenStarter=null;
  shuffledStarter=Math.floor(Math.random()*readNames().length);
  updateStarterControls();
 };
 if(pickStarter)pickStarter.onclick=()=>showStarterChooser(readNames(),starter=>{
  chosenStarter=starter;
  shuffledStarter=null;
  updateStarterControls();
 },pickStarter,shuffledStarter);
 players.oninput=resetStarter;
 updateOpponent();
 updateStarterControls();
 addPlayer.onclick=()=>{const count=players.children.length;if(count>=8)return;players.insertAdjacentHTML('beforeend',playerField(count));resetStarter();};
 removePlayer.onclick=()=>{if(players.children.length>1){players.lastElementChild.remove();resetStarter();}};
 $('#setup-form').onsubmit=e=>{
  e.preventDefault();
  const roster=readNames();
  const options={
   start:$('#start')?.value,
   doubleOut:$('#out')?.value!=='straight',
   aroundVariant:$('#around-variant')?.value,
   cricketVariant:$('#cricket-variant')?.value,
   cricketWin:$('#cricket-win-rule')?.value,
   bullseyeOnTriple:$('#halve-variant')?.value!=='standard'
  };
  const chosenLevel=botOption.checked?levels.querySelector(':checked').value:null;
  const start=(starter,error)=>startMatch(mode.id,roster,options,starter,error,chosenLevel);
  if(canChooseBull()&&chosenStarter===null)showStarterChooser(roster,start,e.submitter||startButton,shuffledStarter);
  else start(chosenStarter??shuffledStarter??0,$('#form-error'));
 };
 window.scrollTo(0,0);if(showRules)rules(selected);
}
function continueBanner(){
 const {names,starter}=continuingGroup;
 return `<section class="session-roster panel" id="continue-roster"><p class="eyebrow">${t('Same players. Next game.')}</p><h2>${t('Choose another mode for this group.')}</h2><ul class="roster-list">${names.map(name=>`<li>${esc(name)}</li>`).join('')}</ul>${names.length>1?`<p id="next-starter-name" class="muted">${esc(starterMessage(names,starter))}</p>`:''}<div class="session-actions"><button class="secondary" id="back-result">← ${t(game.winner===null?'Keep playing':'Back to results')}</button>${game.winner===null?'':`<button class="text-button" id="end-roster">${t('End session')}</button>`}</div></section>`;
}
function returnToMatch(){continuingGroup=null;gameView();window.scrollTo(0,0);}
function chooseAnotherMode(opener){
 const names=game.players.map(player=>player.name);
 const openModes=starter=>{
  continuingGroup={names,starter,botDifficulty:botDifficulty(game)};
  filter=t('All');
  landing();
  window.scrollTo(0,0);
 };
 if(game.vsBot)openModes(game.starter??0);
 else if(names.length>1)showStarterChooser(names,openModes,opener);
 else openModes(0);
}
function rematch(){
 const names=game.players.map(player=>player.name);
 const {mode,options}=game,difficulty=botDifficulty(game);
 const start=(starter,error)=>startMatch(mode,names,options,starter,error,difficulty);
 if(difficulty)start(game.starter??0,$('#rematch-error'));
 else if(names.length>1)showStarterChooser(names,start,$('#rematch'));
 else start(0,$('#rematch-error'));
}
function showStarterChooser(names,start,opener,shuffledStarter=null){
 const previous=$('.starter-dialog');
 if(previous?.open)return;
 previous?.remove();
 const dialog=document.createElement('dialog');
 dialog.className='starter-dialog';
 dialog.setAttribute('aria-labelledby','starter-title');
 dialog.setAttribute('aria-describedby','starter-hint');
 const shuffleOption=shuffledStarter===null?'':`<button type="button" class="secondary" id="starter-shuffle-result">${t('Use shuffle result')} · ${esc(playerLabel(names[shuffledStarter],shuffledStarter))}</button>`;
 dialog.innerHTML=`<div class="dialog-heading"><h2 id="starter-title">${t('Closest to Bull starts')}</h2><button type="button" class="secondary" id="close-starter" aria-label="${t('Close')}" autofocus>✕</button></div>
 <p id="starter-hint" class="input-hint">${t('Throw one dart each at Bull. If tied, throw again. Select the closest player.')}</p>
 <div class="starter-players">${names.map((name,index)=>`<button type="button" class="secondary" data-starter-index="${index}">${esc(playerLabel(name,index))}</button>`).join('')}</div>
 <p id="starter-error" class="entry-error" role="alert"></p>
 <div class="starter-actions">${shuffleOption}<button type="button" class="text-button" id="starter-player-order">${t('Use player order')}</button></div>`;
 const error=dialog.querySelector('#starter-error');
 const choose=starter=>{
  if(start(starter,error)!==false&&dialog.isConnected)dialog.close();
 };
 dialog.querySelectorAll('[data-starter-index]').forEach(button=>{
  button.onclick=()=>choose(Number(button.dataset.starterIndex));
 });
 const shuffleResult=dialog.querySelector('#starter-shuffle-result');
 if(shuffleResult)shuffleResult.onclick=()=>choose(shuffledStarter);
 dialog.querySelector('#starter-player-order').onclick=()=>choose(0);
 dialog.querySelector('#close-starter').onclick=()=>dialog.close();
 dialog.onclose=()=>{
  if(!dialog.isConnected)return;
  dialog.remove();
  if(opener.isConnected)opener.focus({preventScroll:true});
 };
 app.append(dialog);
 dialog.showModal();
}
function endSession(redrawOnFailure=true){
 if(!commitState(null,[],matchesLeavingGame())){if(redrawOnFailure){if(screen==='home')landing();else render();}return false;}
 resetEntry();filter=t('All');showRules=false;landing();window.scrollTo(0,0);return true;
}
/** App-styled confirmation, with cancellation as the safe default action. */
function confirmAction({title,description,accept,cancel,destructive=false,onConfirm,alternative}){
 if(document.querySelector('.confirmation-dialog[open]'))return;
 const opener=document.activeElement,dialog=document.createElement('dialog');
 dialog.className='confirmation-dialog';dialog.setAttribute('aria-labelledby','confirm-title');dialog.setAttribute('aria-describedby','confirm-description');
 dialog.innerHTML=`<div class="confirm-symbol" aria-hidden="true">${boardIcon()}</div><p class="eyebrow">OCHE CLUB</p><h2 id="confirm-title">${esc(title)}</h2><p id="confirm-description">${esc(description)}</p><p class="confirmation-error" role="alert"></p><div class="confirmation-actions">${alternative?`<button type="button" class="secondary" id="confirm-alternative">${esc(alternative.label)}</button>`:''}<button class="secondary" id="confirm-cancel" autofocus>${esc(cancel)}</button><button class="primary ${destructive?'confirm-destructive':''}" id="confirm-accept">${esc(accept)}</button></div>`;
 dialog.onclose=()=>{if(!dialog.isConnected)return;dialog.remove();if(opener?.isConnected)opener.focus({preventScroll:true});};
 if(alternative)dialog.querySelector('#confirm-alternative').onclick=()=>{
  dialog.close();
  dialog.remove();
  alternative.action(opener);
 };
 dialog.querySelector('#confirm-cancel').onclick=()=>dialog.close();
 dialog.querySelector('#confirm-accept').onclick=()=>{
  const button=dialog.querySelector('#confirm-accept');button.disabled=true;
  try{
   if(onConfirm()===false){dialog.querySelector('.confirmation-error').textContent=storageWarning||t('Your change could not be saved. Please try again.');button.disabled=false;return;}
   if(dialog.isConnected)dialog.close();else dialog.remove();
  }catch{dialog.querySelector('.confirmation-error').textContent=t('Your change could not be saved. Please try again.');button.disabled=false;}
 };
 app.append(dialog);dialog.showModal();dialog.querySelector('#confirm-cancel').focus();
}
function confirmEndGame(){
 confirmAction({title:t('End this game?'),description:game.winner===null?t("This match has no winner yet. Finish it to save the result in match history. Ending now discards the unfinished match."):t('This ends the current game. Completed matches stay in your history.'),accept:t('End game'),cancel:t('Keep playing'),destructive:true,onConfirm:()=>endSession(false),alternative:{label:t('Another mode with the same players'),action:chooseAnotherMode}});
}
function confirmCloseApp(){
 confirmAction({title:t('Close Oche Club?'),description:t('Your current game saves automatically on this device.'),accept:t('Close app'),cancel:t('Keep playing'),onConfirm:()=>{window.OcheApp.close();return true;}});
}
function missedVisit(state){let next=state;while(next.winner===null&&next.darts.length<3)next=throwDart(next,0,1);return next;}
function saveVisit(next,redraw=true){const saved=push(game.mode==='x01'?completeVisit(next):next,redraw);if(saved&&game.mode==='x01')window.scrollTo(0,0);return saved;}
function visitFeedback(){const visit=game.lastVisit;if(game.mode!=='x01'||!visit||game.winner!==null)return '';return `<p class="visit-feedback ${visit.bust?'bust-feedback':''}" id="visit-feedback" role="status">${esc(visit.bust?t('{player}: Bust. The turn was cancelled.',{player:visit.name}):t('{player} scored {points}. {remaining} remaining.',{player:visit.name,points:visit.total,remaining:visit.score}))}</p>`;}
function botFeedback(){
 const visit=game.lastBotVisit;
 if(!visit)return '';
 const darts=visit.darts.map(dartLabel).join(' → ');
 const feedback=darts?t('Bot threw {darts}.',{darts}):t('Bust');
 return `<p class="visit-feedback ${visit.bust?'bust-feedback':''}" id="bot-last-visit" role="status">${esc(feedback)}${visit.bust&&darts?' · '+t('Bust'):''}</p>`;
}
function submitBotVisit(){
 const next=pendingBotVisit??playBotTurn(game);
 // Undo returns to the last human action, without replaying the bot automatically.
 if(!commitState(next,history))pendingBotVisit=next;
 gameView();
}
function scheduleBotVisit(){
 clearTimeout(botTimer);
 if(!isBotTurn(game)||pendingBotVisit)return;
 function takeTurn(){
  if(screen!=='game'||!isBotTurn(game))return;
  if($('dialog[open]'))botTimer=setTimeout(takeTurn,250);
  else submitBotVisit();
 }
 botTimer=setTimeout(takeTurn,700);
}
function push(next,redraw=true){if(next===game)return false;const saved=commitState(next,[...history.slice(-(MAX_UNDO-1)),structuredClone(game)]);if(redraw)render();return saved;}
function checkoutView(){
 if(game.mode!=='x01'||game.winner!==null)return '';
 const p=game.players[game.active],left=3-game.darts.length;
 if(p.score>(game.options.doubleOut?170:180))return '';
 const routes=checkoutOptions(p.score,left,game.options.doubleOut,3);
 const readable=d=>d.n===25?t(d.m===2?'Bullseye (50)':'Bull (25)'):t(d.m===3?'Triple':d.m===2?'Double':'Single')+' '+d.n;
 return `<div class="checkout"><div class="checkout-title"><span>→ ${t("CHECKOUT OPTIONS")}</span><small>${left} ${left===1?t("dart"):t("darts")} ${t("left")} · ${p.score} ${t("points")}</small></div>${routes.length?`<p>${t("Choose a route to 0.")} ${game.options.doubleOut?t("Your final dart must be a double or bullseye."):t("You are playing straight-out.")}</p><div class="checkout-options">${routes.map((route,i)=>`<div class="checkout-option"><span class="route-number">${i+1}</span><div class="checkout-route">${route.map(d=>`<span><b>${dartLabel(d)}</b><small>${readable(d)}</small></span>`).join('<i>→</i>')}</div></div>`).join('')}</div><p>${routes.length>1?t("Alternative combinations: choose the fields you prefer."):t("One possible combination with your remaining darts.")}</p>`:`<p>${left===0?t('Your turn is over. Press Done to continue.'):t("No checkout is possible with your remaining darts. Score points and set up your next turn.")}</p>`}</div>`;
}
function boardIcon(){return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="8"/><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"/><path d="M24 3v13m0 16v13M3 24h13m16 0h13M9 9l10 10m10 10 10 10M9 39l10-10m10-10L39 9"/></svg>`;}
function modeIcon(id){
 const shapes={x01:'<text x="12" y="16" text-anchor="middle" stroke="none" fill="currentColor" font-size="13" font-family="sans-serif">01</text>',cricket:'<path d="M5 4v16M12 4v16M19 4v16M3 18 21 6"/>',cutthroat:'<path d="m5 4 14 16m0-16L5 20M3 6l4-4m10 0 4 4M3 18l4 4m10 0 4-4"/>',around:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',shanghai:'<path d="m12 3 2.8 6.2L21 12l-6.2 2.8L12 21l-2.8-6.2L3 12l6.2-2.8Z"/>',halve:'<path d="M17 3 7 21M5 4h2v6M16 15c4-2 6 2 2 4l-2 2h5"/>',countup:'<path d="M12 21V3m-7 7 7-7 7 7"/>',baseball:'<path d="m12 3 9 9-9 9-9-9Z"/><circle cx="12" cy="12" r="2"/>',killer:'<path d="m13 2-8 12h6l-1 8 9-13h-7Z"/>',elimination:'<circle cx="12" cy="12" r="9"/><path d="m6 18 12-12M8 12h8"/>',golf:'<path d="M5 22V3l14 3-14 5m-2 11h8"/>'};
 return `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes[id]}</svg>`;
}
function finishChoice(id,value,dartsId,dartsUsed=3){
 const finish=game.options.doubleOut?`<label class="finish-confirm">${t('WHAT DID YOUR FINAL DART HIT?')}
  <select id="${id}">
   <option value="">${t('Choose the finish')}</option>
   <option value="double" ${value==='double'?'selected':''}>${t('Double out')}</option>
   <option value="bullseye" ${value==='bullseye'?'selected':''}>${t('Bullseye (50)')}</option>
   <option value="other" ${value==='other'?'selected':''}>${t('Single, triple or outer bull (bust)')}</option>
  </select>
 </label>`:'';
 return `<div class="checkout-finish">${finish}<label class="finish-confirm">${t('Darts used to finish')}<select id="${dartsId}">${[1,2,3].map(n=>`<option value="${n}" ${dartsUsed===n?'selected':''}>${n} ${n===1?t('dart'):t('darts')}</option>`).join('')}</select></label><p class="input-hint">${t('Choose the darts used for this checkout so your average stays accurate.')}</p></div>`;
}
const cricketRule=state=>t(isClosingCricket(state)?'First to close':'Scored Cricket');
const averageFormat=new Intl.NumberFormat(LANGUAGE,{minimumFractionDigits:2,maximumFractionDigits:2});
function playerAverage(index){
 const cricket=['cricket','cutthroat'].includes(game.mode);
 if(!cricket&&!['x01','countup'].includes(game.mode))return '';
 const average=cricket?hitAverage(game,index):scoreAverage(game,index);
 return `<span class="player-average"><span>${t(cricket?'Hits / turn':'3-dart avg')}</span><output ${cricket?'data-hit-average-player':'data-average-player'}="${index}">${average===null?'—':averageFormat.format(average)}</output></span>`;
}
function averagesInfo(){
 const cricket=['cricket','cutthroat'].includes(game.mode);
 if(!cricket&&!['x01','countup'].includes(game.mode))return '';
 const legacy=game.players.some(player=>!player[cricket?'hitStats':'scoringStats']);
 const explanation=cricket?t('Target hits ÷ darts counted × 3. Each dart on 15–20 or Bull counts once, even on a closed target. Extended Double and Triple rows also count once. Misses and other numbers count zero.'):t('Points scored ÷ darts counted × 3. Busts count as three darts with zero points. Turn totals use three darts; for a checkout, choose how many you used.');
 return `<details class="averages-note"><summary>${legacy?t('Start a new game to track averages'):t('About averages')}</summary>${legacy?`<p>${t('This saved game has no dart counts, so its average cannot be calculated. A rematch starts tracking.')}</p>`:''}<p>${explanation}</p></details>`;
}
function exactHitsView(disabled){
 const pending=entry.pending,around=game.mode==='around',halve=game.mode==='halve',targets=['cricket','cutthroat'].includes(game.mode)?cricketTargets(game):[...Array.from({length:20},(_,i)=>i+1),...(around?['double','triple']:[]),25],category=pending?.category&&pending.category!=='number';
 const chosen=n=>halve&&n===25?pending?.n===25&&pending?.m===1:typeof n==='string'?(around?pending?.aroundRing===n:pending?.category===n):pending?.n===n&&!category&&!pending.aroundRing;
 const targetDisabled=n=>disabled||(around&&typeof n==='string'&&game.players[game.active].progress>=21&&(!isExtendedAround(game)||n!==(game.players[game.active].progress===21?'double':game.players[game.active].progress===22?'triple':'')));
 const hitValues=isBust(game)?[]:game.darts.map(dart=>dart.totalEntry?dart.total:points(dart));
 const hitTotal=game.mode==='x01'?`<div class="visit-total"><div><span>${t('Turn total')}</span><small>${hitValues.length?hitValues.join(' + ')+' =':''}</small></div><output id="hit-total" aria-live="polite" aria-atomic="true" aria-label="${t('Turn total')}">${hitValues.reduce((sum,value)=>sum+value,0)}</output></div>`:'';
 const bullseyePick=halve?`<button class="hit-pick ${pending?.n===25&&pending?.m===2?'hit-selected':''}" data-hit="bullseye" ${disabled?'disabled':''} aria-label="${t('Bullseye')} 50" aria-pressed="${Boolean(pending?.n===25&&pending?.m===2)}"><b>50</b><small>${t('Bullseye')}</small></button>`:'';
 const pendingText=pending?(pending.aroundRing&&game.players[game.active].progress>20?targetLabel(pending.aroundRing):dartLabel(pending)):'—';
 return `<div class="hit-editor"><p class="target-tap-hint">${t('Tap once for single, twice for double, three times for triple. Then add the dart.')}${isExtendedCricket(game)?' '+t('Double and Triple are separate rows: choose one row for each dart.'):around?' '+t('Use Double or Triple for your current number, or for the matching final target.'):''}</p>${hitTotal}<div class="hit-pad">${targets.map(n=>`<button class="hit-pick ${chosen(n)?'hit-selected':''}" data-hit="${n}" ${targetDisabled(n)?'disabled':''} aria-label="${esc(targetLabel(n))}" aria-pressed="${chosen(n)}"><b>${esc(targetLabel(n))}</b><small>${typeof n==='string'?(around?(game.players[game.active].progress<=20?t('Current number'):t('Any numbered hit')):t('Target row')):halve&&n===25?'25':chosen(n)?dartLabel(pending):n===25?(halve?'25':'25 / 50'):'· · ·'}</small></button>`).join('')}${bullseyePick}</div>${category?`<p class="input-hint">${t('One closing mark. No number needed and no extra points.')}</p>`:''}<p class="entry-error" id="hit-error" role="alert">${esc(entry.error)}</p><div class="dart-entry-controls"><div class="pending-dart"><small>${t('Selected dart')}</small><strong id="pending-dart" role="status">${esc(pendingText)}</strong></div><button class="primary" id="add-dart" ${disabled||!pending?'disabled':''}>${t('Add dart')} +</button><button class="secondary" data-special="miss" ${disabled?'disabled':''}>${t('Miss')}</button></div></div>`;
}
function guideView(){
 const next=guidance(game),action=next.action===t('Done')&&inputMethod==='hits'&&!game.darts.length?t('Add dart'):next.action;
 return `<section class="turn-guide" id="turn-guide" aria-label="${t('What to do next')}" aria-live="polite"><div><p class="guide-title">${esc(next.title)}</p><strong class="guide-target">${esc(next.target)}</strong></div><p class="guide-copy">${esc(next.detail)}</p>${game.mode==='cricket'&&game.winner===null?`<p class="guide-copy cricket-win-rule">${t(isClosingCricket(game)?'First to close every row wins immediately. Points do not decide the winner.':'Scored Cricket also requires the highest or tied score.')}</p>`:''}<small>${t('Next action:')} <b>${esc(action)}</b></small></section>`;
}
function calculation(state){
 const values=[...state.addends,...(state.digits!==''?[Number(state.digits)]:[])];
 return {values,total:values.reduce((sum,value)=>sum+value,0),expression:values.join(' + ')+(state.addends.length&&state.digits===''?' + …':values.length?' =':'')};
}
function calculationDigit(state,value){
 if(value==='C'){state.digits='';state.addends=[];}
 else if(value==='⌫'){if(state.digits!=='')state.digits=state.digits.slice(0,-1);else if(state.addends.length)state.digits=String(state.addends.pop());}
 else if(value==='+'){if(state.digits!==''){state.addends.push(Number(state.digits));state.digits='';}}
 else if(state.digits.length<3)state.digits=(state.digits==='0'?'':state.digits)+value;
}
function calculationDisplay(id,state){
 const {total,expression}=calculation(state),inline=id==='score-display';
 return `<div class="calculation-total ${inline?'score-calculation':'calculator-number-total'}"><label for="${id}">${t('TURN TOTAL · 0–180')}</label><small class="calculation-equation ${inline?'score-equation':'calculator-number-equation'}">${expression}</small><output id="${id}" class="total-display" aria-live="polite" aria-atomic="true">${total}</output></div>`;
}
function calculationPad(attribute,disabled=false){
 return `<div class="addition-keypad ${attribute==='data-score-digit'?'number-pad':'total-keypad'}">${[1,2,3,4,5,6,7,8,9,'C',0,'⌫','+'].map(n=>`<button type="button" ${attribute}="${n}" data-calc-key="${n}" class="${typeof n==='string'?'key-function':''}" aria-label="${n==='C'?t('Clear'):n==='⌫'?t('Delete last digit'):n==='+'?t('Add another score'):n}" ${disabled?'disabled':''}>${n}</button>`).join('')}</div>`;
}
function totalEntryView(disabled){
 const {total,values}=calculation(entry),finishing=game.mode==='x01'&&values.length&&total===game.players[game.active].score;
 return `<div class="score-entry">${calculationDisplay('score-display',entry)}${calculationPad('data-score-digit',disabled)}${finishing?finishChoice('score-finish',entry.finish,'score-darts',entry.dartsUsed):''}<p class="input-hint">${t('Enter a score, tap +, then enter the next. Done records the total for your turn.')}</p><p class="entry-error" id="score-error" role="alert">${esc(entry.error)}</p><button class="primary score-submit" id="score-done" ${game.winner!==null?'disabled':''}>${t('Done')} <span>${game.darts.length?'→':total+' '+t('points')}</span></button></div>`;
}
function gameView(){
 const previousBoard=$('.cricket-scroll'),boardScroll=previousBoard?.scrollLeft||0;
 screen='game';const mode=MODES.find(m=>m.id===game.mode),won=game.winner!==null,finished=won||game.darts.length>=3;
 const botTurn=isBotTurn(game),difficulty=botDifficulty(game);
 const totalMode=['x01','countup'].includes(game.mode),showTotal=totalMode&&inputMethod==='total',allowTotal=totalMode&&game.darts.length===0&&!won;
 const variant=game.mode==='halve'?t(game.options.bullseyeOnTriple?'Bullseye on Triple':'Standard rules'):['around','cricket','cutthroat'].includes(game.mode)?((game.mode==='around'?isExtendedAround(game):isExtendedCricket(game))?t('Extended rules'):t('Classic rules')):'';
 const winRule=game.mode==='cricket'?' · '+cricketRule(game):'';
 const score=q=>['around','clock'].includes(game.mode)?q.progress-1:game.mode==='killer'?q.lives:q.score;
 const killerStatus=player=>`D${player.target} · ${player.lives===0?t('OUT'):`${player.killer?t('KILLER'):t('Hit your own double')} · ${'♥'.repeat(player.lives)}`}`;
 const scoreInput=botTurn?pendingBotVisit?
  `<button class="primary" id="retry-bot-turn">${t('Retry bot turn')}</button>`:
  `<p class="visit-feedback" id="bot-turn" role="status">${t('Bot is throwing…')}</p>`:
  `${guideView()}${checkoutView()}<div class="scoring-tools"><div><p class="eyebrow">${t('MAKE IT COUNT')}</p><h2>${t('Record your score')}</h2></div><button class="board-launch calculator-launch" id="calculator" aria-label="${t('Open dartboard calculator')}" title="${t('Open dartboard calculator')}" ${won?'disabled':''}>${boardIcon()}<span>${t('Dartboard')}</span></button></div>
 ${totalMode?`<div class="input-tabs" role="group" aria-label="${t('Scoring method')}"><button id="score-tab" class="${showTotal?'chosen':''}" aria-pressed="${showTotal}">${t('Number pad')}</button><button id="hits-tab" class="${!showTotal?'chosen':''}" aria-pressed="${!showTotal}">${t('Dart hits')}</button></div>`:''}
 <div class="dart-slots">${[0,1,2].map(i=>`<div class="dart-slot ${game.darts[i]?'filled':''}"><span>${t('DART')} ${i+1}</span><b>${game.darts[i]?(game.darts[i].bust?'—':esc(dartLabel(game.darts[i]))):'·'}</b></div>`).join('')}</div>
 ${showTotal?`${!allowTotal&&!won?`<p class="input-hint">${(game.mode==='x01'?t('Press Done to finish this turn, or use Dart hits for remaining darts.'):t('This turn is already recorded. Choose Next player, or use Dart hits for remaining darts.'))}</p>`:''}${totalEntryView(!allowTotal)}`:exactHitsView(finished)}`;
 shell(`<main class="match" data-game-mode="${game.mode}"><div class="match-heading"><div><p class="eyebrow">${mode.name}${variant?' · '+variant:''}${winRule} · ${t('Round')} ${game.round}</p><h1>${won?t('Game over'):t('Game on')}<span class="lime">.</span></h1></div><div class="match-controls"><button class="secondary" id="match-rules"><span class="info-glyph" aria-hidden="true">i</span> ${t('Rules')}</button><button class="text-button" id="leave">${t('End game')}</button></div></div>
 ${won?`<section class="winner" role="status" tabindex="-1" aria-labelledby="winner-title"><span>✧</span><p class="eyebrow">${t('WELL PLAYED!')}</p><h2 id="winner-title">${esc(gameMessage(game))}</h2><div class="winner-actions"><button class="primary" id="rematch"${game.players.length>1&&!game.vsBot?' aria-haspopup="dialog"':''}>${t('Rematch')} →</button><button class="secondary" id="another-mode">${t('Another mode with the same players')}</button><button class="secondary" id="end-session">${t('End session')}</button></div><p id="rematch-error" class="entry-error" role="alert"></p></section>`:''}
 <section class="match-score-strip" aria-label="${t('Player scores')}"><h2 class="score-strip-heading">${t('Player scores')}</h2>${game.players.map((q,i)=>`<div class="player-row ${i===game.active&&!won?'active-player':''} ${q.lives===0&&game.mode==='killer'?'eliminated':''}"><span class="avatar">${esc(q.name.slice(0,1).toUpperCase())}</span><div class="player-name"><b>${esc(q.name)}${i===1&&difficulty?`<span class="bot-level"> · ${difficultyLabels[difficulty]}</span>`:''}</b><small>${game.mode==='killer'?esc(killerStatus(q)):game.mode==='around'?`${t('Next:')} ${q.progress>(isExtendedAround(game)?23:21)?t('Done'):isExtendedAround(game)?({21:t('Double'),22:t('Triple'),23:'Bull'}[q.progress]??q.progress):q.progress===21?'Bull':q.progress}`:game.mode==='clock'?`${t('Next:')} ${q.progress>20?t('Done'):'D'+q.progress}`:i===game.active&&!won&&!botTurn?t('Your turn'):t('Ready at the oche')}</small>${playerAverage(i)}</div><strong>${esc(score(q))}</strong></div>`).join('')}</section>${averagesInfo()}${visitFeedback()}${botFeedback()}<div class="match-grid"><section class="scoreboard panel"><div class="panel-title"><h2>${t('Scoreboard')}</h2><span>${game.players.length} ${t(game.players.length===1?'PLAYER':'PLAYERS')}</span></div>${['cricket','cutthroat'].includes(game.mode)?`<p class="cricket-scroll-hint">${t("Scroll to see all targets and players.")}</p><div class="cricket-scroll" tabindex="0" role="region" aria-label="${t("Cricket scoreboard")}"><table><caption>${t('Hits · x = 1, xx = 2, xxx = 3')}</caption><thead><tr><th>${t('Target')}</th>${game.players.map(q=>`<th>${esc(q.name)}</th>`).join('')}</tr></thead><tbody>${cricketTargets(game).map(n=>`<tr data-cricket-row="${n}"><th>${esc(targetLabel(n))}</th>${game.players.map(q=>`<td>${['–','x','xx','xxx'][q.marks[n]||0]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}<div class="match-info">${game.mode==='x01'?(game.options.doubleOut?t('Finish on a double'):t('Finish on any field')):esc(mode.description)}</div></section>
 <section class="panel input-panel">${scoreInput}
 <p class="turn-message" role="status">${esc(gameMessage(game))}</p><div class="turn-actions">${!botTurn&&['x01','elimination'].includes(game.mode)?`<button class="secondary bust-button" id="bust" ${finished?'disabled':''}>${t('Bust')}</button>`:''}<button class="secondary" id="undo" ${history.length?'':'disabled'}>↶ ${t('Undo')}</button>${botTurn?'':game.mode==='x01'?((!showTotal||game.darts.length)?`<button class="primary" id="finish-turn" ${won?'disabled':''}>${t('Done')} →</button>`:''):`<button class="primary" id="next" ${won?'disabled':''}>${game.darts.length<3?t('End turn'):t('Next player')} →</button>`}</div>${!botTurn&&game.mode==='golf'?`<p class="input-hint">${t(' In Golf, you may stop after any dart.')}</p>`:''}</section></div></main>`);
 const board=$('.cricket-scroll');if(board)board.scrollLeft=boardScroll;
 const openCalculator=$('#calculator');if(openCalculator)openCalculator.onclick=calculator;
 const retryBot=$('#retry-bot-turn');if(retryBot)retryBot.onclick=submitBotVisit;
 const scoreTab=$('#score-tab'),hitsTab=$('#hits-tab');if(scoreTab)scoreTab.onclick=()=>{inputMethod='total';render();};if(hitsTab)hitsTab.onclick=()=>{inputMethod='hits';render();};
 document.querySelectorAll('[data-score-digit]').forEach(b=>b.onclick=()=>scoreDigit(b.dataset.scoreDigit));
 const scoreFinish=$('#score-finish');if(scoreFinish)scoreFinish.onchange=e=>{entry.finish=e.target.value;};
 const scoreDarts=$('#score-darts');if(scoreDarts)scoreDarts.onchange=e=>{entry.dartsUsed=Number(e.target.value);};
 const scoreDone=$('#score-done');if(scoreDone)scoreDone.onclick=()=>{try{if(game.darts.length){if(game.mode==='x01')saveVisit(game);else $('#next').click();}else saveVisit(recordTotal(game,calculation(entry).total,entry.finish,entry.dartsUsed));}catch(error){entry.error=error.message;render();}};
 document.querySelectorAll('[data-hit]').forEach(b=>b.onclick=()=>{
  const value=b.dataset.hit,focused=b===document.activeElement;
  if(value==='bullseye')entry.pending={n:25,m:2};
  else if(['double','triple'].includes(value))entry.pending=game.mode==='around'?{n:game.players[game.active].progress<=20?game.players[game.active].progress:1,m:value==='double'?2:3,aroundRing:value}:{n:null,m:value==='double'?2:3,category:value,anyRing:value};
  else{
   const n=Number(value),fixedBull=game.mode==='halve'&&n===25;
   const repeated=!fixedBull&&entry.pending?.n===n&&!entry.pending.category&&!entry.pending.aroundRing;
   entry.pending={n,m:repeated?entry.pending.m%(n===25?2:3)+1:1};
  }
  entry.error='';render();if(focused)$(`[data-hit="${value}"]`)?.focus({preventScroll:true});
 });
 const addDart=$('#add-dart');if(addDart)addDart.onclick=()=>{if(entry.pending)try{push(entry.pending.aroundRing?throwAroundRing(game,entry.pending.m):throwDart(game,entry.pending.n,entry.pending.m,entry.pending.category));}catch(error){entry.error=error.message;render();}};
 const miss=$('[data-special=miss]');if(miss)miss.onclick=()=>push(throwDart(game,0,1));
 if($('#bust'))$('#bust').onclick=()=>saveVisit(bustTurn(game));
 const finishTurn=$('#finish-turn');if(finishTurn)finishTurn.onclick=()=>saveVisit(game.darts.length?game:missedVisit(game));
 if($('#next'))$('#next').onclick=()=>{const next=game.mode!=='golf'||!game.darts.length?missedVisit(game):game;if(push(endTurn(next)))window.scrollTo(0,0);};
 $('#undo').onclick=()=>{if(history.length){commitState(history.at(-1),history.slice(0,-1));render();}};
 $('#leave').onclick=confirmEndGame;$('#match-rules').onclick=()=>{showRules=true;rules(game.mode);};
 if(won){
  window.scrollTo(0,0);$('.winner').focus({preventScroll:true});
  $('#rematch').onclick=rematch;
  $('#another-mode').onclick=e=>chooseAnotherMode(e.currentTarget);$('#end-session').onclick=endSession;
 }
 if(showRules)rules(game.mode);
 scheduleBotVisit();
}
function scoreDigit(value){
 const focused=document.activeElement?.getAttribute('data-score-digit');
 calculationDigit(entry,value);
 entry.error='';entry.finish='';entry.dartsUsed=3;render();
 if(focused!==null)document.querySelector(`[data-score-digit="${focused}"]`)?.focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
 const keypadKey=e.target.closest?.('[data-score-digit]');
 if(screen!=='game'||document.querySelector('dialog[open]')||!$('#score-done')||game.winner!==null||game.darts.length||(e.target.closest?.('input, select, textarea, button, a, summary, [contenteditable]:not([contenteditable="false"])')&&!keypadKey))return;
 if(/^[0-9]$/.test(e.key)||e.key==='+'){e.preventDefault();keypadKey?.blur();scoreDigit(e.key);}else if(e.key==='Backspace'){e.preventDefault();keypadKey?.blur();scoreDigit('⌫');}else if(e.key==='Enter'&&!keypadKey){e.preventDefault();$('#score-done').click();}
});

function dartboardSvg(){
 const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
 const xy=(r,a)=>[240+r*Math.cos(a*Math.PI/180),240+r*Math.sin(a*Math.PI/180)];
 const wedge=(inner,outer,start,end)=>{const a=xy(outer,start),b=xy(outer,end),c=xy(inner,end),d=xy(inner,start);return `M${a} A${outer},${outer} 0 0 1 ${b} L${c} A${inner},${inner} 0 0 0 ${d} Z`;};
 return `<svg class="scoring-board" viewBox="0 0 480 480" role="group" aria-label="${t("Dartboard. Choose single, double, triple or bull")}"><circle cx="240" cy="240" r="239" fill="#131c30"/>${order.map((n,i)=>{const center=-90+i*18;return [[22,113,1],[113,126,3],[126,188,1],[188,203,2]].map(([inside,outside,m])=>`<path id="board-${n}-${inside}" d="${wedge(inside,outside,center-9,center+9)}" fill="${m===1?(i%2?'#edf1f7':'#293449'):(i%2?'#e0716c':'#597eca')}" stroke="#a9b6cc" stroke-width=".6" data-board-n="${n}" data-board-m="${m}" role="button" tabindex="0" aria-label="${t(m===3?'Triple':m===2?'Double':'Single')} ${n}"><title>${t(m===3?'Triple':m===2?'Double':'Single')} ${n} · ${n*m} ${t("points")}</title></path>`).join('')+`<text x="${xy(222,center)[0]}" y="${xy(222,center)[1]}" text-anchor="middle" dominant-baseline="central" fill="#f7f9fd" font-size="18" pointer-events="none">${n}</text>`;}).join('')}<circle id="board-outer-bull" cx="240" cy="240" r="22" fill="#597eca" stroke="#a9b6cc" data-board-n="25" data-board-m="1" role="button" tabindex="0" aria-label="Bull 25"><title>Bull · 25 ${t("points")}</title></circle><circle id="board-inner-bull" cx="240" cy="240" r="10" fill="#e0716c" stroke="#a9b6cc" data-board-n="25" data-board-m="2" role="button" tabindex="0" aria-label="${t('Bullseye')} 50"><title>${t('Bullseye')} · 50 ${t("points")}</title></circle></svg>`;
}
function calculator(){
 if(game.winner!==null||isBotTurn(game))return;
 const dialog=document.createElement('dialog');dialog.className='calculator-dialog';app.append(dialog);
 const preferredRow=isExtendedCricket(game)?cricketTargets(game).find(row=>(game.players[game.active].marks[row]||0)<3):'number';
 let draft=game,draftHistory=[],method='board',numeric={digits:'',addends:[]},lastHit='',error='',finalChoice='',dartsUsed=3,credit=['double','triple'].includes(preferredRow)?preferredRow:'number';
 const allowTotal=['x01','countup'].includes(game.mode)&&game.darts.length===0;
 function draw(){
  const focused=dialog.contains(document.activeElement)?document.activeElement:null;
  const focusSelector=focused?.dataset.digit!==undefined?`[data-digit="${focused.dataset.digit}"]`:focused?.id?`#${focused.id}`:null;
  const finished=draft.winner!==null||draft.darts.length>=3;
  const hitTotals=draft.darts.map(d=>d.totalEntry?d.total:points(d));
  const entered=calculation(numeric);
  const total=method==='board'?hitTotals.reduce((sum,value)=>sum+value,0):entered.total;
  const ringOnly=isExtendedCricket(game)&&credit!=='number';
  const totalLabel=method==='board'?(ringOnly||draft.darts.some(d=>d.category&&d.anyRing)?t('Points from numbered hits'):t('Points hit on the board')):t('Turn total');
  const bullButtons=`<div class="calculator-bulls"><button class="secondary" id="calculator-bull" ${finished?'disabled':''}>Bull · 25</button><button class="secondary" id="calculator-bullseye" ${finished?'disabled':''}>${t('Bullseye')} · 50</button></div>`;
  const boardInput=ringOnly?`<button class="primary calculator-ring" id="calculator-ring" ${finished?'disabled':''}>${esc(targetLabel(credit))}<span>+ ${t('1 closing mark')}</span></button><p class="input-hint">${t('One closing mark. No number needed and no extra points.')}</p>`:`${game.mode==='halve'?bullButtons:''}<div class="board-container ${finished?'board-complete':''}">${dartboardSvg()}</div><p class="board-legend">${t("Outer narrow ring = double · Inner narrow ring = triple")}</p>${game.mode==='halve'?'':bullButtons}`;
  dialog.innerHTML=`<div class="dialog-heading"><div><p class="eyebrow">${esc(game.players[game.active].name)} · ${t("YOUR TURN")}</p><h2>${t("Score calculator")}</h2></div><button class="secondary" id="close-calculator" aria-label="${t("Close calculator")}">✕</button></div><div class="calculator-tabs"><button id="board-tab" class="${method==='board'?'chosen':''}">◎ ${t("Dartboard")}</button><button id="total-tab" class="${method==='total'?'chosen':''}" ${allowTotal?'':'disabled'}>123 ${t("Turn total")}</button></div>${!allowTotal?`<p class="input-hint">${game.darts.length?t("Darts have already been recorded this turn. Use the board for the rest."):t("This game needs the exact fields hit. Use the board so targets and closures count correctly.")}</p>`:''}${isExtendedCricket(game)&&method==='board'?`<label class="calculator-credit">${t('Count this dart toward')}<select id="calculator-credit"><option value="number" ${credit==='number'?'selected':''}>${t('Number or Bull row')}</option><option value="double" ${credit==='double'?'selected':''}>${t('Double row')}</option><option value="triple" ${credit==='triple'?'selected':''}>${t('Triple row')}</option></select></label>`:''}<div class="calculator-body">${method==='board'?`<div class="board-preview">${[0,1,2].map(i=>`<span>${draft.darts[i]?esc(dartLabel(draft.darts[i])):t("Dart ")+(i+1)}</span>`).join('')}</div><div class="calculator-next"><span>${t('Next up')}</span><strong>${esc(guidance(draft).target)}</strong></div><p class="calculator-status" role="status">${esc(gameMessage(draft)||lastHit||(finished?t("Press Done to record your turn."):t("Tap the exact field your dart hit.")))}</p><div class="calculator-sum"><div><span>${totalLabel}</span><small class="calculator-equation">${hitTotals.length?hitTotals.join(' + ')+' =':''}</small></div><output id="calculator-total" aria-live="polite" aria-atomic="true" aria-label="${totalLabel}">${total}</output></div>${boardInput}<div class="calculator-board-actions"><button class="secondary" id="calculator-miss" ${finished?'disabled':''}>${t("Miss")} · 0</button><button class="secondary" id="calculator-undo" ${draftHistory.length?'':'disabled'}>↶ ${t("Last dart")}</button></div>`:`${calculationDisplay('total-display',numeric)}${calculationPad('data-digit')}${game.mode==='x01'&&entered.values.length&&total===game.players[game.active].score?finishChoice('finish-choice',finalChoice,'finish-darts',dartsUsed):''}<p class="input-hint">${t("Enter a score, tap +, then enter the next. Done records the total for your turn.")}</p>`}</div><p class="calculator-error" role="alert">${esc(error)}</p><div class="calculator-footer"><div class="calculator-running-total"><span>${totalLabel}</span><output id="calculator-running-total">${total}</output></div>${['x01','elimination'].includes(game.mode)?`<button class="secondary bust-button" id="calculator-bust">${t('Bust')}</button>`:''}<button class="primary" id="calculator-done">${t("Done")}${method==='total'?' · '+total+t(" points"):''} →</button></div>`;
  dialog.querySelector('#close-calculator').onclick=()=>dialog.close();
  const creditSelect=dialog.querySelector('#calculator-credit');if(creditSelect)creditSelect.onchange=e=>{credit=e.target.value;error='';draw();};
  dialog.querySelector('#board-tab').onclick=()=>{method='board';error='';draw();};
  dialog.querySelector('#total-tab').onclick=()=>{method='total';error='';draw();};
  function hit(n,m){if(finished)return;try{const next=throwDart(draft,n,m,n===0?'number':credit);if(next===draft)return;draftHistory.push(draft);draft=next;lastHit=n===null?`${targetLabel(credit)} · ${t('1 closing mark')}`:`${dartLabel(next.darts.at(-1))} · ${n*m} ${t("points")}`;error='';draw();}catch(e){error=e.message;draw();}}
  dialog.querySelectorAll('[data-board-n]').forEach(field=>{const choose=()=>hit(Number(field.dataset.boardN),Number(field.dataset.boardM));field.onclick=choose;field.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}};});
  const ring=dialog.querySelector('#calculator-ring');if(ring)ring.onclick=()=>hit(null,credit==='double'?2:3);
  const bull=dialog.querySelector('#calculator-bull');if(bull)bull.onclick=()=>hit(25,1);const bullseye=dialog.querySelector('#calculator-bullseye');if(bullseye)bullseye.onclick=()=>hit(25,2);
  const miss=dialog.querySelector('#calculator-miss');if(miss)miss.onclick=()=>hit(0,1);
  const undo=dialog.querySelector('#calculator-undo');if(undo)undo.onclick=()=>{draft=draftHistory.pop();lastHit='';draw();};
  dialog.querySelectorAll('[data-digit]').forEach(b=>b.onclick=()=>digit(b.dataset.digit));
  const choice=dialog.querySelector('#finish-choice');if(choice)choice.onchange=e=>{finalChoice=e.target.value;};
  const finishDarts=dialog.querySelector('#finish-darts');if(finishDarts)finishDarts.onchange=e=>{dartsUsed=Number(e.target.value);};
  const bust=dialog.querySelector('#calculator-bust');if(bust)bust.onclick=()=>submit(bustTurn(game));
  dialog.querySelector('#calculator-done').onclick=()=>{try{const next=method==='board'?(draft.darts.length?draft:missedVisit(draft)):recordTotal(game,total,finalChoice,dartsUsed);submit(next);}catch(e){error=e.message;draw();}};
  if(focusSelector)dialog.querySelector(finished&&focused?.matches('[data-board-n]')?'#calculator-done':focusSelector)?.focus({preventScroll:true});
 }
 function submit(next){
  if(next===game&&game.mode!=='x01'){dialog.close();return;}
  if(saveVisit(next,false)){dialog.close();render();if(game.mode==='x01')window.scrollTo(0,0);}else{error=storageWarning;draw();}
 }
 function digit(value){
  calculationDigit(numeric,value);
  error='';finalChoice='';dartsUsed=3;draw();
 }
 dialog.addEventListener('keydown',e=>{if(method!=='total'||e.target.tagName==='SELECT')return;if(/^[0-9]$/.test(e.key)||e.key==='+'){e.preventDefault();digit(e.key);}else if(e.key==='Backspace'){e.preventDefault();digit('⌫');}});
 dialog.onclose=()=>dialog.remove();draw();dialog.showModal();
}

const GUIDES={
 x01:{goal:t("Count down from 301, 501, 701 or 1001 to exactly 0 before your opponents."),example:t("With 40 left in double-out, hit D20 to win. Hit single 20 instead and you have 20 left, so D10 finishes. From 141, one route is T20 → T19 → D12. The app shows finishes that fit the darts you have left.")},
 cricket:{goal:t("Close every target before your opponents. In scored Cricket, you also need the highest or tied score."),example:t("T20 closes the 20 row. To close Double, choose Double and Add dart three times; Triple works the same way. No number is needed for these closing marks, and extra hits on those rows add no points. On a closed 20 row, another T20 scores 60 while an opponent still has 20 open. Classic Cricket has no separate Double/Triple rows.")},
 cutthroat:{goal:t("Close every target and finish with the fewest penalty points."),example:t("You have closed 20. Another T20 adds 60 penalty points to each opponent who still has 20 open. Opponents who have closed it receive nothing. Keep your own score as low as possible.")},
 around:{goal:t("Advance through 1–20 and any remaining Double/Triple stages, then hit Bull to win."),example:t("In extended mode, D18 leaves 20 and T18 leaves Double. D19 leaves Double and T19 leaves Triple. D20 leaves Triple and T20 leaves Bull. Skips carry through the final stages, but Bull (25 or 50) must still be hit to win. Classic mode advances one target per hit and goes directly from 20 to Bull.")},
 clock:{goal:t("Hit double 1 through double 20 in order."),example:t("You need D3. Single 3 and T3 do not count. Once you hit D3, your next target is D4, even if you have darts left in the same turn.")},
 shanghai:{goal:t("Hit Shanghai to win immediately, or have the most points after seven rounds."),example:t("In round 4, single 4 scores four, D4 eight and T4 twelve. Hit all three in one turn for Shanghai and an immediate win. Other numbers do not score in this round.")},
 halve:{goal:t("Score the most points over nine targets while avoiding having your score halved."),example:t("You have 80 and the target is 15. T15 adds 45, taking you to 125. Miss the target with all three darts and you drop to 40. On the Double target, any double including bullseye counts; on Triple, any triple counts.")+' '+t('House rule: Bullseye (50) also scores in the Triple round. Outer Bull (25) only scores in the Bull round.')},
 countup:{goal:t("Score the most points over eight turns: 24 darts per player."),example:t("T20 + single 20 + bull (25) scores 60 + 20 + 25 = 105. Every field counts. You do not need to hit a particular number or finish on a double.")},
 baseball:{goal:t("Score the most runs over nine innings."),example:t("In inning 3, single 3 scores one run, D3 two and T3 three. Other numbers score no runs. In the next inning, your target is 4.")},
 killer:{goal:t("Be the last player with lives remaining."),example:t("Your assigned target is 1. Hit D1 to become a killer, then hit D2 to take one life from the player assigned 2. A triple does not count. If another killer hits your double, you lose a life and killer status. Hit your own double again to regain it.")},
 elimination:{goal:t("Reach exactly 301 and reset opponents along the way."),example:t("You have 80 and an opponent has 100. Single 20 takes you to 100 and sends them back to 0. If you go over 301 later in the same turn, the whole turn is cancelled, including that reset.")},
 golf:{goal:t("Take the fewest strokes over nine holes."),example:t("On hole 4, D4 costs one stroke, T4 two, single 4 three and every other field five. Your last dart decides: hit D4 first and choose End turn to keep one stroke. Throw again and miss, and you take five strokes.")}
};
function rules(id=game?.mode||selected){
 const mode=MODES.find(m=>m.id===id);const dialog=document.createElement('dialog');
 dialog.className='rulebook';
 dialog.innerHTML=`<div class="dialog-heading"><h2>${t("Rules")}</h2><button id="close-rules" class="secondary" aria-label="${t("Close rules")}">✕</button></div><label>${t("CHOOSE GAME")}<select id="rule-mode">${MODES.map(m=>`<option value="${m.id}" ${m.id===mode.id?'selected':''}>${m.name}</option>`).join('')}</select></label><div id="rule-content"></div>`;
 app.append(dialog);
 function content(m){const guide=GUIDES[m.id];dialog.querySelector('#rule-content').innerHTML=`<p class="eyebrow rule-tag">${m.tag} · ${['killer','elimination','cutthroat'].includes(m.id)?'2–8':'1–8'} ${t("PLAYERS")}</p><h3 id="rule-name">${m.name}</h3><h4>${t("The aim")}</h4><p>${guide.goal}</p><h4>${t("How to play")}</h4><p id="rule-copy">${m.rules}</p><div class="rule-example"><h4>${t("An example")}</h4><p>${guide.example}</p></div><details><summary>${t("New to darts? Start here")}</summary><p>${t("You normally have three darts per turn. Use the number pad for a turn total, or tap a target once for single, twice for double or three times for triple, then Add dart. The dartboard button opens the hit calculator. Choose Next player when your turn is finished.")}</p><dl><dt>${t('Single')}</dt><dd>${t("The large fields: the number’s face value.")}</dd><dt>${t('Double')} · D</dt><dd>${t("The narrow outer ring: twice the number. D20 = 40.")}</dd><dt>${t('Triple')} · T</dt><dd>${t("The narrow inner ring: three times the number. T20 = 60.")}</dd><dt>Bull</dt><dd>${t("The outer ring around the centre: 25 points.")}</dd><dt>${t('Bullseye')}</dt><dd>${t("The centre: 50 points and counts as double bull.")}</dd></dl><p>${t("Some games count hits, lives or strokes instead of ordinary points. The rules above explain what counts in your selected game.")}</p></details><p class="muted">${t("Local rules may vary. The app follows the variant described here. Tied final scores in round-based games share the win.")}</p>`;}
 content(mode);dialog.showModal();dialog.querySelector('#close-rules').onclick=()=>dialog.close();dialog.onclose=()=>{showRules=false;dialog.remove();};dialog.querySelector('select').onchange=e=>content(MODES.find(m=>m.id===e.target.value));
}

function matchHistory(){
 const dialog=document.createElement('dialog'),opener=document.activeElement;
 dialog.className='match-history-dialog';dialog.setAttribute('aria-labelledby','history-title');
 dialog.innerHTML=`<div class="dialog-heading"><div><p class="eyebrow">OCHE CLUB</p><h2 id="history-title">${t('Match history')}</h2></div><button class="secondary" id="close-history" aria-label="${t('Close')}">✕</button></div><p class="history-description">${t('Your latest 200 completed matches are saved on this device.')}</p><label class="history-search-label" for="history-search">${t('Search players or games')}</label><input type="search" id="history-search" placeholder="${t('Search players or games')}" maxlength="80"><p id="history-count" class="muted" role="status"></p><div id="history-list"></div><div class="history-actions"><button class="secondary" id="clear-history" ${matches.length?'':'disabled'}>${t('Clear match history')}</button></div>`;
 function modeName(record){return record.mode==='x01'?`${record.options.start||501} · X01`:MODES.find(mode=>mode.id===record.mode).name;}
 function variant(record){
  const difficulty=botDifficulty(record);
  return [rulesLabel(record),difficulty?`${BOT_NAME} (${difficultyLabels[difficulty]})`:''].filter(Boolean).join(' · ');
 }
 function rulesLabel(record){
  if(record.mode==='halve')return t(record.options.bullseyeOnTriple?'Bullseye on Triple':'Standard rules');
  if(record.mode==='x01')return `${record.options.start||501} · ${record.options.doubleOut!==false?t('Double out'):t('Straight out')}`;
  if(['around','cricket','cutthroat'].includes(record.mode))return ((record.mode==='around'?isExtendedAround(record):isExtendedCricket(record))?t('Extended rules'):t('Classic rules'))+(record.mode==='cricket'?' · '+cricketRule(record):'');
  return '';
 }
 function finalScore(record,player,index){
  if(['around','clock'].includes(record.mode)){
   if(record.winner.includes(index))return t('Finished');
   const next=target({...record,active:index});return `${t('Next:')} ${next==='Double'?t('Double'):next==='Triple'?t('Triple'):next}`;
  }
  if(record.mode==='killer')return t(player.lives===1?'{count} life':'{count} lives',{count:player.lives});
  return String(player.score);
 }
 function finishText(record){
  const finish=record.winningFinish;
  if(!finish)return t('Winning finish unavailable');
  if(finish.kind==='round')return t('Decided at the end of the final round.');
  const player=record.players[finish.player].name;
  if(finish.kind==='darts')return t('{player} threw {darts}',{player,darts:finish.darts.map(dartLabel).join(' → ')});
  const summary=t(finish.dartsUsed===1?'{player} scored {points} in {count} dart':'{player} scored {points} in {count} darts',{player,points:finish.total,count:finish.dartsUsed});
  const last=finish.finalHit==='double'?t('Double'):finish.finalHit==='bullseye'?t('Bullseye'):finish.finalHit;
  return last?`${summary} · ${t('Final dart: {dart}',{dart:last})}`:summary;
 }
 function draw(){
  const query=dialog.querySelector('#history-search').value.trim().toLocaleLowerCase(LANGUAGE);
  const visible=matches.slice().reverse().filter(record=>[modeName(record),variant(record),...record.players.map(player=>player.name)].some(value=>value.toLocaleLowerCase(LANGUAGE).includes(query)));
  dialog.querySelector('#history-count').textContent=t(matches.length===1?'{count} completed match':'{count} completed matches',{count:matches.length});
  dialog.querySelector('#history-list').innerHTML=visible.length?visible.map(record=>{
   const cricket=['cricket','cutthroat'].includes(record.mode),average=cricket||['x01','countup'].includes(record.mode),date=new Intl.DateTimeFormat(LANGUAGE,{dateStyle:'medium',timeStyle:'short'}).format(new Date(record.completedAt));
   return `<details class="history-card" data-match-id="${esc(record.id)}"><summary><span class="history-card-meta"><strong>${esc(modeName(record))}</strong>${record.imported?`<span class="history-date-unknown">${t('Date unavailable')}</span>`:`<time datetime="${esc(record.completedAt)}">${esc(date)}</time>`}</span><span class="history-winner">✧ ${esc(gameMessage(record))}</span><span class="history-variant">${esc(variant(record))}</span><span class="history-expand">${t('View results')} <span aria-hidden="true">⌄</span></span></summary><div class="history-results"><table><caption class="sr-only">${t('Final results')}</caption><thead><tr><th>${t('PLAYER')}</th><th>${t('Result')}</th>${average?`<th>${t(cricket?'Hits / turn':'3-dart average')}</th>`:''}</tr></thead><tbody>${record.players.map((player,index)=>{
    const avg=cricket?hitAverage(record,index):scoreAverage(record,index);
    return `<tr class="${record.winner.includes(index)?'history-player-winner':''}"><th scope="row">${esc(player.name)}${record.winner.includes(index)?`<small>${t('Winner')}</small>`:''}</th><td>${esc(finalScore(record,player,index))}</td>${average?`<td>${avg===null?'—':averageFormat.format(avg)}</td>`:''}</tr>`;
   }).join('')}</tbody></table><p class="history-finish"><strong>${t('Winning finish')}</strong> ${esc(finishText(record))}</p><p class="muted">${t('Round')} ${record.round}</p></div></details>`;
  }).join(''):`<div class="history-empty"><span aria-hidden="true">◷</span><h3>${matches.length?t('No matches found'):t('Your next win starts here.')}</h3><p>${matches.length?t('Try another player name or game.'):t('Finish a game to see its results here.')}</p></div>`;
  dialog.querySelector('#clear-history').disabled=!matches.length;
 }
 app.append(dialog);draw();dialog.showModal();dialog.querySelector('#close-history').focus();
 dialog.querySelector('#close-history').onclick=()=>dialog.close();
 dialog.onclose=()=>{dialog.remove();if(opener?.isConnected)opener.focus({preventScroll:true});};
 dialog.querySelector('#history-search').oninput=draw;
 dialog.querySelector('#clear-history').onclick=()=>confirmAction({title:t('Clear match history?'),description:t('This deletes completed matches. Your current game is kept.'),accept:t('Clear history'),cancel:t('Keep history'),destructive:true,onConfirm:()=>{
  const keptGame=game?.winner&&!game.historyRecorded?{...game,historyRecorded:true}:game;
  if(!commitState(keptGame,history,[]))return false;
  draw();return true;
 }});
}
function languageSettings(){
 const dialog=document.createElement('dialog');dialog.className='language-dialog';
 dialog.innerHTML=`<div class="dialog-heading"><h2>${t('App language')}</h2><button class="secondary" id="close-language" aria-label="${t('Close')}">✕</button></div><p>${t('Choose your language. System follows your device or Android app language.')}</p><label for="app-language">${t('Language')}</label><select id="app-language"><option value="system">${t('System language')}</option>${LANGUAGES.map(language=>`<option value="${language.code}" lang="${language.code}">${esc(language.name)}</option>`).join('')}</select><p role="alert" id="language-error"></p><button class="primary" id="save-language">${t('Apply language')}</button>`;
 app.append(dialog);dialog.querySelector('#app-language').value=languagePreference();
 dialog.querySelector('#close-language').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();
 dialog.querySelector('#save-language').onclick=()=>{if(saveLanguagePreference(dialog.querySelector('#app-language').value))location.reload();else dialog.querySelector('#language-error').textContent=t('Your language could not be saved. Please try again.');};
 dialog.showModal();
}

function about(){
 const dialog=document.createElement('dialog');dialog.innerHTML=`<div class="dialog-heading"><h2>Oche Club</h2><button class="secondary" id="close-about" aria-label="${t("Close")}">✕</button></div><p class="eyebrow about-version">VERSION 1.0.37 · ${t("PLAY AT THE SAME BOARD")}</p><h3>${t("Your game stays with you")}</h3><p>${t("No ads, accounts, subscriptions or in-app purchases. Games and names stay on this device. The app sends us no information and uses no analytics or advertising tools.")}</p><h3>${t("Privacy and your data")}</h3><p>${t("Player names, your current game, undo history and completed matches are stored on this device. Do not use sensitive information as player names. Data is not synced to other devices. Delete it below or clear the app’s storage in Android settings. Uninstalling also removes the app’s local data.")}</p><p id="privacy-error" role="alert"></p><button class="secondary" id="clear-data">${t("Delete all saved data")}</button><p class="muted">${t("Local rules vary. See the rulebook for the variants we use. Barlow Condensed and DM Sans are used under the SIL Open Font License.")}</p>`;
 app.append(dialog);dialog.showModal();dialog.querySelector('#close-about').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.querySelector('#clear-data').onclick=()=>confirmAction({title:t('Delete saved data?'),description:t('This removes the saved game, player names, undo history and match history from this device.'),accept:t('Delete data'),cancel:t('Keep data'),destructive:true,onConfirm:()=>{if(!commitState(null,[],[]))return false;dialog.close();landing();return true;}});
}
window.ocheClubBack=()=>{const d=[...document.querySelectorAll('dialog[open]')].at(-1);if(d){d.close();return true;}if(screen==='setup'){landing();return true;}if(screen==='home'&&continuingGroup){returnToMatch();return true;}if(typeof window.OcheApp?.close==='function'){confirmCloseApp();return true;}return false;};
function render(){if(game)gameView();else landing();}
// Archive a completed game from an older app once; active old games keep playing.
if(game?.winner&&!game.historyRecorded){
 const recoveryWarning=storageWarning;
 if(commitState(game,history,matches,{imported:true}))storageWarning=recoveryWarning;
}
render();
