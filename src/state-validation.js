import {MODES,ROUND_LIMITS} from './engine.js';
import {readMatchHistory} from './match-history.js';

export const MAX_UNDO=200;
const modes=new Set(MODES.map(mode=>mode.id));
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const within=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;

function validPlayer(player){
 return object(player)&&typeof player.name==='string'&&player.name.trim().length>0&&player.name.length<=24
  &&within(player.score,0,Number.MAX_SAFE_INTEGER)&&within(player.progress,1,24)
  &&within(player.lives,0,3)&&within(player.target,1,20)&&typeof player.killer==='boolean'
  &&object(player.marks)&&Object.values(player.marks).every(marks=>within(marks,0,3));
}

function validDart(dart){
 if(!object(dart)||!within(dart.m,1,3))return false;
 if(dart.totalEntry===true)return within(dart.total,0,180)&&(dart.dartsUsed===undefined||within(dart.dartsUsed,1,3));
 const ring=dart.m===2?'double':dart.m===3?'triple':null;
 if(dart.n===null)return ring!==null&&dart.category===ring&&dart.anyRing===ring;
 if(dart.n===0)return dart.m===1;
 if(dart.n===25)return dart.m<=2;
 return within(dart.n,1,20);
}

function validGame(game){
 if(!object(game)||!modes.has(game.mode)||!object(game.options))return false;
 const {players,darts,winner,turnStart,lastVisit,lastBotVisit}=game;
 if(!Array.isArray(players)||!within(players.length,1,8)||!players.every(validPlayer))return false;
 if(['killer','elimination','cutthroat'].includes(game.mode)&&players.length<2)return false;
 if(game.mode==='killer'&&!players.some(player=>player.lives>0))return false;
 if(game.vsBot!==undefined&&(game.vsBot!==true||players.length!==2))return false;
 if(!within(game.active,0,players.length-1)||!within(game.round,1,ROUND_LIMITS[game.mode]??Number.MAX_SAFE_INTEGER))return false;
 if(game.starter!==undefined&&!within(game.starter,0,players.length-1))return false;
 if(!Array.isArray(darts)||darts.length>3||!darts.every(validDart))return false;
 if(winner!==null&&(!Array.isArray(winner)||!winner.length||new Set(winner).size!==winner.length||!winner.every(index=>within(index,0,players.length-1))))return false;
 if(turnStart!=null&&(!Array.isArray(turnStart)||turnStart.length!==players.length||!turnStart.every((player,index)=>validPlayer(player)&&player.name===players[index].name)))return false;
 if(game.mode==='x01'&&![301,501,701,1001].includes(game.options.start))return false;
 if(game.matchId!==undefined&&(typeof game.matchId!=='string'||!game.matchId))return false;
 if(game.historyRecorded!==undefined&&typeof game.historyRecorded!=='boolean')return false;
 if(lastVisit!=null&&(!object(lastVisit)||typeof lastVisit.name!=='string'||!Number.isSafeInteger(lastVisit.score)||!Number.isSafeInteger(lastVisit.total)))return false;
 if(lastBotVisit!==undefined&&(!game.vsBot||!object(lastBotVisit)||typeof lastBotVisit.bust!=='boolean'||!Array.isArray(lastBotVisit.darts)||lastBotVisit.darts.length>3||!lastBotVisit.darts.every(validDart)))return false;
 return game.message===undefined||typeof game.message==='string';
}

export function readSavedState(serialized){
 const empty={game:null,history:[],matches:[],damaged:false};
 if(serialized===null)return empty;
 const saved=JSON.parse(serialized);
 if(!object(saved)||saved.version!==1)return {...empty,damaged:true};
 const matches=readMatchHistory(saved.matches);
 if(saved.game===null)return {...empty,matches};

 const rawHistory=Array.isArray(saved.history)?saved.history.slice(-MAX_UNDO):[];
 const current=saved.game;
 const intact=validGame(current);
 const history=rawHistory.filter(snapshot=>{
  if(!validGame(snapshot))return false;
  if(typeof current?.matchId==='string'&&current.matchId&&snapshot.matchId){
   return snapshot.matchId===current.matchId&&(!intact||snapshot.mode===current.mode);
  }
  return snapshot.mode===current?.mode&&(!Array.isArray(current.players)||current.players.length===snapshot.players.length
   &&current.players.every((player,index)=>typeof player?.name!=='string'||player.name===snapshot.players[index].name));
 });
 return {
  game:intact?current:history.pop()??null,
  history,
  matches,
  damaged:!intact||!Array.isArray(saved.history)||history.length!==rawHistory.length
 };
}
