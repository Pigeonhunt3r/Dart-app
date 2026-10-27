import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveLanguage,translate,DANISH,LANGUAGES,CATALOGS,languagePreference,saveLanguagePreference} from '../src/i18n.js';
import {gameMessage} from '../src/engine.js';

test('supported languages follow the primary device language, with English fallback',()=>{
 for(const locale of ['da','da-DK','da-GL','DA-dk','da_Latn_DK'])assert.equal(resolveLanguage([locale,'en']), 'da');
 for(const locale of ['en','en-US','en-GB','it-IT','sv-SE','zh-CN','invalid'])assert.equal(resolveLanguage([locale,'da']), 'en');
 for(const empty of [undefined,null,[],[''],[null]])assert.equal(resolveLanguage(empty),'en');
 assert.equal(resolveLanguage('da-DK'),'da');assert.equal(resolveLanguage(['','da-DK']),'da');
 for(const [locale,expected] of [['de-DE','de'],['DE-at','de'],['es-MX','es'],['es_AR','es'],['fr-CA','fr'],['pt-BR','pt-BR'],['pt-PT','pt-BR'],['PT_br','pt-BR']])assert.equal(resolveLanguage([locale,'en']),expected);
});
test('English defaults and Danish translations cover controls, guides and checkout help',()=>{
 for(const [english,danish] of Object.entries(DANISH)){
  assert.equal(translate(english,'en'),english);assert.equal(translate(english,'da'),danish);
  assert.ok(english.length&&danish.length);
 }
 assert.equal(translate('Around the World','da'),'Jorden rundt');
 assert.equal(translate('Done','da'),'Færdig');
 assert.equal(translate('CHECKOUT OPTIONS','da'),'LUKKEMULIGHEDER');
 assert.equal(translate('A future English label','de'),'A future English label');
});
test('saved winner and bust messages follow the current language without changing names',()=>{
 const players=[{name:'Spiller <1>'},{name:'Anna'}];
 assert.equal(gameMessage({players,winner:[0],message:'Spiller <1> vinder!'}),'Spiller <1> wins!');
 assert.equal(gameMessage({players,winner:[0,1],message:''}),'Spiller <1> & Anna win!');
 assert.equal(gameMessage({players,winner:null,message:'Bust! Hele turen er annulleret.'}),'Bust! Points from this turn are cancelled.');
 assert.equal(translate('{players} wins!','da',{players:'Anna & Bo'}),'Anna & Bo vinder!');
});
test('language choices require acknowledged persistence and system clears the browser override',()=>{
 const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const originalNative=globalThis.OcheLocale;
 const values=new Map();
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}});
  delete globalThis.OcheLocale;
  assert.equal(languagePreference(),'system');
  assert.equal(saveLanguagePreference('da'),true);assert.equal(languagePreference(),'da');
  assert.equal(saveLanguagePreference('en'),true);assert.equal(languagePreference(),'en');
  for(const {code} of LANGUAGES){assert.equal(saveLanguagePreference(code),true);assert.equal(languagePreference(),code);}
  assert.equal(saveLanguagePreference('system'),true);assert.equal(languagePreference(),'system');assert.equal(values.size,0);
  assert.equal(saveLanguagePreference('invalid'),false);
  globalThis.OcheLocale={preference:()=> 'system',setPreference:()=>false};
  assert.equal(saveLanguagePreference('da'),false);assert.equal(languagePreference(),'system');assert.equal(values.size,0);
  globalThis.OcheLocale={preference:()=> 'en',setPreference:value=>value==='en'};
  assert.equal(languagePreference(),'en');assert.equal(saveLanguagePreference('en'),true);
 }finally{
  if(originalStorage)Object.defineProperty(globalThis,'localStorage',originalStorage);else delete globalThis.localStorage;
  if(originalNative)globalThis.OcheLocale=originalNative;else delete globalThis.OcheLocale;
 }
});

// Missing keys and altered placeholders are regressions even when English fallback looks valid.
test('all offline catalogues cover the same strings and preserve score/name placeholders',()=>{
 const keys=Object.keys(DANISH).sort(),placeholders=text=>[...text.matchAll(/\{\w+\}/g)].map(match=>match[0]).sort();
 for(const [language,catalogue] of Object.entries(CATALOGS)){
  assert.deepEqual(Object.keys(catalogue).sort(),keys,language);
  for(const [key,value] of Object.entries(catalogue)){
   assert.ok(typeof value==='string'&&value.trim().length,`${language}: ${key}`);
   assert.deepEqual(placeholders(value),placeholders(key),`${language}: ${key}`);
  }
  const name='Ana <3> & Bø';
  assert.ok(translate('{players} wins!',language,{players:name}).includes(name));
  assert.equal(translate('A future English label',language),'A future English label');
 }
 assert.equal(translate('Done','de-DE'),'Fertig');
 assert.equal(translate('Done','es-MX'),'Listo');
 assert.equal(translate('Done','fr-CA'),'Valider');
 assert.equal(translate('Done','pt-PT'),'Concluir');
});
