import {MODES} from './engine.js';

export const MAX_MATCHES=200;
const modes=new Set(MODES.map(mode=>mode.id));
export const matchId=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** Keep final results, rather than a second copy of the game's Undo stack. */
function result(game,id,completedAt,{imported=game.imported===true}={}){
 return {
  id,completedAt,...(imported?{imported:true}:{}),mode:game.mode,options:structuredClone(game.options||{}),round:game.round,
  winner:[...game.winner],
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
 if(game.winner===null){
  // Correcting a winning dart with Undo also retracts that result.
  return {game:{...game,historyRecorded:false},matches:records.filter(record=>record.id!==game.matchId)};
 }
 // This marker also prevents cleared history from returning after a restart.
 if(game.historyRecorded)return {game,matches:records};
 const matches=[...records.filter(record=>record.id!==game.matchId),result(game,game.matchId,now(),{imported})].slice(-MAX_MATCHES);
 return {game:{...game,historyRecorded:true},matches};
}
