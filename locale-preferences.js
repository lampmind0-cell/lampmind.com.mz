/* Locale preference: browser locale, never location/IP. No network. */
(function(global){
'use strict';
const KEY='lampmind_preferences_v1', supportedLanguages=['pt','en','fr','es'], supportedCurrencies=['MZN','USD','EUR','GBP','ZAR','BRL','AOA','INR'];
const regions={MZ:'MZN',PT:'EUR',BR:'BRL',US:'USD',GB:'GBP',ZA:'ZAR',AO:'AOA',IN:'INR',AT:'EUR',BE:'EUR',HR:'EUR',CY:'EUR',EE:'EUR',FI:'EUR',FR:'EUR',DE:'EUR',GR:'EUR',IE:'EUR',IT:'EUR',LV:'EUR',LT:'EUR',LU:'EUR',MT:'EUR',NL:'EUR',SK:'EUR',SI:'EUR',ES:'EUR',BG:'EUR'};
function defaults(languages){
 let list=[]; for(const raw of languages||[]){if(typeof raw!=='string'||raw.length>100)continue;try{const l=new Intl.Locale(raw);list.push(l)}catch{}}
 const primary=list[0], lang=list.find(l=>supportedLanguages.includes(l.language))?.language||'pt';
 const region=primary?.region||'MZ';
 return {language:lang,country:Object.hasOwn(regions,region)?region:'OTHER',currency:regions[region]||'MZN'};
}
function resolve(raw,automatic){return {
 language:supportedLanguages.includes(raw?.language)?raw.language:automatic.language,
 country:typeof raw?.country==='string'&&(raw.country==='OTHER'||Object.hasOwn(regions,raw.country))?raw.country:automatic.country,
 currency:supportedCurrencies.includes(raw?.currency)?raw.currency:automatic.currency
}}
const auto=defaults(global.navigator?.languages?.length?global.navigator.languages:[global.navigator?.language]);
function read(){try{let raw=JSON.parse(global.localStorage?.getItem(KEY)||'{}');return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}}catch{return {}}}
let preferences=read();
function current(){return resolve(preferences,auto)}
function save(next){preferences={...preferences,...next}}
const api={defaults,resolve,auto,current,read,save,regions,supportedLanguages,supportedCurrencies};
global.lmLocale=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
