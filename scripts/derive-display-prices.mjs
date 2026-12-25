// Public display-only derived prices, never financial settlement rates.
export const SOURCE='https://open.er-api.com/v6/latest/MZN';
const CURRENCIES=['USD','EUR','GBP','ZAR','BRL','AOA','INR'];
const AMOUNTS=[5000,200000,450000,850000,650000,1050000];
const MAX_AGE=36*3600;
export function derivePrices(data,now=Math.floor(Date.now()/1000)){
 const last=data?.time_last_update_unix,next=data?.time_next_update_unix;
 if(data?.result!=='success'||data.base_code!=='MZN'||data.rates?.MZN!==1||
 !Number.isSafeInteger(last)||!Number.isSafeInteger(next)||last>now+300||now-last>MAX_AGE||next<=now||next-last>MAX_AGE||
 (data.time_eol_unix!==0&&(!Number.isSafeInteger(data.time_eol_unix)||data.time_eol_unix<=now)))throw Error('unavailable');
 const values={};
 for(const c of CURRENCIES){
  const rate=data.rates[c];
  if(typeof rate!=='number'||!Number.isFinite(rate)||rate<=0||rate>100000)throw Error('unavailable');
  // 2-decimal display only. Convert original minor units to target minor units;
  // convert decimal source rate to an integer ratio before rounding.
  const dec=String(rate); if(!/^\d+(?:\.\d{1,12})?$/.test(dec))throw Error('unavailable');
  const [whole,frac='']=dec.split('.'),den=10n**BigInt(frac.length),num=BigInt(whole+frac);
  values[c]=Object.fromEntries(AMOUNTS.map(a=>[a,Number((BigInt(a)*num*2n+den)/(den*2n))]));
 }
 return {base:'MZN',source:'ExchangeRate-API',asOf:last,validUntil:next,values};
}
