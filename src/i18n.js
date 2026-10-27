// All catalogues ship with the app. English is the fallback for unsupported languages.
import {DANISH} from './locales/da.js';
import GERMAN from './locales/de.js';
import SPANISH from './locales/es.js';
import FRENCH from './locales/fr.js';
import PORTUGUESE from './locales/pt-BR.js';
export {DANISH};
export const LANGUAGES=Object.freeze([
 {code:'en',name:'English',badge:'EN'},
 {code:'da',name:'Dansk',badge:'DA'},
 {code:'de',name:'Deutsch',badge:'DE'},
 {code:'es',name:'Español',badge:'ES'},
 {code:'fr',name:'Français',badge:'FR'},
 {code:'pt-BR',name:'Português (Brasil)',badge:'PT'}
].map(Object.freeze));
export const CATALOGS=Object.freeze({da:DANISH,de:GERMAN,es:SPANISH,fr:FRENCH,'pt-BR':PORTUGUESE});
const choices=new Set(['system',...LANGUAGES.map(language=>language.code)]);
export function resolveLanguage(preferences){
 const languages=typeof preferences==='string'?[preferences]:preferences;
 const preferred=Array.isArray(languages)?languages.find(value=>typeof value==='string'&&value.trim()):null;
 const base=preferred?.trim().toLowerCase().split(/[-_]/)[0];
 if(base==='pt')return 'pt-BR';
 return ['da','de','es','fr'].includes(base)?base:'en';
}
export function languagePreference(){
 try{const value=globalThis.OcheLocale?.preference?.();if(choices.has(value))return value;}catch{}
 try{const value=globalThis.localStorage?.getItem('oche-language');if(choices.has(value)&&value!=='system')return value;}catch{}
 return 'system';
}
export function saveLanguagePreference(value){
 if(!choices.has(value))return false;
 try{
  if(typeof globalThis.OcheLocale?.setPreference==='function')return globalThis.OcheLocale.setPreference(value)===true;
  if(!globalThis.localStorage)return false;
  if(value==='system')globalThis.localStorage.removeItem('oche-language');else globalThis.localStorage.setItem('oche-language',value);
  return true;
 }catch{return false;}
}
function deviceLanguages(){
 const preference=languagePreference();if(preference!=='system')return [preference];
 try{const native=globalThis.OcheLocale?.language();if(native)return [native];}catch{}
 return globalThis.navigator?.languages?.length?globalThis.navigator.languages:[globalThis.navigator?.language||'en'];
}
export const LANGUAGE=resolveLanguage(deviceLanguages());
export function translate(text,language=LANGUAGE,values={}){
 const result=CATALOGS[resolveLanguage(language)]?.[text]??text;
 return result.replace(/\{(\w+)\}/g,(_,key)=>String(values[key]??'{'+key+'}'));
}
export const t=(text,values)=>translate(text,LANGUAGE,values);
if(globalThis.document){document.documentElement.lang=LANGUAGE;document.title=t('Oche Club · One more throw');}
