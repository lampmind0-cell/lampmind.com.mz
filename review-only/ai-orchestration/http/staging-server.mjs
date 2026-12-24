import {createServer} from 'node:http';import {randomBytes,timingSafeEqual} from 'node:crypto';import {readFileSync} from 'node:fs';
import {makeQuote,orchestrate} from '../orchestrator.mjs';import {createD1Meter} from './d1-meter.mjs';import {localDb} from './local-db.mjs';
const opaque=()=>randomBytes(32).toString('hex');
const eq=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const good={schemaValid:true,safetyPass:true,sourceClaimsVerified:true,privacyPass:true,typeSpecificPass:true,qualityPass:true};
const services=['chatbot','website','document','slides','image'];
const reg={approved:true,qualityVerified:true,contractVerified:true,services,roles:['draft','review'],languages:['pt','en','fr','es']};
const files=new Map([['/','review.html'],['/review.mjs','review.mjs']]);
export async function startReview({fixture={},now=Date.now(),accountUsed=33,dailyRequests=10,credits=100}={}){
 const {db,sql}=localDb({now,accountUsed,dailyRequests,credits});const sessions=new Map(),quotes=new Map();let dispatch=0;let origin='';const started=Date.now();const clock=()=>now+Date.now()-started;
 function mint(actor){if(!['actor0001','actor0002'].includes(actor))throw Error('fixture only');const sid=opaque(),csrf=opaque();sessions.set(sid,{actor,csrf,expires:Date.now()+30*60*1000});return {cookie:'lm_review='+sid+'; HttpOnly; SameSite=Strict; Path=/',csrf}}
 const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
 const send=(r,status,x)=>{r.writeHead(status,{...headers,'content-type':'application/json; charset=utf-8'});r.end(JSON.stringify(x))};
 async function body(req){if(req.headers['content-type']!=='application/json')throw Error('type');let s='';for await(const b of req){s+=b;if(Buffer.byteLength(s)>4096)throw Error('size')}return JSON.parse(s)}
 const server=createServer(async(req,res)=>{
 try{
  if(req.headers.host!==new URL(origin).host)return send(res,403,{error:'host'});
  const sid=(req.headers.cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith('lm_review='))?.slice(10);
  const session=sessions.get(sid);if(!session||session.expires<=Date.now())return send(res,401,{error:'authentication_required'});
  if(req.method==='GET'&&files.has(req.url)){res.writeHead(200,{...headers,'content-type':req.url==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8'});return res.end(readFileSync(new URL(files.get(req.url),import.meta.url)))}
  if(req.method==='GET'&&req.url==='/api/session')return send(res,200,{csrf:session.csrf,mode:'isolated_mock',billable:false});
  if(req.method!=='POST'||!['/api/quote','/api/generate'].includes(req.url))return send(res,404,{error:'not_found'});
  if(req.headers.origin!==origin||!eq(req.headers['x-csrf-token'],session.csrf))return send(res,403,{error:'csrf'});
  let x;try{x=await body(req)}catch{return send(res,400,{error:'invalid_body'})}
  const c={authenticated:true,tenant:'tenant001',actor:session.actor,adult:true,dataClass:'public-nonsensitive',safetyApproved:true,explicitServiceAccess:true};
  if(req.url==='/api/quote'){
   if(x?.consent!==true)return send(res,400,{error:'consent_required'});
   const {consent,...input}=x;if(Object.hasOwn(input,'acceptedQuoteId'))return send(res,400,{error:'invalid_quote'});
   const q=await makeQuote(input,c,clock());if(!q)return send(res,400,{error:'invalid_quote'});
   quotes.set(q.quoteId,{q,input});return send(res,200,{quoteId:q.quoteId,maxUnits:q.maxUnits,maxProviderNeurons:q.maxProviderNeurons,maxUsdMicros:0,expires:q.expires,billable:false});
  }
  if(x?.accept!==true||Object.keys(x).sort().join(',')!=='accept,quoteId')return send(res,400,{error:'explicit_accept_required'});
  const v=quotes.get(x.quoteId);if(!v||v.q.actor!==session.actor||v.q.tenant!==c.tenant)return send(res,404,{error:'quote_not_found'});
  const deps={mode:'isolated_mock',now:clock,ledger:createD1Meter(db,v.q,clock),registry:{'cf-granite':reg,'cf-mistral':reg,'cf-flux':reg},policies:{cloudflare:{enabled:true,verified:true,termsReviewed:true,billingVerified:true,freeOnly:true,tariffVerified:true,accountScope:'cloudflare_fixture',models:['cf-granite','cf-mistral','cf-flux']}},quota:{verified:true,plan:'free',accountWide:true,accountScope:'cloudflare_fixture',providerDailyNeurons:10000,observedAt:now},getQuote:async id=>id===v.q.quoteId?v.q:null,
   verify:async event=>fixture.verify?fixture.verify(event):({...good,qualityPass:true}),
   vault:{get:async()=>{throw Error('no live providers')}},http:async()=>{throw Error('no outbound network')},env:{AI:{run:async(m,a)=>{dispatch++;if(fixture.run)return fixture.run(m,a);return {response:JSON.stringify({answer:'Rascunho de ensaio local. Revê antes de utilizar.',refused:false}),usage:{prompt_tokens:100,completion_tokens:20}}}}},timeoutMs:1000};
  const result=await orchestrate({...v.input,acceptedQuoteId:x.quoteId},c,deps);return send(res,200,result);
 }catch{return send(res,500,{error:'review_internal_error'})}
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});origin='http://127.0.0.1:'+server.address().port;
 return {origin,mint,sql,dispatch:()=>dispatch,close:async()=>{await new Promise(ok=>server.close(ok));sql.close()}};
}
