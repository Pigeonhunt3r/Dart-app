import {MODES,ROUND_LIMITS} from './engine.js';
import {botDifficulty} from './bot.js';

export const MAX_MATCHES=200;
const modes=new Set(MODES.map(mode=>mode.id));
export const matchId=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;

function readFinish(finish,playerCount,mode){
 if(finish?.kind==='round'&&Object.hasOwn(ROUND_LIMITS,mode))return {kind:'round'};
 const player=finish?.player;
 if(!Number.isInteger(player)||player<0||player>=playerCount)return undefined;
 if(finish.kind==='total'&&mode==='x01'){
  const {total,dartsUsed,finalHit}=finish;
  if(!Number.isInteger(total)||total<1||total>180||![1,2,3].includes(dartsUsed))return undefined;
  const knownHit=['double','bullseye'].includes(finalHit)||(typeof finalHit==='string'&&/^D([1-9]|1\d|20)$/.test(finalHit));
  return {kind:'total',player,total,dartsUsed,...(knownHit?{finalHit}:{})};
 }
 if(finish.kind!=='darts'||!Array.isArray(finish.darts)||finish.darts.length<1||finish.darts.length>3)return undefined;
 const darts=[];
 for(const dart of finish.darts){
  if(!dart)return undefined;
  const {n,m,category,anyRing}=dart;
  const ring=m===2?'double':m===3?'triple':null;
  if(anyRing!==undefined){
   const cricketRing=['cricket','cutthroat'].includes(mode)&&n===null&&category===ring;
   const aroundRing=mode==='around'&&n===1&&category===undefined;
   if(!ring||anyRing!==ring||(!cricketRing&&!aroundRing))return undefined;
   darts.push(cricketRing?{n,m,category,anyRing}:{n,m,anyRing});
  }else{
   if(!Number.isInteger(n)||n<0||(n>20&&n!==25)||![1,2,3].includes(m)||(n===0&&m!==1)||(n===25&&m===3))return undefined;
   if(category!==undefined&&(!ring||category!==ring||n<1||n>20||!['cricket','cutthroat'].includes(mode)))return undefined;
   darts.push(category?{n,m,category}:{n,m});
  }
 }
 return {kind:'darts',player,darts};
}

/** Keep final results, rather than a second copy of the game's Undo stack. */
function result(game,id,completedAt,{imported=game.imported===true}={}){
 const winningFinish=readFinish(game.winningFinish,game.players.length,game.mode);
 const difficulty=game.players.length===2?botDifficulty(game):null;
 return {
  id,completedAt,...(imported?{imported:true}:{}),mode:game.mode,options:structuredClone(game.options||{}),round:game.round,
  ...(difficulty?{vsBot:true,botDifficulty:difficulty}:{}),
  winner:[...game.winner],...(winningFinish?{winningFinish}:{}),
  players:game.players.map(player=>({
   name:player.name,score:player.score,marks:structuredClone(player.marks||{}),
   progress:player.progress,lives:player.lives,target:player.target,
   ...(player.scoringStats?{scoringStats:{...player.scoringStats}}:{}),
   ...(player.hitStats?{hitStats:{...player.hitStats}}:{})
  }))
 };
}

/** Old saves have no archive. Ignore damaged entries without losing the game. */
export function readMatchHistory(value){
 if(!Array.isArray(value))return [];
 const records=new Map();
 for(const entry of value){
  if(!entry||typeof entry.id!=='string'||!entry.id||!modes.has(entry.mode)||typeof entry.completedAt!=='string'||!Number.isFinite(Date.parse(entry.completedAt))||!Number.isInteger(entry.round)||entry.round<1)continue;
  if(!Array.isArray(entry.players)||entry.players.length<1||entry.players.length>8||entry.players.some(player=>!player||typeof player.name!=='string'||!player.name.trim()||player.name.length>24||!Number.isFinite(player.score)||player.score<0))continue;
  if(!Array.isArray(entry.winner)||!entry.winner.length||entry.winner.some(index=>!Number.isInteger(index)||index<0||index>=entry.players.length)||new Set(entry.winner).size!==entry.winner.length)continue;
  records.set(entry.id,result(entry,entry.id,entry.completedAt));
 }
 return [...records.values()].slice(-MAX_MATCHES);
}

/** The live game and archive must be committed together by the storage adapter. */
export function prepareMatchState(records,previous,next,{now=()=>new Date().toISOString(),newId=matchId,imported=false}={}){
 if(!next)return {game:null,matches:records};
 const game={...next,matchId:next.matchId||previous?.matchId||newId()};
 // A cleared result must stay out of history, including any result it displaced.
 if(game.winner!==null&&game.historyRecorded){
  if(game.evictedMatch&&!records.some(record=>record.id===game.matchId))delete game.evictedMatch;
  return {game,matches:records};
 }
 const matches=records.filter(record=>record.id!==game.matchId);
 delete game.evictedMatch;
 if(game.winner===null){
  if(previous?.matchId===game.matchId&&matches.length<records.length&&previous.evictedMatch){
   const [evicted]=readMatchHistory([previous.evictedMatch]);
   if(evicted&&evicted.id!==game.matchId&&!matches.some(record=>record.id===evicted.id))matches.unshift(evicted);
  }
  game.historyRecorded=false;
  return {game,matches};
 }
 matches.push(result(game,game.matchId,now(),{imported}));
 // Keep the evicted result with the active game for as long as Undo can restore it.
 if(matches.length>MAX_MATCHES)game.evictedMatch=matches.at(-MAX_MATCHES-1);
 game.historyRecorded=true;
 return {game,matches:matches.slice(-MAX_MATCHES)};
}
