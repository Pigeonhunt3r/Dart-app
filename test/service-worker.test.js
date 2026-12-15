import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

test('activating a PWA update leaves other installations on the same origin cached',async()=>{
 const worker=await readFile(new URL('../service-worker.js',import.meta.url),'utf8');
 const entries=new Map([['oche-club-v33',[]]]);
 const caches={
  async open(name){
   if(!entries.has(name))entries.set(name,[]);
   return {addAll:async assets=>entries.set(name,Array.from(assets))};
  },
  async keys(){return [...entries.keys()];},
  async delete(name){return entries.delete(name);}
 };
 async function activate(scope,source){
  const handlers={};
  const self={registration:{scope},clients:{claim:async()=>{}},addEventListener:(name,handler)=>{handlers[name]=handler;}};
  runInNewContext(source,{self,caches});
  for(const name of ['install','activate']){
   let completed;
   handlers[name]({waitUntil:promise=>{completed=promise;}});
   await completed;
  }
 }

 const first='https://oche.example/first/',second='https://oche.example/second/';
 await activate(first,worker);
 const firstCache=[...entries.keys()].find(name=>name.includes(encodeURIComponent(first)));
 assert.ok(firstCache);
 assert.ok(entries.get(firstCache).includes('./src/state-validation.js'));
 assert.ok(entries.get(firstCache).includes('./src/bot.js'));
 await activate(second,worker);
 const secondCache=[...entries.keys()].find(name=>name.includes(encodeURIComponent(second)));
 assert.ok(secondCache);
 assert.ok(entries.has(firstCache));
 const oldFirstCache=firstCache.slice(0,firstCache.lastIndexOf(':')+1)+'older';
 entries.set(oldFirstCache,[]);
 await activate(first,worker);
 assert.ok(entries.has(firstCache));
 assert.equal(entries.has(oldFirstCache),false);
 assert.ok(entries.has(secondCache));
 assert.ok(entries.has('oche-club-v33'));
});
