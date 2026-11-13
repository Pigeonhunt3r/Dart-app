import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,throwDart,endTurn,completeVisit,throwAroundRing,dartLabel,checkout,checkoutOptions,recordTotal,bustTurn,scoreAverage,hitAverage,halveHit,points,MODES,target,cricketTargets} from '../src/engine.js';
const g=(mode,opts)=>createGame(mode,['Anna','Bo'],opts);
const dart=(s,n,m=1)=>throwDart(s,n,m);
const turn=(s,ds)=>endTurn(ds.reduce((s,[n,m])=>dart(s,n,m),s));
test('all 12 games initialize and complete a representative turn',()=>{assert.equal(MODES.length,12);for(const {id} of MODES){const s=turn(g(id),[[20,3],[20,2],[25,2]]);assert.equal(s.active,1);assert.equal(s.darts.length,0);}});
test('X01 starts at configured score and subtracts darts',()=>{for(const start of [301,501,701,1001]){let s=dart(g('x01',{start}),20,3);assert.equal(s.players[0].score,start-60);}});
test('X01 bust restores whole turn and is immutable',()=>{const s=g('x01');s.players[0].score=50;let next=dart(s,20);next=dart(next,20,2);assert.equal(next.players[0].score,50);assert.equal(next.darts.length,3);assert.equal(s.darts.length,0);});
test('double out rejects single zero and remaining one; bullseye closes',()=>{let s=g('x01');s.players[0].score=20;assert.equal(dart(s,20).winner,null);s.players[0].score=21;assert.match(dart(s,20).message,/Bust/);s.players[0].score=50;assert.deepEqual(dart(s,25,2).winner,[0]);});
test('straight out permits a single finish',()=>{let s=g('x01',{doubleOut:false});s.players[0].score=20;assert.deepEqual(dart(s,20).winner,[0]);});
test('checkout gives T20 T19 D12 for 141 and bullseye for 50',()=>{assert.deepEqual(checkout(141),[{n:20,m:3},{n:19,m:3},{n:12,m:2}]);assert.deepEqual(checkout(50,1),[{n:25,m:2}]);assert.equal(checkout(169),null);assert.equal(checkout(170,2),null);assert.equal(checkout(1,3),null);assert.equal(checkout(40,0),null);assert.deepEqual(checkout(1,1,false),[{n:1,m:1}]);});
test('every suggested checkout totals correctly and obeys double-out and dart budget',()=>{for(const doubleOut of [true,false])for(let left=1;left<=3;left++)for(let score=1;score<=181;score++){const route=checkout(score,left,doubleOut);if(!route)continue;assert.equal(route.reduce((s,d)=>s+points(d),0),score);assert.ok(route.length<=left);if(doubleOut)assert.equal(route.at(-1).m,2);}});
test('three-dart double-out range excludes all bogey numbers',()=>{for(const n of [159,162,163,165,166,168,169])assert.equal(checkout(n),null);assert.ok(checkout(170));});
test('cricket closes, scores overflow, ignores closed opponents, and wins',()=>{let s=dart(g('cricket',{cricketVariant:'classic'}),20,3);assert.equal(s.players[0].marks[20],3);s=dart(s,20,2);assert.equal(s.players[0].score,40);s.players[1].marks[20]=3;s=dart(s,20);assert.equal(s.players[0].score,40);s=endTurn(s);assert.equal(s.active,1);s.players[1].marks=Object.fromEntries([15,16,17,18,19,20,25].map(n=>[n,3]));s.players[1].score=50;assert.deepEqual(dart(s,0).winner,[1]);});
test('cut-throat penalizes only opponents still open',()=>{let s=g('cutthroat');s.players[0].marks[20]=3;s=dart(s,20,3);assert.equal(s.players[0].score,0);assert.equal(s.players[1].score,60);});
test('classic around world requires ordered targets and bull',()=>{let s=dart(g('around',{aroundVariant:'classic'}),2);assert.equal(s.players[0].progress,1);s=dart(s,1,3);assert.equal(s.players[0].progress,2);s.players[0].progress=21;assert.deepEqual(dart(s,25).winner,[0]);});
test('double round ignores singles',()=>{let s=dart(g('clock'),1);assert.equal(s.players[0].progress,1);s=dart(s,1,2);assert.equal(s.players[0].progress,2);});
test('Shanghai wins only with all three multipliers in same turn',()=>{let s=g('shanghai');for(const m of [1,2,3])s=dart(s,1,m);assert.deepEqual(s.winner,[0]);});
test('Halve-it adds target hits and halves misses',()=>{let s=turn(g('halve'),[[15,3],[20,3],[0,1]]);assert.equal(s.players[0].score,85);s=turn(s,[[20,3],[0,1],[0,1]]);assert.equal(s.players[1].score,20);assert.equal(s.round,2);});
test('Baseball counts runs only on the inning number',()=>{let s=turn(g('baseball'),[[1,3],[1,2],[20,3]]);assert.equal(s.players[0].score,5);});
test('Golf uses last dart, allows early stop, and lowest wins',()=>{let s=turn(g('golf'),[[1,2],[20,1]]);assert.equal(s.players[0].score,5);s=turn(s,[[1,2]]);assert.equal(s.players[1].score,1);s.round=9;s.active=1;s.players[0].score=40;s.players[1].score=10;s=turn(s,[[9,2]]);assert.deepEqual(s.winner,[1]);});
test('Killer activates on own double and eliminates opponent',()=>{let s=g('killer');s.players[1].lives=1;s=dart(s,1,2);assert.equal(s.players[0].killer,true);s=dart(s,2,2);assert.equal(s.players[1].lives,0);assert.deepEqual(s.winner,[0]);});
test('elimination resets matching scores and restores opponents on bust',()=>{let s=g('elimination');s.players[0].score=280;s.players[1].score=300;s=dart(s,20);assert.equal(s.players[1].score,0);s=dart(s,20);assert.equal(s.players[0].score,280);assert.equal(s.players[1].score,300);});
test('finite games terminate with ties represented as shared victory',()=>{for(const [mode,rounds] of [['countup',8],['baseball',9],['shanghai',7],['halve',9],['golf',9]]){let s=g(mode);for(let i=0;i<rounds*2;i++)s=turn(s,[[0,1],[0,1],[0,1]]);assert.deepEqual(s.winner,[0,1]);}});
test('invalid darts and insufficient players are rejected',()=>{assert.throws(()=>createGame('killer',['A']));assert.throws(()=>dart(g('x01'),25,3));assert.throws(()=>dart(g('x01'),21));});

test('multiple checkout choices include triple and bull routes for 100',()=>{
 const options=checkoutOptions(100,3,true);
 assert.ok(options.length>1);assert.ok(options.some(r=>r.some(d=>d.n===20&&d.m===3)));
 assert.ok(options.some(r=>r.some(d=>d.n===25)));
 assert.equal(new Set(options.map(r=>JSON.stringify(r))).size,options.length);
});
test('all alternative checkouts obey score, darts left, legal intermediates and out rule',()=>{
 for(const doubleOut of [true,false])for(let left=1;left<=3;left++)for(let score=1;score<=180;score++){
  for(const route of checkoutOptions(score,left,doubleOut)){
   assert.ok(route.length<=left);assert.equal(route.reduce((sum,d)=>sum+points(d),0),score);
   if(doubleOut)assert.equal(route.at(-1).m,2);
   let remaining=score;for(const [i,d] of route.entries()){remaining-=points(d);if(i<route.length-1)assert.ok(remaining>=(doubleOut?2:1));}
  }
 }
 assert.deepEqual(checkoutOptions(169,3,true),[]);assert.deepEqual(checkoutOptions(100,1,true),[]);
 assert.deepEqual(checkoutOptions(50,1,true),[[{n:25,m:2}]]);
});

test('manual X01 visit subtracts once and supports undo snapshots',()=>{
 const before=g('x01');const after=recordTotal(before,100);assert.equal(after.players[0].score,401);assert.equal(before.players[0].score,501);assert.equal(after.darts.length,3);assert.equal(endTurn(after).active,1);
});
test('manual count up sums visits and invalid or ambiguous target entries fail',()=>{
 assert.equal(recordTotal(g('countup'),180).players[0].score,180);
 for(const total of [-1,181,179,1.5])assert.throws(()=>recordTotal(g('x01'),total));
 assert.throws(()=>recordTotal(g('cricket'),60));assert.throws(()=>recordTotal(dart(g('x01'),20),60));
});
test('manual double-out requires declared final hit and validates bull finishes',()=>{
 let s=g('x01');s.players[0].score=50;assert.throws(()=>recordTotal(s,50));assert.deepEqual(recordTotal(s,50,'bullseye').winner,[0]);
 assert.equal(recordTotal(s,50,'other').players[0].score,50);assert.match(recordTotal(s,50,'other').message,/Bust/);
 s.players[0].score=170;assert.deepEqual(recordTotal(s,170,'bullseye').winner,[0]);assert.equal(recordTotal(s,170,'double').winner,null);
 s.players[0].score=40;assert.deepEqual(recordTotal(s,40,'double').winner,[0]);assert.equal(recordTotal(s,40,'bullseye').winner,null);
 s.players[0].score=41;assert.match(recordTotal(s,40).message,/Bust/);
 s=g('x01',{doubleOut:false});s.players[0].score=20;assert.deepEqual(recordTotal(s,20).winner,[0]);
});
test('explicit bust restores current visit including elimination victims',()=>{
 let s=g('x01');s=dart(s,20,3);s=bustTurn(s);assert.equal(s.players[0].score,501);assert.equal(s.darts.length,3);
 s=g('elimination');s.players[0].score=80;s.players[1].score=100;s=dart(s,20);assert.equal(s.players[1].score,0);s=bustTurn(s);assert.equal(s.players[0].score,80);assert.equal(s.players[1].score,100);
});


test('every game requires a nonblank player name instead of generating a default',()=>{
 for(const {id} of MODES){
  for(const invalid of ['', ' ', '\t\n', null, undefined, 7]){
   assert.throws(()=>createGame(id,['A',invalid]),`Mode ${id} accepted an invalid name: ${JSON.stringify(invalid)}`);
  }
  assert.throws(()=>createGame(id,['A','x'.repeat(25)]),`Mode ${id} accepted an overlong name`);
  for(const names of [Array(2),['A',,]])assert.throws(()=>createGame(id,names),`Mode ${id} accepted missing sparse-array names`);
  const game=createGame(id,[' A ','<B>']);
  assert.deepEqual(game.players.map(player=>player.name),['A','<B>']);
 }
});


test('extended Around the World carries multiplier skips through the final targets',()=>{
 const original=createGame('around',['A']);
 assert.equal(original.options.aroundVariant,'extended');
 assert.equal(dart(original,1,2).players[0].progress,3);
 assert.equal(dart(original,1,3).players[0].progress,4);
 assert.equal(dart(original,2,3).players[0].progress,1);
 assert.equal(original.players[0].progress,1);
 for(const progress of [18,19,20])for(const m of [1,2,3]){
  const state=createGame('around',['A']);state.players[0].progress=progress;
  const snapshot=structuredClone(state),next=dart(state,progress,m),expected=progress+m;
  assert.equal(next.players[0].progress,expected);assert.equal(next.winner,null);
  assert.equal(target(next),({21:'Double',22:'Triple',23:'Bull'}[expected]||expected));
  assert.deepEqual(state,snapshot,'Recording a skip must not alter the earlier save.');
  if(m>1)assert.equal(throwAroundRing(state,m).players[0].progress,expected);
 }
});
test('an Around skip to Bull still needs a bull hit before announcing the winner',()=>{
 for(const bullMultiplier of [1,2]){
  const before=createGame('around',['A','B']);before.players[0].progress=20;
  let state=throwDart(before,20,3);assert.equal(target(state),'Bull');assert.equal(state.winner,null);
  state=throwDart(state,20,3);assert.equal(target(state),'Bull');assert.equal(state.winner,null);
  state=throwDart(state,25,bullMultiplier);assert.deepEqual(state.winner,[0]);assert.equal(state.active,0);
  assert.equal(state.players[0].progress,24);assert.equal(before.players[0].progress,20);
 }
});
test('wrong-number late doubles and triples do not skip Around targets',()=>{
 for(const progress of [18,19,20])for(const m of [2,3]){
  const state=createGame('around',['A']);state.players[0].progress=progress;
  const next=throwDart(state,progress===20?19:20,m);assert.equal(next.players[0].progress,progress);assert.equal(next.winner,null);
 }
});
test('extended Around finishes through separate Double, Triple and Bull stages',()=>{
 let s=createGame('around',['A']);
 const visit=(n,m=1)=>{s=endTurn(dart(s,n,m));};
 for(const [n,m]of [[1,3],[4,2],[6,3],[9,3],[12,3],[15,3],[18,3]])visit(n,m);
 assert.equal(s.players[0].progress,21);assert.equal(target(s),'Double');
 visit(20);visit(20,3);visit(25,2);assert.equal(s.players[0].progress,21);
 visit(20,2);assert.equal(s.players[0].progress,22);assert.equal(target(s),'Triple');
 visit(1,2);assert.equal(s.players[0].progress,22);
 visit(1,3);assert.equal(s.players[0].progress,23);assert.equal(target(s),'Bull');assert.equal(s.winner,null);
 visit(20);assert.equal(s.players[0].progress,23);
 visit(25);assert.equal(s.players[0].progress,24);assert.deepEqual(s.winner,[0]);
 const bullseye=createGame('around',['A']);bullseye.players[0].progress=23;
 assert.deepEqual(dart(bullseye,25,2).winner,[0]);
});
test('legacy Around saves retain their classic progression without a variant option',()=>{
 const legacy=createGame('around',['A'],{aroundVariant:'classic'});delete legacy.options.aroundVariant;
 assert.equal(dart(legacy,1,3).players[0].progress,2);
 legacy.players[0].progress=21;assert.equal(target(legacy),'Bull');assert.deepEqual(dart(legacy,25,2).winner,[0]);
});
test('low X01 scores retain alternative multi-dart and double-out routes',()=>{
 const routes=checkoutOptions(40,3,true);
 assert.ok(routes.length>1);assert.deepEqual(routes[0],[{n:20,m:2}]);
 assert.ok(routes.some(route=>route.length>1));
 assert.ok(new Set(routes.map(route=>route.at(-1).n)).size>1);
 assert.deepEqual(checkoutOptions(40,1,true),[[{n:20,m:2}]]);
 assert.deepEqual(checkoutOptions(2,3,true),[[{n:1,m:2}]]);
});

test('extended Cricket credits one selected target per dart without double counting',()=>{
 let s=g('cricket');assert.equal(s.options.cricketVariant,'extended');
 s=throwDart(s,20,2,'double');
 assert.equal(s.players[0].marks.double,1);assert.equal(s.players[0].marks[20]||0,0);assert.equal(s.players[0].score,0);
 assert.equal(s.darts[0].category,'double');
 s=throwDart(s,20,3,'triple');
 assert.equal(s.players[0].marks.triple,1);assert.equal(s.players[0].marks[20]||0,0);
 s=throwDart(s,20,3);
 assert.equal(s.players[0].marks[20],3);assert.equal(s.players[0].marks.triple,1);assert.equal(s.players[0].score,0);
});
test('extended Cricket requires Double and Triple closures as well as numbers and Bull',()=>{
 let s=createGame('cricket',['A']);
 const visit=(n,m=1,category='number')=>{s=endTurn(throwDart(s,n,m,category));};
 for(const n of [20,19,18,17,16,15])visit(n,3);
 visit(25,2);visit(25);assert.equal(s.players[0].marks[25],3);assert.equal(s.winner,null);
 for(let i=0;i<3;i++)visit(7,2,'double');
 assert.equal(s.players[0].marks.double,3);assert.equal(s.winner,null);
 for(let i=0;i<3;i++)visit(8,3,'triple');
 assert.equal(s.players[0].marks.triple,3);assert.deepEqual(s.winner,[0]);
});
test('extended Cricket categories award closing marks without extra points',()=>{
 let s=g('cricket');s.players[0].marks.double=3;
 s=throwDart(s,7,2,'double');assert.equal(s.players[0].score,0);assert.equal(s.players[0].marks[7]||0,0);
 s.players[1].marks.double=3;s=throwDart(s,20,2,'double');assert.equal(s.players[0].score,0);
 let cut=createGame('cutthroat',['A','B','C']);cut.players[0].marks.triple=3;cut.players[2].marks.triple=3;
 cut=throwDart(cut,9,3,'triple');assert.equal(cut.players[0].score,0);assert.equal(cut.players[1].score,0);assert.equal(cut.players[2].score,0);
});
test('numberless Cricket ring hits close exactly one row without inventing a field',()=>{
 for(const mode of ['cricket','cutthroat']){
  const before=createGame(mode,['A','B']),snapshot=structuredClone(before);
  let s=throwDart(before,null,2,'double');
  assert.deepEqual(before,snapshot);assert.equal(s.players[0].marks.double,1);
  assert.equal(s.players[0].marks[20]||0,0);assert.equal(s.players[0].score,0);
  assert.deepEqual(s.darts[0],{n:null,m:2,category:'double',anyRing:'double'});
  assert.equal(points(s.darts[0]),0);assert.equal(dartLabel(s.darts[0]),'Double');
  s=throwDart(s,null,3,'triple');assert.equal(s.players[0].marks.triple,1);
  assert.equal(dartLabel(JSON.parse(JSON.stringify(s)).darts[1]),'Triple');
  assert.equal(s.players[1].score,0);
 }
});
test('numberless category hits cap closures at three while ordinary Cricket still scores',()=>{
 for(const mode of ['cricket','cutthroat']){
  let s=createGame(mode,['A','B']);
  for(let i=0;i<4;i++)s=endTurn(throwDart(s,null,2,'double'));
  assert.equal(s.players[0].marks.double,2);assert.equal(s.players[1].marks.double,2);
  s.players[0].marks.double=3;s.players[0].marks.triple=3;
  s=throwDart(s,null,2,'double');s=throwDart(s,null,3,'triple');
  assert.equal(s.players[0].marks.double,3);assert.equal(s.players[0].marks.triple,3);
  assert.equal(s.players[0].score,0);assert.equal(s.players[1].score,0);
  s.players[0].marks[20]=3;s=throwDart(s,20,3);
  assert.equal(s.players[mode==='cricket'?0:1].score,60);
 }
});
test('numberless Double and Triple closures are required for an extended Cricket win',()=>{
 let s=createGame('cricket',['A']);
 for(const n of [20,19,18,17,16,15])s=endTurn(throwDart(s,n,3));
 s=endTurn(throwDart(s,25,2));s=endTurn(throwDart(s,25));
 for(let i=0;i<3;i++)s=endTurn(throwDart(s,null,2,'double'));
 assert.equal(s.winner,null);assert.equal(s.players[0].marks.double,3);
 for(let i=0;i<3;i++)s=endTurn(throwDart(s,null,3,'triple'));
 assert.deepEqual(s.winner,[0]);
});
test('numberless ring input is restricted to matching extended Cricket categories',()=>{
 for(const [mode,options,n,m,category] of [
  ['x01',{},null,2,'double'],['around',{},null,2,'double'],
  ['cricket',{cricketVariant:'classic'},null,2,'double'],
  ['cutthroat',{cricketVariant:'classic'},null,3,'triple'],
  ['cricket',{},null,1,'double'],['cricket',{},null,3,'double'],
  ['cricket',{},null,2,'triple'],['cricket',{},null,2,'number'],
  ['cricket',{},undefined,2,'double']
 ])assert.throws(()=>throwDart(createGame(mode,['A','B'],options),n,m,category));
});
test('Cricket categories reject incorrect rings, Bull and classic variants',()=>{
 for(const [n,m,category]of [[20,1,'double'],[20,3,'double'],[20,2,'triple'],[25,2,'double'],[0,1,'double'],[20,2,'unknown']]){
  assert.throws(()=>throwDart(g('cricket'),n,m,category));
 }
 assert.throws(()=>throwDart(g('cricket',{cricketVariant:'classic'}),20,2,'double'));
 assert.throws(()=>throwDart(g('x01'),20,2,'double'));
});
test('legacy Cricket saves still win with the original seven targets',()=>{
 const legacy=g('cricket',{cricketVariant:'classic'});delete legacy.options.cricketVariant;
 legacy.players[0].marks=Object.fromEntries([20,19,18,17,16,15].map(n=>[n,3]));legacy.players[0].marks[25]=2;
 assert.deepEqual(dart(legacy,25).winner,[0]);
});

test('Cricket immediately awards tied-score closures to any player position',()=>{
 for(const cricketVariant of ['classic','extended'])for(const count of [2,8])for(let winner=0;winner<count;winner++){
  let game=createGame('cricket',Array.from({length:count},(_,i)=>`Player ${i+1}`),{cricketVariant});
  const route=cricketTargets(game).flatMap(n=>typeof n==='string'?Array.from({length:3},()=>[null,n==='double'?2:3,n]):n===25?[[25,2],[25,1]]:[[n,3]]);
  for(let dart=0;dart<route.length;){
   if(game.active!==winner){game=endTurn(throwDart(game,0));continue;}
   for(let thrown=0;thrown<3&&dart<route.length;thrown++){
    const before=structuredClone(game),hit=route[dart++],next=throwDart(game,...hit);
    assert.deepEqual(game,before);
    game=next;
   }
   if(game.winner===null)game=endTurn(game);
  }
  assert.deepEqual(game.winner,[winner]);assert.equal(game.active,winner);
  assert.ok(cricketTargets(game).every(n=>game.players[winner].marks[n]===3));
  assert.ok(game.players.every(player=>player.score===0));
  assert.equal(throwDart(game,20),game);assert.equal(endTurn(game),game);
 }
});

test('first-to-close Cricket wins immediately even behind on points for every player',()=>{
 for(const cricketVariant of ['classic','extended'])for(let winner=0;winner<8;winner++){
  let game=createGame('cricket',Array.from({length:8},(_,i)=>`Player ${i+1}`),{cricketVariant});
  assert.equal(game.options.cricketWin,'close');game.active=winner;
  game.players.forEach((player,index)=>{player.score=index===winner?0:100;});
  game.players[winner].marks=Object.fromEntries(cricketTargets(game).map(n=>[n,3]));game.players[winner].marks[25]=2;
  const before=structuredClone(game),won=throwDart(game,25);
  assert.deepEqual(game,before);assert.deepEqual(won.winner,[winner]);assert.equal(won.active,winner);
  assert.equal(endTurn(won),won);assert.equal(throwDart(won,20,3),won);
 }
});

test('scored and legacy Cricket still require a point lead or tie to win',()=>{
 for(const cricketVariant of ['classic','extended'])for(const legacy of [false,true]){
  let game=createGame('cricket',['Alex','Bo'],{cricketVariant,cricketWin:'points'});game.active=1;
  if(legacy)delete game.options.cricketWin;
  game.players[0].score=20;game.players[1].marks=Object.fromEntries(cricketTargets(game).map(n=>[n,3]));game.players[1].marks[25]=2;
  game=throwDart(game,25);assert.equal(game.winner,null);
  const tied=structuredClone(game);tied.players[1].score=20;assert.deepEqual(throwDart(tied,0).winner,[1]);
  const ahead=structuredClone(game);ahead.players[1].score=40;assert.deepEqual(throwDart(ahead,0).winner,[1]);
  game=endTurn(game);game.players[0].marks=Object.fromEntries(cricketTargets(game).map(n=>[n,3]));game.players[0].marks[25]=2;
  assert.deepEqual(throwDart(game,25).winner,[0]);
 }
 const cut=createGame('cutthroat',['Alex','Bo'],{cricketWin:'close'});
 assert.equal(cut.options.cricketWin,undefined);
});

test('Cut-throat winner is detected when an opponent raises another player’s penalties',()=>{
 for(const cricketVariant of ['classic','extended']){
  const game=createGame('cutthroat',['Alex','Bo','Casey'],{cricketVariant});
  game.active=2;game.players[0].marks=Object.fromEntries(cricketTargets(game).map(n=>[n,3]));
  game.players[0].score=20;game.players[1].score=0;game.players[2].score=30;game.players[2].marks[15]=3;
  const before=structuredClone(game),next=throwDart(game,15,3);
  assert.deepEqual(next.players.map(player=>player.score),[20,45,30]);
  assert.deepEqual(next.winner,[0]);assert.match(next.message,/Alex wins/);
  assert.equal(next.active,2);assert.deepEqual(game,before);
  assert.equal(throwDart(next,20),next,'A winning penalty must end the game immediately.');
 }
});

test('Cut-throat shared wins retain all players who qualify on the same penalty hit',()=>{
 const game=createGame('cutthroat',['Alex','Bo','Casey','Drew']);game.active=3;
 for(const index of [0,1]){game.players[index].marks=Object.fromEntries(cricketTargets(game).map(n=>[n,3]));game.players[index].score=30;}
 game.players[3].score=40;game.players[3].marks[15]=3;
 const next=throwDart(game,15,3);
 assert.deepEqual(next.players.map(player=>player.score),[30,30,45,40]);
 assert.deepEqual(next.winner,[0,1]);assert.match(next.message,/Alex & Bo win/);
});


test('Done commits a full X01 total and advances once without changing the source',()=>{
 const before=g('x01'),recorded=recordTotal(before,100),snapshot=structuredClone(recorded),next=completeVisit(recorded);
 assert.equal(next.active,1);assert.equal(next.players[0].score,401);assert.equal(next.players[1].score,501);
 assert.equal(next.darts.length,0);assert.equal(next.turnStart,null);assert.equal(next.round,1);
 assert.deepEqual(next.lastVisit,{player:0,name:'Anna',score:401,total:100,bust:false});assert.deepEqual(recorded,snapshot);
 assert.equal(completeVisit(next),next,'A repeated confirmation must not skip another player');
});
test('Done completes partial X01 hits and solo turns without counting extra points',()=>{
 const recorded=throwDart(g('x01'),20,3),next=completeVisit(recorded);
 assert.equal(next.players[0].score,441);assert.equal(next.active,1);assert.equal(next.lastVisit.total,60);
 const solo=completeVisit(throwDart(createGame('x01',['A']),25));
 assert.equal(solo.active,0);assert.equal(solo.round,2);assert.equal(solo.players[0].score,476);assert.equal(solo.darts.length,0);
});
test('Done advances after a Bust and retains the restored score and result',()=>{
 let before=g('x01');before.players[0].score=40;
 const next=completeVisit(throwDart(throwDart(before,20),20,2));
 assert.equal(next.active,1);assert.equal(next.players[0].score,40);assert.equal(next.lastVisit.bust,true);assert.equal(next.lastVisit.total,0);
 const explicit=completeVisit(bustTurn(throwDart(g('x01'),20,3)));
 assert.equal(explicit.players[0].score,501);assert.equal(explicit.active,1);assert.equal(explicit.lastVisit.bust,true);
});
test('Done leaves winning X01 results and other game turns in place',()=>{
 const before=g('x01');before.players[0].score=40;const won=throwDart(before,20,2);
 assert.equal(completeVisit(won),won);assert.equal(won.active,0);assert.deepEqual(won.winner,[0]);
 for(const mode of ['countup','cricket','around']){const other=throwDart(g(mode),20);assert.equal(completeVisit(other),other);}
});
test('Around ring shortcuts use the current number and preserve final-stage labels',()=>{
 let state=g('around'),before=structuredClone(state);
 state=throwAroundRing(state,3);assert.equal(state.players[0].progress,4);assert.equal(dartLabel(state.darts[0]),'T1');assert.deepEqual(before,g('around'));
 state=throwAroundRing(state,2);assert.equal(state.players[0].progress,6);assert.equal(dartLabel(state.darts[1]),'D4');
 state.players[0].progress=21;state=endTurn(state);state.active=0;
 state=throwAroundRing(state,2);assert.equal(state.players[0].progress,22);assert.equal(dartLabel(state.darts[0]),'Double');assert.equal(points(state.darts[0]),0);
 state=throwAroundRing(state,3);assert.equal(state.players[0].progress,23);assert.equal(dartLabel(state.darts[1]),'Triple');
 assert.equal(state.winner,null);state=throwDart(state,25);assert.deepEqual(state.winner,[0]);
 assert.throws(()=>throwAroundRing(g('x01'),2));assert.throws(()=>throwAroundRing(g('around'),1));
});


test('three-dart averages start empty only in X01 and Count Up',()=>{
 for(const {id} of MODES){
  const state=g(id);assert.equal(scoreAverage(state),null);
  for(const player of state.players){
   if(['x01','countup'].includes(id))assert.deepEqual(player.scoringStats,{points:0,darts:0});
   else assert.equal('scoringStats' in player,false);
  }
 }
});
test('numeric averages accumulate per player and survive immutable visit snapshots',()=>{
 const original=g('x01');
 let state=completeVisit(recordTotal(original,100));
 const firstVisit=structuredClone(state);
 assert.equal(scoreAverage(state,0),100);assert.equal(scoreAverage(state,1),null);
 state=completeVisit(recordTotal(state,50));
 assert.equal(scoreAverage(state,0),100);assert.equal(scoreAverage(state,1),50);
 state=completeVisit(recordTotal(state,50));
 assert.equal(scoreAverage(state,0),75);assert.equal(scoreAverage(state,1),50);
 assert.deepEqual(state.players[0].scoringStats,{points:150,darts:6});
 assert.deepEqual(original.players[0].scoringStats,{points:0,darts:0});
 assert.equal(scoreAverage(firstVisit,0),100);assert.equal(scoreAverage(firstVisit,1),null);
 assert.equal(scoreAverage(JSON.parse(JSON.stringify(state)),0),75,'Saved averages must not depend on retained undo history');
});
test('exact dart averages include misses and partial Done counts the full visit',()=>{
 const before=g('x01'),live=throwDart(before,20,3);
 assert.equal(scoreAverage(live),180);assert.deepEqual(live.players[0].scoringStats,{points:60,darts:1});
 const confirmed=completeVisit(live);
 assert.equal(scoreAverage(confirmed,0),60);assert.deepEqual(confirmed.players[0].scoringStats,{points:60,darts:3});
 assert.equal(scoreAverage(live),180,'Confirming a partial visit must not mutate its undo snapshot');
 let exact=throwDart(g('x01'),20,3);exact=throwDart(exact,0);exact=throwDart(exact,20);
 assert.equal(scoreAverage(exact),80);assert.deepEqual(exact.players[0].scoringStats,{points:80,darts:3});
});
test('a natural third-dart Bust cancels all turn points and counts three darts once',()=>{
 let state=createGame('x01',['A'],{start:301});
 for(const total of [180,80])state=completeVisit(recordTotal(state,total));
 const before=structuredClone(state);assert.equal(state.players[0].score,41);assert.equal(scoreAverage(state),130);
 state=throwDart(state,1);state=throwDart(state,20);state=throwDart(state,20,3);
 assert.match(state.message,/Bust/);assert.equal(state.players[0].score,41);
 assert.deepEqual(state.players[0].scoringStats,{points:260,darts:9});assert.equal(scoreAverage(state),260/3);
 const repeated=bustTurn(bustTurn(state));assert.deepEqual(repeated.players[0].scoringStats,state.players[0].scoringStats);
 const confirmed=completeVisit(repeated);assert.deepEqual(confirmed.players[0].scoringStats,state.players[0].scoringStats);
 assert.equal(scoreAverage(before),130);assert.deepEqual(before.players[0].scoringStats,{points:260,darts:6});
});
test('explicit and numeric Busts score zero over one complete visit',()=>{
 const fresh=g('x01'),explicit=bustTurn(throwDart(fresh,20,3));
 assert.equal(explicit.players[0].score,501);assert.deepEqual(explicit.players[0].scoringStats,{points:0,darts:3});assert.equal(scoreAverage(explicit),0);
 assert.deepEqual(bustTurn(bustTurn(fresh)).players[0].scoringStats,{points:0,darts:3});
 let low=createGame('x01',['A'],{start:301});for(const total of [180,80])low=completeVisit(recordTotal(low,total));
 const busted=recordTotal(low,60);
 assert.equal(busted.players[0].score,41);assert.deepEqual(busted.players[0].scoringStats,{points:260,darts:9});
 assert.deepEqual(bustTurn(busted).players[0].scoringStats,busted.players[0].scoringStats);
 const replaced=bustTurn(recordTotal(g('x01'),100));assert.deepEqual(replaced.players[0].scoringStats,{points:0,darts:3});
});
test('an exact two-dart checkout uses two darts in the final game average',()=>{
 let state=createGame('x01',['A'],{start:301});
 for(const total of [180,80])state=completeVisit(recordTotal(state,total));
 state=throwDart(state,1);state=throwDart(state,20,2);
 assert.deepEqual(state.winner,[0]);assert.deepEqual(state.players[0].scoringStats,{points:301,darts:8});assert.equal(scoreAverage(state),301*3/8);
 assert.equal(completeVisit(state),state);assert.equal(scoreAverage(state),301*3/8);
});
test('manual checkout dart counts produce weighted averages and reject impossible counts',()=>{
 let state=createGame('x01',['A'],{start:301});for(const total of [180,81])state=completeVisit(recordTotal(state,total));
 const before=structuredClone(state),single=recordTotal(state,40,'double',1),two=recordTotal(state,40,'double',2),three=recordTotal(state,40,'double');
 assert.equal(scoreAverage(single),301*3/7);assert.equal(single.darts[0].dartsUsed,1);
 assert.equal(scoreAverage(two),301*3/8);assert.equal(scoreAverage(three),301*3/9);assert.deepEqual(state,before);
 for(const bad of [0,4,1.5,'1',null])assert.throws(()=>recordTotal(state,40,'double',bad),/Choose 1, 2 or 3 darts/);
 assert.throws(()=>recordTotal(state,20,'',1),/Only a checkout/);
 let sixty=createGame('x01',['A'],{start:301});for(const total of [180,61])sixty=completeVisit(recordTotal(sixty,total));
 assert.throws(()=>recordTotal(sixty,60,'double',1),/not possible.*dart count/);
 assert.deepEqual(recordTotal(sixty,60,'double',2).winner,[0]);
 let bull=createGame('x01',['A'],{start:301});for(const total of [180,71])bull=completeVisit(recordTotal(bull,total));
 assert.deepEqual(recordTotal(bull,50,'bullseye',1).players[0].scoringStats,{points:301,darts:7});
 const invalidFinish=recordTotal(state,40,'bullseye',1);assert.equal(invalidFinish.winner,null);assert.deepEqual(invalidFinish.players[0].scoringStats,{points:261,darts:9});
});
test('straight-out checkout counts still require physically possible fields',()=>{
 let state=createGame('x01',['A'],{start:301,doubleOut:false});for(const total of [180,61])state=completeVisit(recordTotal(state,total));
 assert.deepEqual(recordTotal(state,60,'',1).players[0].scoringStats,{points:301,darts:7});
 let high=createGame('x01',['A'],{start:301,doubleOut:false});high=completeVisit(recordTotal(high,180));
 assert.throws(()=>recordTotal(high,121,'',2),/not possible.*dart count/);assert.deepEqual(recordTotal(high,121).winner,[0]);
});
test('Count Up averages include total visits, exact hits and zero-point darts',()=>{
 let state=createGame('countup',['A']);state=endTurn(recordTotal(state,100));
 state=throwDart(state,20,3);state=throwDart(state,0);state=throwDart(state,20);
 assert.equal(state.players[0].score,180);assert.deepEqual(state.players[0].scoringStats,{points:180,darts:6});assert.equal(scoreAverage(state),90);
 assert.equal(scoreAverage(endTurn(state)),90);assert.throws(()=>recordTotal(createGame('countup',['A']),40,'',2),/Only a checkout/);
});
test('legacy games stay untracked until a new game and never fabricate old dart counts',()=>{
 for(const mode of ['x01','countup']){
  let legacy=createGame(mode,['A']);delete legacy.players[0].scoringStats;
  assert.equal(scoreAverage(legacy),null);
  legacy=endTurn(recordTotal(legacy,100));assert.equal(scoreAverage(legacy),null);
  legacy=throwDart(legacy,20);assert.equal(scoreAverage(legacy),null);assert.equal('scoringStats' in legacy.players[0],false);
  if(mode==='x01')assert.equal(scoreAverage(bustTurn(legacy)),null);
  const rematch=createGame(mode,legacy.players.map(player=>player.name),legacy.options);assert.deepEqual(rematch.players[0].scoringStats,{points:0,darts:0});
  assert.equal(scoreAverage(recordTotal(rematch,100)),100);
 }
 const invalid=g('x01');invalid.players[0].scoringStats={points:NaN,darts:3};assert.equal(scoreAverage(invalid),null);
});

test('Halve-it Bullseye scores on Double and the selected Triple house rule',()=>{
 for(const round of [3,6]){
  const game=createGame('halve',['A']);game.round=round;
  assert.equal(game.options.bullseyeOnTriple,true);assert.equal(halveHit(game,{n:25,m:2}),true);
  const next=endTurn(throwDart(game,25,2));assert.equal(next.players[0].score,90);
  assert.equal(game.players[0].score,40,'Scoring must preserve the undo snapshot.');
  const missed=endTurn(throwDart(game,25));assert.equal(missed.players[0].score,20,'Outer Bull is not a double or triple.');
 }
 const standard=createGame('halve',['A'],{bullseyeOnTriple:false});standard.round=6;
 assert.equal(halveHit(standard,{n:25,m:2}),false);assert.equal(endTurn(throwDart(standard,25,2)).players[0].score,20);
 assert.equal(endTurn(throwDart(standard,20,3)).players[0].score,100);
 const bull=createGame('halve',['A']);bull.round=9;
 assert.equal(endTurn(throwDart(bull,25)).players[0].score,65);assert.equal(endTurn(throwDart(bull,25,2)).players[0].score,90);
 assert.throws(()=>throwDart(bull,25,3),/Invalid dart/,'The house rule scores a real Bullseye, not a nonexistent triple Bull.');
});

test('Cricket hit averages count successful darts once and remain player-specific',()=>{
 for(const mode of ['cricket','cutthroat']){
  const original=createGame(mode,['A','B']);assert.equal(hitAverage(original),null);assert.deepEqual(original.players[0].hitStats,{hits:0,darts:0});
  let game=throwDart(original,20,3);assert.deepEqual(game.players[0].hitStats,{hits:1,darts:1});
  game=throwDart(throwDart(game,0),0);assert.equal(hitAverage(game,0),1);assert.equal(hitAverage(game,1),null);
  game=endTurn(game);game=throwDart(throwDart(throwDart(game,15),16,2),0);
  assert.equal(hitAverage(game,1),2);assert.equal(hitAverage(game,0),1);
  assert.deepEqual(original.players[0].hitStats,{hits:0,darts:0});
  assert.equal(hitAverage(JSON.parse(JSON.stringify(game)),1),2);
 }
});

test('Cricket target accuracy includes Bull and selected ring rows but excludes other numbers',()=>{
 let game=createGame('cricket',['A','B']);
 game=throwDart(game,null,2,'double');game=throwDart(game,null,3,'triple');game=throwDart(game,25,2);
 assert.equal(hitAverage(game),3);assert.deepEqual(game.players[0].hitStats,{hits:3,darts:3});
 const classic=createGame('cricket',['A','B'],{cricketVariant:'classic'});
 let missed=throwDart(throwDart(throwDart(classic,7,2),14,3),0);assert.equal(hitAverage(missed),0);
 classic.players[0].marks[20]=3;classic.players[1].marks[20]=3;
 const closed=endTurn(throwDart(classic,20,3));assert.equal(closed.players[0].score,0);assert.equal(hitAverage(closed,0),1,'A dart still hit a Cricket target even when it was closed.');
});

test('Cricket hit averages count skipped darts on ended turns and actual darts on winning turns',()=>{
 let game=createGame('cricket',['A','B']);game=endTurn(throwDart(game,20,3));
 assert.deepEqual(game.players[0].hitStats,{hits:1,darts:3});assert.equal(hitAverage(game,0),1);
 assert.equal(endTurn(game),game,'A second End turn must not add missed darts.');
 const final=createGame('cricket',['A']);final.players[0].marks=Object.fromEntries(cricketTargets(final).map(n=>[n,3]));final.players[0].marks[25]=2;
 const won=throwDart(final,25);assert.deepEqual(won.winner,[0]);assert.deepEqual(won.players[0].hitStats,{hits:1,darts:1});
 assert.equal(hitAverage(won),3);assert.equal(endTurn(won),won);
});

test('Cricket legacy and malformed hit counts never invent historical averages',()=>{
 let legacy=createGame('cricket',['A']);delete legacy.players[0].hitStats;
 assert.equal(hitAverage(legacy),null);legacy=endTurn(throwDart(legacy,20));assert.equal(hitAverage(legacy),null);assert.equal('hitStats' in legacy.players[0],false);
 const rematch=createGame('cricket',['A']);assert.deepEqual(rematch.players[0].hitStats,{hits:0,darts:0});
 for(const hitStats of [{hits:4,darts:3},{hits:-1,darts:3},{hits:NaN,darts:3},{hits:1,darts:0}]){rematch.players[0].hitStats=hitStats;assert.equal(hitAverage(rematch),null);}
 assert.equal(hitAverage(createGame('x01',['A'])),null);
});
