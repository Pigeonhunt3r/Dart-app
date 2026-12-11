import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,throwDart,throwAroundRing,endTurn,recordTotal,scoreAverage,hitAverage,cricketTargets} from '../src/engine.js';
import {MAX_MATCHES,readMatchHistory,prepareMatchState} from '../src/match-history.js';
import {readSavedState} from '../src/state-validation.js';

const now=()=> '2026-10-31T12:34:56.000Z';
function shanghai(id='first'){
 let game={...createGame('shanghai',['Ana <3>','Bø']),matchId:id};
 for(const multiplier of [1,2,3])game=throwDart(game,1,multiplier);
 return game;
}

test('a natural finish records names, winner, rules, final scores and date as an independent snapshot',()=>{
 const final=shanghai(),saved=prepareMatchState([],null,final,{now});
 assert.equal(saved.game.historyRecorded,true);assert.equal(final.historyRecorded,undefined);
 assert.equal(saved.matches.length,1);assert.equal(saved.matches[0].completedAt,now());
 assert.deepEqual(saved.matches[0].winner,[0]);assert.deepEqual(saved.matches[0].players.map(p=>p.name),['Ana <3>','Bø']);
 assert.deepEqual(saved.matches[0].winningFinish,{kind:'darts',player:0,darts:[{n:1,m:1},{n:1,m:2},{n:1,m:3}]});
 assert.deepEqual(saved.matches[0].players.map(p=>p.score),[6,0]);assert.deepEqual(saved.matches[0].options,final.options);
 final.players[0].name='Changed';final.options.doubleOut=false;final.players[0].marks[20]=3;
 assert.equal(saved.matches[0].players[0].name,'Ana <3>');assert.equal(saved.matches[0].options.doubleOut,true);
 assert.deepEqual(saved.matches[0].players[0].marks,{});assert.equal('turnStart' in saved.matches[0],false);
});

test('completed Cricket and Cut-throat games preserve target marks and zero scores after reload',()=>{
 for(const mode of ['cricket','cutthroat'])for(const cricketVariant of ['classic','extended']){
  let game={...createGame(mode,['Alex','Bo'],{cricketVariant}),matchId:`${mode}-${cricketVariant}`},matches=[];
  const apply=next=>{({game,matches}=prepareMatchState(matches,game,next,{now}));};
  const route=cricketTargets(game).flatMap(n=>typeof n==='string'?Array.from({length:3},()=>[null,n==='double'?2:3,n]):n===25?[[25,2],[25,1]]:[[n,3]]);
  for(const [n,m,category] of route){
   if(game.darts.length===3){apply(endTurn(game));for(let i=0;i<3;i++)apply(throwDart(game,0));apply(endTurn(game));}
   apply(throwDart(game,n,m,category));
  }
  assert.deepEqual(game.winner,[0]);assert.equal(game.historyRecorded,true);assert.equal(matches.length,1);
  const [record]=readMatchHistory(JSON.parse(JSON.stringify(matches)));
  assert.equal(record.mode,mode);assert.equal(record.options.cricketVariant,cricketVariant);
  assert.deepEqual(record.players.map(player=>player.score),[0,0]);assert.deepEqual(record.winner,[0]);
  for(const target of cricketTargets(game))assert.equal(record.players[0].marks[target],3);
  assert.deepEqual(prepareMatchState(matches,game,null).matches,matches);
 }
});

test('a Cut-throat win during an opponent’s turn is archived once and Undo retracts it',()=>{
 const game={...createGame('cutthroat',['Alex','Bo','Casey']),matchId:'opponent-penalty',historyRecorded:false};
 game.active=2;game.players[0].marks=Object.fromEntries(cricketTargets(game).map(n=>[n,3]));
 game.players[0].score=20;game.players[1].score=0;game.players[2].score=30;game.players[2].marks[15]=3;
 const saved=prepareMatchState([],game,throwDart(game,15,3),{now});
 assert.equal(saved.matches.length,1);assert.deepEqual(saved.matches[0].winner,[0]);
 assert.deepEqual(saved.matches[0].players.map(player=>player.score),[20,45,30]);
 const records=readMatchHistory(JSON.parse(JSON.stringify(saved.matches)));
 assert.deepEqual(records[0].winningFinish,{kind:'darts',player:2,darts:[{n:15,m:3}]});
 assert.equal(prepareMatchState(records,null,saved.game,{now}).matches.length,1);
 assert.equal(prepareMatchState(records,saved.game,game,{now}).matches.length,0);
});

test('numeric checkouts preserve the recorded total, count and known final field without inventing a route',()=>{
 const game=createGame('x01',['A']);
 game.players[0].score=121;
 const checkout=recordTotal(game,121,'D20',3);
 const [record]=readMatchHistory(prepareMatchState([],game,checkout,{now}).matches);
 assert.deepEqual(record.winningFinish,{kind:'total',player:0,total:121,dartsUsed:3,finalHit:'D20'});
 assert.throws(()=>recordTotal(game,121,'D20',2),/selected dart count/);
 game.players[0].score=50;
 assert.equal(recordTotal(game,50,'bullseye',1).winningFinish.finalHit,'bullseye');
 game.options.doubleOut=false;
 assert.deepEqual(recordTotal(game,50,'',1).winningFinish,{kind:'total',player:0,total:50,dartsUsed:1});
});

test('an Around finish preserves unknown ring fields and the actual final Bull hit',()=>{
 const game=createGame('around',['A']);
 game.players[0].progress=21;
 const final=throwDart(throwAroundRing(throwAroundRing(game,2),3),25,2);
 const [record]=readMatchHistory(prepareMatchState([],game,final,{now}).matches);
 assert.deepEqual(record.winningFinish.darts,[{n:1,m:2,anyRing:'double'},{n:1,m:3,anyRing:'triple'},{n:25,m:2}]);
});

test('a later starter gets a full visit in every round and a tied result has no winning dart',()=>{
 let game=createGame('countup',['A','B','C'],{},1);
 assert.deepEqual(game.players.map(player=>player.name),['A','B','C']);
 for(let round=1;round<=8;round++){
  for(const index of [1,0,2]){
   assert.equal(game.round,round);
   assert.equal(game.active,index);
   assert.equal(game.winner,null);
   game=endTurn(recordTotal(game,0));
  }
 }
 const [record]=readMatchHistory(prepareMatchState([],null,game,{now}).matches);
 assert.deepEqual(record.winner,[0,1,2]);
 assert.deepEqual(record.winningFinish,{kind:'round'});
});

test('absent or damaged winning finish details leave older match results readable',()=>{
 const [record]=prepareMatchState([],null,shanghai(),{now}).matches;
 assert.equal(readMatchHistory([{...record,winningFinish:undefined}])[0].winningFinish,undefined);
 assert.equal(readMatchHistory([{...record,winningFinish:{kind:'darts',player:99,darts:[]}}])[0].winningFinish,undefined);
});

test('X01 and Count Up history keeps actual dart counts for averages, including legacy unknown averages',()=>{
 const game={...createGame('x01',['A'],{start:301}),matchId:'x01'};
 game.players[0].score=0;game.players[0].scoringStats={points:301,darts:8};game.winner=[0];
 const saved=prepareMatchState([],null,game,{now});assert.equal(scoreAverage(saved.matches[0],0),112.875);
 delete game.players[0].scoringStats;
 assert.equal(scoreAverage(prepareMatchState([],null,game,{now}).matches[0],0),null);
});

test('reloads and unchanged finished games do not duplicate results; identical rematches are separate',()=>{
 const first=prepareMatchState([],null,shanghai(),{now});
 const reloaded=JSON.parse(JSON.stringify(first));
 assert.deepEqual(prepareMatchState(reloaded.matches,null,reloaded.game,{now}).matches,first.matches);
 const second=prepareMatchState(first.matches,first.game,shanghai('rematch'),{now});
 assert.deepEqual(second.matches.map(record=>record.id),['first','rematch']);
});

test('Undo retracts only that game, and a corrected win records one updated result',()=>{
 const first=prepareMatchState([],null,shanghai('older'),{now});
 const last=prepareMatchState(first.matches,first.game,shanghai('current'),{now});
 const undone=prepareMatchState(last.matches,last.game,{...createGame('shanghai',['Ana <3>','Bø']),matchId:'current'},{now});
 assert.deepEqual(undone.matches.map(r=>r.id),['older']);assert.equal(undone.game.historyRecorded,false);
 const corrected=prepareMatchState(undone.matches,undone.game,shanghai('current'),{now});
 assert.deepEqual(corrected.matches.map(r=>r.id),['older','current']);
});

test('ending a session keeps completed results; clearing history stays cleared after reload',()=>{
 const saved=prepareMatchState([],null,shanghai(),{now});
 assert.deepEqual(prepareMatchState(saved.matches,saved.game,null).matches,saved.matches);
 const cleared=prepareMatchState([],saved.game,saved.game,{now});
 assert.deepEqual(cleared.matches,[]);
 assert.deepEqual(prepareMatchState([],null,JSON.parse(JSON.stringify(cleared.game)),{now}).matches,[]);
});

test('legacy game and Undo snapshots receive the same match identity without losing scores',()=>{
 const old=createGame('countup',['A']);delete old.matchId;
 const initial=prepareMatchState([],null,old,{newId:()=> 'legacy'});
 const undo=prepareMatchState([],initial.game,old,{newId:()=> 'wrong-new-game'});
 assert.equal(undo.game.matchId,'legacy');assert.equal(undo.game.players[0].score,0);
 const complete={...old,winner:[0]};
 const archived=prepareMatchState([],initial.game,complete,{now});
 assert.equal(archived.matches[0].id,'legacy');assert.equal(archived.game.historyRecorded,true);
});

test('shared wins keep every winning index, even when names or scores match',()=>{
 const game={...createGame('countup',['A','A']),winner:[0,1],matchId:'tie'};
 const saved=prepareMatchState([],null,game,{now});
 assert.deepEqual(readMatchHistory(saved.matches)[0].winner,[0,1]);
});

test('an imported old result is marked as having an unknown finish date',()=>{
 const saved=prepareMatchState([],null,shanghai(),{now,imported:true});
 assert.equal(saved.matches[0].imported,true);
 assert.equal(readMatchHistory(saved.matches)[0].imported,true);
});

test('Undo after reloading a win at the archive cap restores the displaced record in order',()=>{
 let matches=[];
 for(let i=0;i<MAX_MATCHES+5;i++)matches=prepareMatchState(matches,null,shanghai(String(i)),{now}).matches;
 assert.equal(matches.length,MAX_MATCHES);assert.equal(matches[0].id,'5');assert.equal(matches.at(-1).id,'204');
 assert.deepEqual(readMatchHistory(matches),matches);
 const next=shanghai('current');
 const beforeWin=throwDart(throwDart({...createGame('shanghai',['Ana <3>','Bø']),matchId:next.matchId},1),1,2);
 const won=prepareMatchState(matches,beforeWin,next,{now});
 assert.deepEqual(won.matches,[...matches.slice(1),won.matches.at(-1)]);
 const reloaded=readSavedState(JSON.stringify({version:1,...won,history:[beforeWin]}));
 assert.equal(reloaded.damaged,false);
 const undone=prepareMatchState(reloaded.matches,reloaded.game,reloaded.history.at(-1),{now});
 assert.deepEqual(undone.matches,matches);
 assert.equal(undone.game.historyRecorded,false);
 assert.equal(undone.game.evictedMatch,undefined);
 assert.deepEqual(prepareMatchState(undone.matches,undone.game,next,{now}),won);

 const cleared=prepareMatchState([],won.game,won.game,{now});
 assert.equal(cleared.game.evictedMatch,undefined);
 const undoneAfterClear=prepareMatchState(cleared.matches,cleared.game,beforeWin,{now});
 assert.deepEqual(undoneAfterClear.matches,[]);
 assert.deepEqual(prepareMatchState([],undoneAfterClear.game,next,{now}).matches,[won.matches.at(-1)]);
});

test('old, malformed and duplicate archive entries cannot break the history screen',()=>{
 assert.deepEqual(readMatchHistory(undefined),[]);assert.deepEqual(readMatchHistory({}),[]);
 const good=prepareMatchState([],null,shanghai(),{now}).matches[0];
 const bad=[null,{}, {...good,mode:'unknown'},{...good,completedAt:'invalid'},{...good,round:0},{...good,winner:[7]},{...good,winner:[]},{...good,winner:[0,0]},{...good,players:[{name:' ',score:0}]},{...good,players:[{name:'A',score:-1}]}];
 assert.deepEqual(readMatchHistory([...bad,good]),[good]);
 const corrected={...good,winner:[1]};assert.deepEqual(readMatchHistory([good,corrected]),[corrected]);
});

test('Cricket history preserves independent hit averages while older records remain unknown',()=>{
 let game={...createGame('cricket',['Alex']),matchId:'hit-average'};
 game.players[0].marks=Object.fromEntries(cricketTargets(game).map(n=>[n,3]));game.players[0].marks[25]=2;
 game.players[0].hitStats={hits:3,darts:6};game=throwDart(game,25);
 const saved=prepareMatchState([],null,game,{now});
 assert.deepEqual(saved.matches[0].players[0].hitStats,{hits:4,darts:7});
 const [record]=readMatchHistory(JSON.parse(JSON.stringify(saved.matches)));assert.equal(hitAverage(record,0),12/7);
 game.players[0].hitStats.hits=0;assert.equal(hitAverage(record,0),12/7,'The saved result must not share live counters.');
 const old=JSON.parse(JSON.stringify(record));delete old.players[0].hitStats;
 assert.equal(hitAverage(readMatchHistory([old])[0],0),null);assert.equal(readMatchHistory([old]).length,1);
});
