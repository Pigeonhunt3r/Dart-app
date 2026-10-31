import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,throwDart,scoreAverage} from '../src/engine.js';
import {MAX_MATCHES,readMatchHistory,prepareMatchState} from '../src/match-history.js';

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
 assert.deepEqual(saved.matches[0].players.map(p=>p.score),[6,0]);assert.deepEqual(saved.matches[0].options,final.options);
 final.players[0].name='Changed';final.options.doubleOut=false;final.players[0].marks[20]=3;
 assert.equal(saved.matches[0].players[0].name,'Ana <3>');assert.equal(saved.matches[0].options.doubleOut,true);
 assert.deepEqual(saved.matches[0].players[0].marks,{});assert.equal('turnStart' in saved.matches[0],false);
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

test('the newest 200 results are retained, without dropping an active match or mixing Undo states',()=>{
 let matches=[];
 for(let i=0;i<MAX_MATCHES+5;i++)matches=prepareMatchState(matches,null,shanghai(String(i)),{now}).matches;
 assert.equal(matches.length,MAX_MATCHES);assert.equal(matches[0].id,'5');assert.equal(matches.at(-1).id,'204');
 assert.deepEqual(readMatchHistory(matches),matches);
 const active=createGame('around',['A']);
 const saved=prepareMatchState(matches,null,active);assert.equal(saved.game.winner,null);assert.equal(saved.matches.length,MAX_MATCHES);
});

test('old, malformed and duplicate archive entries cannot break the history screen',()=>{
 assert.deepEqual(readMatchHistory(undefined),[]);assert.deepEqual(readMatchHistory({}),[]);
 const good=prepareMatchState([],null,shanghai(),{now}).matches[0];
 const bad=[null,{}, {...good,mode:'unknown'},{...good,completedAt:'invalid'},{...good,round:0},{...good,winner:[7]},{...good,winner:[]},{...good,winner:[0,0]},{...good,players:[{name:' ',score:0}]},{...good,players:[{name:'A',score:-1}]}];
 assert.deepEqual(readMatchHistory([...bad,good]),[good]);
 const corrected={...good,winner:[1]};assert.deepEqual(readMatchHistory([good,corrected]),[corrected]);
});
