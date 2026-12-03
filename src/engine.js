import {t} from './i18n.js';
export const MODES=[
{id:'x01',name:'501 & X01',tag:t("The classic"),icon:'01',description:t("301, 501, 701 or 1001. Reach exactly zero."),rules:t("Subtract each score from your starting total and reach exactly 0. In double-out, your last dart must be a double, including bullseye. Going below 0, leaving 1 in double-out, or finishing on the wrong field is a bust: every point from that turn is cancelled.")},
{id:'cricket',name:t('Cricket'),tag:t("Tactical"),icon:'✳',description:t("Close 15–20, Double, Triple and Bull."),rules:t("First to close every row wins immediately. Points do not decide the winner. Scored Cricket rules: Extended Cricket has nine rows: 15, 16, 17, 18, 19, 20, Double, Triple and Bull. Close each row with three marks. On a number, single/double/triple gives one/two/three marks. Choose Double or Triple and Add dart for one closing mark without choosing a number. Those two rows award no extra points. One dart counts toward one row only. Bullseye gives two Bull marks. Extra hits on numbers and Bull score while an opponent has that row open. Close all rows and have at least as many points as every opponent to win. Classic mode uses the six numbers and Bull without separate Double/Triple rows.")},
{id:'cutthroat',name:t('Cut-throat Cricket'),tag:t("Tactical"),icon:'⚔',description:t("Cricket with penalty points for your opponents."),rules:t("Use the same targets and one-row-per-dart choice as Cricket. Extra hits on numbers and Bull add penalty points to each opponent whose row is still open. Close every row and have the fewest penalty points to win; a tie is enough. Extended mode adds separate Double and Triple rows before Bull. Choose Double or Triple and Add dart for one closing mark without choosing a number; those two rows award no extra points. Classic mode has only 15–20 and Bull.")},
{id:'around',name:t("Around the World"),tag:t("Precision"),icon:'◎',description:t("Advance through 1–20, then Double, Triple and Bull."),rules:t("Follow 1–20, then Double, Triple and Bull. On your current numbered target, a single advances one target, a double two and a triple three, including across the final Double and Triple stages. D20 leaves Triple; T20 leaves Bull. If Double or Triple remains, hit any numbered field of that ring to advance one stage. Bull (25 or 50) must always be hit to win. Classic mode advances one target per hit through 1–20, then Bull.")},
{id:'clock',name:t("Around the Doubles"),tag:t("Precision"),icon:'◷',description:t("All 20 doubles. The ultimate practice round."),rules:t("Hit double 1 through double 20 in order. Only your current double counts. The first player to reach and hit double 20 wins.")},
{id:'shanghai',name:t('Shanghai'),tag:t("7 rounds"),icon:'✧',description:t("Single, double and triple on the same number."),rules:t("Play seven rounds with targets 1 through 7. Only the current target scores. Hit its single, double and triple in the same turn for Shanghai and an immediate win. Otherwise, the highest score after seven rounds wins. Tied scores share the win.")},
{id:'halve',name:t('Halve-it'),tag:t("9 rounds"),icon:'½',description:t("Hit the target or halve your score."),rules:t("Start at 40. The targets are 15, 16, double, 17, 18, triple, 19, 20 and bull. Only hits on the target score. If all three darts miss the target, halve your score, rounding down. The highest score after nine rounds wins.")},
{id:'countup',name:t('Count Up'),tag:t("8 rounds"),icon:'↑',description:t("24 darts. How many points can you score?"),rules:t("Every point counts. Each player has eight turns of three darts. The highest total wins. Tied scores share the win.")},
{id:'baseball',name:t('Baseball'),tag:t('9 innings'),icon:'◇',description:t("Nine innings. Score runs on the inning number."),rules:t("In innings 1 through 9, aim for the inning number. A single scores one run, a double two and a triple three. Other fields score nothing. The most runs after nine innings wins. Ties share the win.")},
{id:'killer',name:t('Killer'),tag:t("Survival"),icon:'ϟ',description:t("Become a killer and take your opponents’ lives."),rules:t("Players receive different targets starting at 1, and three lives each. Hit your own double to become a killer. Then each dart in an opponent’s double takes one of their lives. A killer who loses a life also loses killer status: hit your own double again to regain it. The last survivor wins.")},
{id:'elimination',name:t('Elimination'),tag:t("Race to 301"),icon:'⊘',description:t("Reach 301 and reset your opponents’ scores."),rules:t("Build your score from 0 to exactly 301. After each dart, reset any opponent whose score matches your new score to 0. Going over 301 busts the whole turn: your score and every affected opponent’s score return to their values at the start of the turn. The first to reach 301 wins.")},
{id:'golf',name:t('Golf'),tag:t("9 holes"),icon:'⚑',description:t("The fewest strokes over nine holes wins."),rules:t("Holes 1 through 9 use the hole number as their target. A double costs 1 stroke, a triple 2, a single 3 and a miss 5. Your LAST dart determines the hole’s score. Stop your turn early to keep a good result. The fewest strokes after nine holes wins.")}
];
export function createGame(mode,names,options={},starter=0){
 if(!MODES.some(m=>m.id===mode))throw Error(t("Unknown game"));
 if(!Array.isArray(names)||names.length<1||names.length>8)throw Error(t("Choose 1–8 players"));
 if(['killer','elimination','cutthroat'].includes(mode)&&names.length<2)throw Error(t("This game needs at least two players"));
 const playerNames=Array.from(names,name=>typeof name==='string'?name.trim():'');
 if(playerNames.some(name=>!name))throw Error(t('Enter a name for every player (at least one non-space character).'));
 if(playerNames.some(name=>name.length>24))throw Error(t('Player names must be 24 characters or fewer.'));
 if(!Number.isInteger(starter)||starter<0||starter>=playerNames.length)throw Error(t('Choose who throws first.'));
 const start=[301,501,701,1001].includes(Number(options.start))?Number(options.start):501;
 return {mode,options:{start,doubleOut:options.doubleOut!==false,...(mode==='around'?{aroundVariant:options.aroundVariant==='classic'?'classic':'extended'}:{}),...(['cricket','cutthroat'].includes(mode)?{cricketVariant:options.cricketVariant==='classic'?'classic':'extended'}:{}),...(mode==='cricket'?{cricketWin:options.cricketWin==='points'?'points':'close'}:{}),...(mode==='halve'?{bullseyeOnTriple:options.bullseyeOnTriple!==false}:{})},players:playerNames.map((name,i)=>({name,score:mode==='x01'?start:mode==='halve'?40:0,marks:{},progress:1,lives:3,killer:false,target:i+1,...(['x01','countup'].includes(mode)?{scoringStats:{points:0,darts:0}}:{}),...(['cricket','cutthroat'].includes(mode)?{hitStats:{hits:0,darts:0}}:{})})),starter,active:starter,round:1,darts:[],winner:null,message:'',turnStart:null};
}
export const points=d=>d.anyRing?0:d.n*d.m;
export const ROUND_LIMITS=Object.freeze({shanghai:7,halve:9,countup:8,baseball:9,golf:9});
const hasScoringStats=player=>Number.isInteger(player?.scoringStats?.points)&&player.scoringStats.points>=0&&Number.isInteger(player.scoringStats.darts)&&player.scoringStats.darts>=0;
/** Three-dart average for tracked games. Older saves have no reliable dart count. */
export function scoreAverage(game,playerIndex=game.active){
 const player=game.players?.[playerIndex];
 return ['x01','countup'].includes(game.mode)&&hasScoringStats(player)&&player.scoringStats.darts>0?3*player.scoringStats.points/player.scoringStats.darts:null;
}
function addScoringStats(player,scored,darts){
 if(hasScoringStats(player)){player.scoringStats.points+=scored;player.scoringStats.darts+=darts;}
}

const hasHitStats=player=>Number.isInteger(player?.hitStats?.hits)&&player.hitStats.hits>=0&&Number.isInteger(player.hitStats.darts)&&player.hitStats.darts>=player.hitStats.hits;
/** Successful Cricket target darts per three darts; multipliers still count once. */
export function hitAverage(game,playerIndex=game.active){
 const player=game.players?.[playerIndex];
 return ['cricket','cutthroat'].includes(game.mode)&&hasHitStats(player)&&player.hitStats.darts>0?3*player.hitStats.hits/player.hitStats.darts:null;
}
function addHitStats(player,hits,darts){if(hasHitStats(player)){player.hitStats.hits+=hits;player.hitStats.darts+=darts;}}

export const isExtendedAround=g=>g.options?.aroundVariant==='extended';
export const isExtendedCricket=g=>['cricket','cutthroat'].includes(g.mode)&&g.options?.cricketVariant==='extended';
export const isClosingCricket=g=>g.mode==='cricket'&&g.options?.cricketWin==='close';
export const cricketTargets=g=>isExtendedCricket(g)?[15,16,17,18,19,20,'double','triple',25]:[15,16,17,18,19,20,25];
export const targetLabel=value=>value==='double'?t('Double'):value==='triple'?t('Triple'):value===25||value==='Bull'?'Bull':String(value);
export function target(g){
 if(g.mode==='around'){
  const progress=g.players[g.active].progress;
  return isExtendedAround(g)?({21:'Double',22:'Triple',23:'Bull'}[progress]??progress):progress===21?'Bull':progress;
 }
 if(g.mode==='clock')return 'D'+g.players[g.active].progress;
 if(g.mode==='halve')return [15,16,'Double',17,18,'Triple',19,20,'Bull'][g.round-1];
 if(['shanghai','baseball','golf'].includes(g.mode))return g.round;
 if(g.mode==='killer')return 'D'+g.players[g.active].target;
 return null;
}
export function gameMessage(state){
 if(state.winner!==null)return t(state.winner.length===1?'{players} wins!':'{players} win!',{players:state.winner.map(i=>state.players[i].name).join(' & ')});
 if(state.message?.startsWith('Bust!')||state.darts?.some(dart=>dart.bust))return t('Bust! Points from this turn are cancelled.');
 return state.message||'';
}
function finish(g,indices,finishDetail={kind:'darts',player:g.active,darts:structuredClone(g.darts)}){
 g.winner=indices;
 g.winningFinish=finishDetail;
 g.message=gameMessage(g);
}
function evaluateCricket(g){
 const targets=cricketTargets(g);
 const winners=g.players.map((player,index)=>targets.every(n=>(player.marks[n]||0)>=3)&&(isClosingCricket(g)||g.players.every(other=>g.mode==='cricket'?player.score>=other.score:player.score<=other.score))?index:-1).filter(index=>index>=0);
 if(winners.length)finish(g,winners);
}
export function throwDart(state,n,m=1,category='number'){
 if(state.winner!==null||state.darts.length>=3) return state;
 const ringOnly=n===null&&isExtendedCricket(state)&&((category==='double'&&m===2)||(category==='triple'&&m===3));
 if(!ringOnly&&(!Number.isInteger(n)||![0,...Array.from({length:20},(_,i)=>i+1),25].includes(n)||![1,2,3].includes(m)||(n===25&&m===3)||(n===0&&m!==1)))throw Error(t("Invalid dart"));
 if(!['number','double','triple'].includes(category)||(category!=='number'&&(!isExtendedCricket(state)||(!ringOnly&&(n<1||n>20))||m!==(category==='double'?2:3))))throw Error(t('Choose a double or triple that matches the selected row.'));
 const g=structuredClone(state);if(!g.turnStart)g.turnStart=structuredClone(g.players);
 const d=category==='number'?{n,m}:{n,m,category,...(ringOnly?{anyRing:category}:{})};g.darts.push(d);g.message='';const p=g.players[g.active],v=points(d);
 if(g.mode==='x01'){
  const left=p.score-v;
  if(left<0||(g.options.doubleOut&&left===1)||(left===0&&g.options.doubleOut&&m!==2)){
   g.players=structuredClone(g.turnStart);addScoringStats(g.players[g.active],0,3);g.message="Bust! Points from this turn are cancelled.";while(g.darts.length<3)g.darts.push({n:0,m:1,bust:true});
  }else {p.score=left;addScoringStats(p,v,1);if(left===0)finish(g,[g.active]);}
 }else if(['cricket','cutthroat'].includes(g.mode)){
  addHitStats(p,category!=='number'||n>=15?1:0,1);
  if(category!=='number'||n>=15){const row=category==='number'?n:category,marks=category==='number'?m:1,old=p.marks[row]||0,extra=Math.max(0,old+marks-3),scored=category==='number'?extra*n:0;p.marks[row]=Math.min(3,old+marks);
   if(g.mode==='cricket'){if(g.players.some((q,i)=>i!==g.active&&(q.marks[row]||0)<3))p.score+=scored;}
   else g.players.forEach((q,i)=>{if(i!==g.active&&(q.marks[row]||0)<3)q.score+=scored;});
  }evaluateCricket(g);
 }else if(g.mode==='around'){
  if(isExtendedAround(g)){
   if(p.progress<=20&&n===p.progress)p.progress=Math.min(23,p.progress+m);
   else if(p.progress===21&&n>=1&&n<=20&&m===2)p.progress=22;
   else if(p.progress===22&&n>=1&&n<=20&&m===3)p.progress=23;
   else if(p.progress===23&&n===25)p.progress=24;
   if(p.progress>23)finish(g,[g.active]);
  }else{if(n===(p.progress===21?25:p.progress))p.progress++;if(p.progress>21)finish(g,[g.active]);}
 }else if(g.mode==='clock'){
  if(n===p.progress&&m===2)p.progress++;
  if(p.progress>20)finish(g,[g.active]);
 }else if(g.mode==='shanghai'){
  if(n===g.round)p.score+=v;
  if([1,2,3].every(mult=>g.darts.some(x=>x.n===g.round&&x.m===mult)))finish(g,[g.active]);
 }else if(g.mode==='countup'){p.score+=v;addScoringStats(p,v,1);}
 else if(g.mode==='baseball'){if(n===g.round)p.score+=m;}
 else if(g.mode==='killer'){
  if(m===2){if(n===p.target)p.killer=true;else if(p.killer){g.players.forEach((q,i)=>{if(i!==g.active&&q.target===n&&q.lives>0){q.lives--;q.killer=false;}});}}
  const alive=g.players.map((q,i)=>q.lives>0?i:-1).filter(i=>i>=0);if(alive.length===1)finish(g,alive);
 }else if(g.mode==='elimination'){
  if(p.score+v>301){g.players=structuredClone(g.turnStart);g.message="Bust! The whole turn is cancelled.";while(g.darts.length<3)g.darts.push({n:0,m:1,bust:true});}
  else{p.score+=v;if(v>0)g.players.forEach((q,i)=>{if(i!==g.active&&q.score===p.score)q.score=0;});if(p.score===301)finish(g,[g.active]);}
 }
 return g;
}
export function halveHit(game,dart){
 const wanted=target(game);
 return wanted==='Double'?dart.m===2:wanted==='Triple'?(dart.m===3||(game.options?.bullseyeOnTriple===true&&dart.n===25&&dart.m===2)):wanted==='Bull'?dart.n===25:dart.n===wanted;
}
export function endTurn(state){
 if(state.winner!==null||state.darts.length===0)return state;
 const g=structuredClone(state),p=g.players[g.active];
 if(g.mode==='halve'){const hits=g.darts.filter(d=>halveHit(g,d));p.score=hits.length?p.score+hits.reduce((s,d)=>s+points(d),0):Math.floor(p.score/2);}
 if(['cricket','cutthroat'].includes(g.mode))addHitStats(p,0,Math.max(0,3-g.darts.length));
 if(g.mode==='golf'){const d=g.darts.at(-1);p.score+=d.n===g.round?({1:3,2:1,3:2}[d.m]):5;}
 const starter=g.starter??0;
 const order=[starter,...Array.from(g.players.keys()).filter(index=>index!==starter)];
 const current=order.indexOf(g.active);
 let next=current;
 do{next=(next+1)%order.length;}while(g.mode==='killer'&&g.players[order[next]].lives===0);
 if(next<=current){
  if(g.round===ROUND_LIMITS[g.mode]){
   const scores=g.players.map(player=>player.score),best=g.mode==='golf'?Math.min(...scores):Math.max(...scores);
   finish(g,scores.flatMap((score,index)=>score===best?[index]:[]),{kind:'round'});
   return g;
  }
  g.round++;
 }
 g.active=order[next];g.darts=[];g.turnStart=null;g.message='';return g;
}
/** Confirm one X01 visit, including a partial board entry, as a single saved action. */
export function completeVisit(state){
 if(state.mode!=='x01'||state.winner!==null||!state.darts.length)return state;
 const player=state.players[state.active],before=state.turnStart?.[state.active]?.score??player.score;
 const bust=state.message?.startsWith('Bust!')||state.darts.some(dart=>dart.bust);
 let completed=state;
 while(completed.darts.length<3)completed=throwDart(completed,0,1);
 const next=endTurn(completed);
 next.lastVisit={player:state.active,name:player.name,score:player.score,total:before-player.score,bust:Boolean(bust)};
 return next;
}
/** Around only needs the ring at its final Double/Triple stages. */
export function throwAroundRing(state,m){
 if(state.mode!=='around'||![2,3].includes(m))throw Error(t('Invalid dart'));
 const progress=state.players[state.active].progress;
 const next=throwDart(state,progress<=20?progress:1,m);
 if(next!==state&&progress>20)next.darts.at(-1).anyRing=m===2?'double':'triple';
 return next;
}
export function dartLabel(d){if(d.totalEntry)return t('Total')+' '+d.total;if(d.notThrown||d.bust)return '—';if(d.anyRing)return targetLabel(d.anyRing);const label=d.n===0?t("Miss"):d.n===25?(d.m===2?t('Bullseye'):'Bull'):(d.m===3?'T':d.m===2?'D':'')+d.n;return d.category&&d.category!=='number'?label+' · '+targetLabel(d.category):label;}
// Shortest possible checkout using the darts left in this turn. Bullseye is a double.
export function checkout(score,dartsLeft=3,doubleOut=true){
 if(!Number.isInteger(score)||score<=0||dartsLeft<1)return null;
 const singles=Array.from({length:20},(_,i)=>({n:20-i,m:1}));
 const doubles=Array.from({length:20},(_,i)=>({n:20-i,m:2}));
 const triples=Array.from({length:20},(_,i)=>({n:20-i,m:3}));
 const bull={n:25,m:2},outerBull={n:25,m:1};
 const finishes=doubleOut?[...doubles,bull]:[...singles,...doubles,...triples,outerBull,bull];
 const setups=[...triples,...singles,...doubles,outerBull,bull];
 function find(left,count){
  if(count===1){const d=finishes.find(d=>points(d)===left);return d?[d]:null;}
  for(const d of setups){const remain=left-points(d);if(remain<(doubleOut?2:1)||remain>60*(count-2)+(doubleOut?50:60))continue;
   const route=find(remain,count-1);if(route)return[d,...route];
  }return null;
 }
 for(let count=1;count<=Math.min(dartsLeft,3);count++){const route=find(score,count);if(route)return route;}
 return null;
}

/** A selection of legal checkouts, including distinct openers and bull routes. */
export function checkoutOptions(score,dartsLeft=3,doubleOut=true,limit=6){
 const best=checkout(score,dartsLeft,doubleOut);
 if(!best)return [];
 limit=Math.max(1,Math.min(24,Math.floor(limit)||6));
 const shots=[...Array.from({length:20},(_,i)=>({n:20-i,m:3})),...Array.from({length:20},(_,i)=>({n:20-i,m:1})),...Array.from({length:20},(_,i)=>({n:20-i,m:2})),{n:25,m:1},{n:25,m:2}];
 const finishes=shots.filter(d=>!doubleOut||d.m===2);
 const all=[];
 function routes(left,count,prefix){
  if(count===1){for(const d of finishes)if(points(d)===left)all.push([...prefix,d]);return;}
  for(const d of shots){const remain=left-points(d);if(remain<(doubleOut?2:1)||remain>60*(count-2)+(doubleOut?50:60))continue;routes(remain,count-1,[...prefix,d]);}
 }
 for(let count=1;count<=Math.min(3,dartsLeft);count++)routes(score,count,[]);
 const key=r=>r.map(d=>`${d.n}:${d.m}`).join('|');
 const chosen=[best],used=new Set([key(best)]);
 function add(route){if(route&&chosen.length<limit&&!used.has(key(route))){chosen.push(route);used.add(key(route));}}
 // Show a bull alternative when one is legal, then vary opening and finishing targets.
 add(all.find(r=>r.some(d=>d.n===25)&&!used.has(key(r))));
 const signatures=new Set(chosen.map(r=>key([r[0],r.at(-1)])));
 for(const route of all){const signature=key([route[0],route.at(-1)]);if(!signatures.has(signature)){add(route);signatures.add(signature);}}
 for(const route of all)add(route);
 return chosen;
}

export function bustTurn(state){
 if(!['x01','elimination'].includes(state.mode)||state.winner!==null)return state;
 const g=structuredClone(state);
 if(g.turnStart)g.players=structuredClone(g.turnStart);
 g.turnStart??=structuredClone(g.players);
 if(g.mode==='x01')addScoringStats(g.players[g.active],0,3);
 while(g.darts.length<3)g.darts.push({n:0,m:1,bust:true});
 g.message="Bust! Points from this turn are cancelled.";
 return g;
}
function possibleTotals(count){
 let totals=new Set([0]);
 const values=[0,25,50,...Array.from({length:20},(_,i)=>i+1).flatMap(n=>[n,n*2,n*3])];
 for(let i=0;i<count;i++)totals=new Set([...totals].flatMap(total=>values.map(value=>total+value)));
 return totals;
}
const TOTALS_BY_DARTS=Array.from({length:4},(_,count)=>possibleTotals(count));
const TURN_TOTALS=TOTALS_BY_DARTS[3],SETUP_TOTALS=TOTALS_BY_DARTS[2];
/** Manual entry is a full visit, so the unknown darts cannot be used for target games. */
export function recordTotal(state,total,finalHit='',dartsUsed=3){
 if(!['x01','countup'].includes(state.mode))throw Error(t("This game needs the exact fields hit. Use the dartboard."));
 if(state.winner!==null||state.darts.length)throw Error(t("Enter a turn total only at the start of a turn."));
 if(!Number.isInteger(total)||total<0||total>180||!TURN_TOTALS.has(total))throw Error(t("Enter a possible score from 0 to 180 using up to three darts."));
 if(!Number.isInteger(dartsUsed)||dartsUsed<1||dartsUsed>3)throw Error(t('Choose 1, 2 or 3 darts for the checkout.'));
 const remaining=state.mode==='x01'?state.players[state.active].score-total:null;
 if(dartsUsed!==3&&remaining!==0)throw Error(t('Only a checkout can use fewer than three darts for a turn total.'));
 const g=structuredClone(state),p=g.players[g.active];g.turnStart=structuredClone(g.players);
 g.darts=[{n:0,m:1,totalEntry:true,total,dartsUsed},{n:0,m:1,notThrown:true},{n:0,m:1,notThrown:true}];g.message='';
 if(g.mode==='countup'){p.score+=total;addScoringStats(p,total,3);return g;}
 if(remaining<0||(g.options.doubleOut&&remaining===1))return bustTurn(g);
 if(remaining===0){
  if(g.options.doubleOut){
   const exactDouble=/^D([1-9]|1\d|20)$/.exec(finalHit);
   if(!exactDouble&&!['double','bullseye','other'].includes(finalHit))throw Error(t("Choose what the final dart hit."));
   const finishes=exactDouble?[Number(exactDouble[1])*2]:finalHit==='bullseye'?[50]:finalHit==='double'?Array.from({length:20},(_,i)=>(i+1)*2):[];
   if(!finishes.some(value=>SETUP_TOTALS.has(total-value)))return bustTurn(g);
   if(!finishes.some(value=>TOTALS_BY_DARTS[dartsUsed-1].has(total-value)))throw Error(t('That checkout is not possible with the selected dart count.'));
  }else if(!TOTALS_BY_DARTS[dartsUsed].has(total))throw Error(t('That checkout is not possible with the selected dart count.'));
 }
 p.score=remaining;addScoringStats(p,total,dartsUsed);
 if(remaining===0)finish(g,[g.active],{kind:'total',player:g.active,total,dartsUsed,...(g.options.doubleOut?{finalHit}:{})});
 return g;
}
