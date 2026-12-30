const KEY='lampmind_preferences_v1',CACHE='lampmind_display_prices_v1';
const currencies=['MZN','USD','EUR','GBP','ZAR','BRL','AOA','INR'];
const allowedAmounts=[0,5000,200000,450000,850000,650000,1050000];
let state=null,busy=false,retryAt=0,queued=false,timer;
const now=()=>Math.floor(Date.now()/1000);
export function selectedCurrency(raw){return currencies.includes(raw)?raw:'MZN'}
export function validSnapshot(s,t=now()){
 return s?.base==='MZN'&&s.source==='ExchangeRate-API'&&Number.isSafeInteger(s.asOf)&&Number.isSafeInteger(s.validUntil)&&s.asOf<=t+300&&t-s.asOf<=36*3600&&s.validUntil>t&&s.validUntil-s.asOf<=36*3600&&currencies.slice(1).every(c=>allowedAmounts.slice(1).every(a=>Number.isSafeInteger(s.values?.[c]?.[a])&&s.values[c][a]>=0&&s.values[c][a]<1e12));
}
export function convertedLabel(minor,c,s,t=now(),locale='pt-PT'){
 if(!allowedAmounts.includes(minor)||selectedCurrency(c)==='MZN')return '';
 if(minor===0)return '0 '+c;
 if(!validSnapshot(s,t))return '';
 return '≈ '+new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2}).format(s.values[c][minor]/100)+' '+c;
}
/** Replace only the known reference amount; keep availability/quote context. */
export function singlePriceLabel(native,minor,c,s,t=now(),locale='pt-PT'){
 if(typeof native!=='string'||!allowedAmounts.includes(minor))return {text:native,usedRate:false};
 const matches=[...native.matchAll(/(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+) (?:MZN|MT)(?=\b|\/)/g)];
 if(matches.length!==1)return {text:native,usedRate:false};
 const amount=Number(matches[0][0].replace(/(?:MZN|MT)|[ \u00a0\u202f]/g,''))*100;
 if(amount!==minor)return {text:native,usedRate:false};
 const label=convertedLabel(minor,c,s,t,locale);
 if(!label)return {text:native,usedRate:false};
 return {text:native.slice(0,matches[0].index)+label+native.slice(matches[0].index+matches[0][0].length),usedRate:minor!==0};
}
export function multiplePriceLabels(native,c,s,t=now(),locale='pt-PT'){
 if(typeof native!=='string')return {text:native,usedRate:false};
 let usedRate=false;
 const text=native.replace(/(?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+) (?:MZN|MT)(?=\b|\/)/g,amount=>{
  const minor=Number(amount.replace(/(?:MZN|MT)|[ \u00a0\u202f]/g,''))*100;
  const result=singlePriceLabel(amount,minor,c,s,t,locale);usedRate||=result.usedRate;return result.text;
 });
 return {text,usedRate};
}
function preference(){const market=typeof document!=='undefined'?document.getElementById('market'):null;if(market?.form?.id==='planner'&&market.value==='moz')return 'MZN';return selectedCurrency(globalThis.lmLocale?.current().currency||'MZN')}
function fromCache(){try{let s=JSON.parse(localStorage.getItem(CACHE)||'null');return validSnapshot(s)?s:null}catch{return null}}
function status(c){
 if(c==='MZN')return '';
 const lang=globalThis.lmLocale?.current().language||'pt';
 const copy={pt:['A actualizar câmbio… Os valores em MZN continuam válidos.','Câmbio temporariamente indisponível. Valores originais em MZN.','Valores aproximados em ','. Nas compras directas, a ePay cobra em meticais (MZN). Para encomendas, confirma o valor e a moeda no orçamento.'],en:['Updating exchange rate… Original MZN values remain valid.','Exchange rate temporarily unavailable. Original MZN values.','Approximate values in ','. For direct purchases, ePay charges in Mozambican meticais (MZN). For custom orders, check the amount and currency in the quote.'],fr:['Actualisation du taux… Les valeurs en MZN restent valables.','Taux temporairement indisponible. Valeurs originales en MZN.','Valeurs approximatives en ','. Pour les achats directs, ePay facture en meticais mozambicains (MZN). Pour les commandes sur devis, vérifiez le montant et la devise.'],es:['Actualizando el cambio… Los valores en MZN siguen siendo válidos.','Cambio temporalmente no disponible. Valores originales en MZN.','Valores aproximados en ','. En compras directas, ePay cobra en meticales mozambiqueños (MZN). Para encargos, comprueba el importe y la moneda en el presupuesto.']}[lang];
 if(!validSnapshot(state))return copy[busy?0:1];
 const day=new Intl.DateTimeFormat(lang==='pt'?'pt-PT':lang,{timeZone:'Africa/Maputo',dateStyle:'medium',timeStyle:'short'}).format(state.asOf*1000);
 return copy[2]+c+' · '+day+' CAT'+copy[3];
}
function draw(){
 let c=preference();
 const lang=globalThis.lmLocale?.current().language||'pt';
 document.querySelectorAll('[data-lm-price-minor][data-lm-price-base]').forEach(el=>{
   const minor=Number(el.dataset.lmPriceMinor),base=el.dataset.lmPriceBase;
   const translated=globalThis.lmLocale?.t?.(base,lang)||base;
   const result=el.dataset.lmPriceMinor==='multi'?multiplePriceLabels(translated,c,state,now(),lang==='pt'?'pt-PT':lang):singlePriceLabel(translated,minor,c,state,now(),lang==='pt'?'pt-PT':lang);
   if(el.textContent!==result.text)el.textContent=result.text;
   el.dataset.lmFxConverted=String(result.usedRate);
 });
 document.querySelectorAll('[data-lm-fx-credit]').forEach(el=>{
   const scope=el.closest('.lm59-content,.lm-service-page')||document.body;
   const visible=!!scope.querySelector('[data-lm-fx-converted="true"]');
   el.hidden=!visible;
   if(visible&&!el.firstChild){let link=document.createElement('a');link.href='https://www.exchangerate-api.com';link.rel='noopener noreferrer';link.target='_blank';link.textContent='Rates By Exchange Rate API';el.append(link)}
 });
 document.querySelectorAll('[data-lm-fx-note]').forEach(el=>{
   let text=status(c),key=c+'|'+text;
   if(el.dataset.fxDrawn===key)return;
   el.dataset.fxDrawn=key;el.hidden=!text;el.replaceChildren(document.createTextNode(text));
   if(text&&validSnapshot(state)){let link=document.createElement('a');link.href='https://www.exchangerate-api.com';link.rel='noopener noreferrer';link.target='_blank';link.textContent='Rates By Exchange Rate API';el.append(document.createTextNode(' · '),link)}
 });
 if(timer)clearTimeout(timer);if(c!=='MZN'&&document.querySelector('[data-lm-price-minor], [data-lm-fx-note]')){if(validSnapshot(state))timer=setTimeout(schedule,Math.max(1000,Math.min(2147483647,(state.validUntil-now())*1000+100)));else if(!busy&&retryAt>Date.now()&&!document.hidden)timer=setTimeout(schedule,Math.max(1000,retryAt-Date.now()+100));}
}
async function refresh(){
 let c=preference();if(c==='MZN'||document.hidden||!document.querySelector('[data-lm-price-minor], [data-lm-fx-note]'))return;
 if(validSnapshot(state)||busy||Date.now()<retryAt)return;state=fromCache();if(state){draw();return}
 busy=true;draw();
 try{
  const res=await fetch('/display-prices.json',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'default',signal:AbortSignal.timeout(8000)});
  if(!res.ok)throw Error('unavailable');let s=await res.json();if(!validSnapshot(s))throw Error('unavailable');state=s;try{localStorage.setItem(CACHE,JSON.stringify(s))}catch{}
 }catch{state=null;retryAt=Date.now()+120000}
 finally{busy=false;draw()}
}
function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;draw();refresh()})}
if(typeof document!=='undefined'){
 state=fromCache();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
 window.addEventListener('lampmind:currency-change',schedule);window.addEventListener('lampmind:locale-change',schedule);window.addEventListener('online',schedule);document.addEventListener('visibilitychange',schedule);schedule();
}
