// Public display-only derived prices, never financial settlement rates.
const SOURCE='https://open.er-api.com/v6/latest/MZN';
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
function json(body,status=200,ttl=60){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json;charset=UTF-8','Cache-Control':'public, max-age='+ttl,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}})}
export async function onRequest(context){
 const {request}=context;
 if(request.method!=='GET'||new URL(request.url).search)return json({error:'unavailable'},405,0);
 const cache=globalThis.caches?.default, key=new Request(new URL('/api/display-prices',request.url).href);
 const now=Math.floor(Date.now()/1000);
 try{
  if(cache){const hit=await cache.match(key);if(hit){const b=await hit.clone().json();if(hit.status===503 || b.validUntil>now&&b.asOf<=now+300&&now-b.asOf<=MAX_AGE)return hit}}
  const rsp=await fetch(SOURCE,{method:'GET',redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.timeout(6000),cf:{cacheEverything:true,cacheTtl:1800}});
  if(!rsp.ok||!rsp.headers.get('Content-Type')?.includes('application/json'))throw Error('unavailable');
  const size=Number(rsp.headers.get('Content-Length')||0);if(size>65536)throw Error('unavailable');const reader=rsp.body?.getReader();if(!reader)throw Error('unavailable');let length=0,body='';const decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>65536){await reader.cancel();throw Error('unavailable')}body+=decoder.decode(value,{stream:true})}body+=decoder.decode();
  const result=derivePrices(JSON.parse(body),now);
  const out=json(result,200,Math.max(1,Math.min(result.validUntil-now,1800)));
  if(cache&&context.waitUntil)context.waitUntil(cache.put(key,out.clone()).catch(()=>{}));return out;
 }catch{
  const out=json({error:'unavailable'},503,120);
  if(cache&&context.waitUntil)context.waitUntil(cache.put(key,out.clone()).catch(()=>{}));return out;
 }
}
