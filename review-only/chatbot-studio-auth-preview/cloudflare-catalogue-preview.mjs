// Separate private preview candidate. No live deployment/configuration. No public credentials.
import {MODEL,neurons,INPUT_LIMIT,OUTPUT_LIMIT,RESERVE_NEURONS} from './cloudflare-ai-pilot.mjs';
const TENANT='lampmind-catalogue-preview';
const LOCALES=Object.freeze({
 pt:{name:'Português',locale:'pt-MZ',instruction:'português de Moçambique',title:'Como podemos ajudar?',intro:'Escolhe uma pergunta sobre a LampMind. Não introduzas nomes, telefones, e-mails, pagamentos ou documentos.',choose:'Escolher pergunta',ask:'Perguntar',ai:'Resposta gerada por IA nesta consulta',local:'Resposta do catálogo (local)',fact:'Informação do catálogo:',unavailable:'Serviço indisponível',fallback:'Consulta directamente a Loja LampMind.',localNote:'Resposta do catálogo. A IA está indisponível ou no limite.',aiNote:'Texto gerado nesta consulta a partir de informação pública. Confirma o facto do catálogo.'},
 en:{name:'English',locale:'en',instruction:'English',title:'How can we help?',intro:'Choose a question about LampMind. Do not enter names, phone numbers, emails, payments or documents.',choose:'Choose a question',ask:'Ask',ai:'AI-generated response for this request',local:'Catalogue response (local)',fact:'Catalogue information:',unavailable:'Service unavailable',fallback:'Please consult the LampMind Store directly.',localNote:'Catalogue response. AI is unavailable or has reached its limit.',aiNote:'Text generated for this request from public information. Check the catalogue fact.'},
 fr:{name:'Français',locale:'fr',instruction:'français',title:'Comment pouvons-nous vous aider ?',intro:'Choisissez une question sur LampMind. Ne saisissez pas de noms, numéros de téléphone, e-mails, paiements ou documents.',choose:'Choisir une question',ask:'Poser la question',ai:'Réponse générée par IA pour cette demande',local:'Réponse du catalogue (locale)',fact:'Information du catalogue :',unavailable:'Service indisponible',fallback:'Consultez directement la boutique LampMind.',localNote:'Réponse du catalogue. IA indisponible ou limite atteinte.',aiNote:'Texte généré pour cette demande à partir d’informations publiques. Vérifiez le fait du catalogue.'},
 es:{name:'Español',locale:'es',instruction:'español',title:'¿Cómo podemos ayudarte?',intro:'Elige una pregunta sobre LampMind. No introduzcas nombres, teléfonos, correos, pagos ni documentos.',choose:'Elegir pregunta',ask:'Preguntar',ai:'Respuesta generada por IA en esta consulta',local:'Respuesta del catálogo (local)',fact:'Información del catálogo:',unavailable:'Servicio no disponible',fallback:'Consulta directamente la tienda LampMind.',localNote:'Respuesta del catálogo. La IA no está disponible o ha alcanzado su límite.',aiNote:'Texto generado en esta consulta a partir de información pública. Verifica el dato del catálogo.'}
});
const QA=Object.freeze({
 ebooks:{pt:{q:'Onde encontro os e-books?',fact:'Na Loja LampMind, consulta a categoria de e-books e os recursos gratuitos disponíveis.',anchor:/loja|e-books|recursos/i},en:{q:'Where can I find e-books?',fact:'In the LampMind Store, browse the e-book category and available free resources.',anchor:/store|e-books|resources/i},fr:{q:'Où trouver les livres numériques ?',fact:'Dans la boutique LampMind, consultez la catégorie des livres numériques et les ressources gratuites disponibles.',anchor:/boutique|livres|ressources/i},es:{q:'¿Dónde encuentro los libros electrónicos?',fact:'En la tienda LampMind, consulta la categoría de libros electrónicos y los recursos gratuitos disponibles.',anchor:/tienda|libros|recursos/i}},
 apps:{pt:{q:'Onde encontro as aplicações?',fact:'Na Loja LampMind, consulta a categoria de aplicações para conhecer as opções disponíveis.',anchor:/loja|aplicaç|opções/i},en:{q:'Where can I find apps?',fact:'Browse the app category in the LampMind Store to see available options.',anchor:/store|app|options/i},fr:{q:'Où trouver les applications ?',fact:'Consultez la catégorie applications de la boutique LampMind pour connaître les options disponibles.',anchor:/boutique|application|options/i},es:{q:'¿Dónde encuentro aplicaciones?',fact:'Consulta la categoría de aplicaciones de la tienda LampMind para ver las opciones disponibles.',anchor:/tienda|aplicaci|opciones/i}},
 services:{pt:{q:'Como pedir um website ou chatbot?',fact:'Explora os serviços LampMind; a proposta é avaliada segundo as necessidades e condições do projecto.',anchor:/serviç|proposta|projecto/i},en:{q:'How do I request a website or chatbot?',fact:'Explore LampMind services; each proposal is reviewed according to the project needs and conditions.',anchor:/service|proposal|project/i},fr:{q:'Comment demander un site web ou un chatbot ?',fact:'Explorez les services LampMind ; la proposition est examinée selon les besoins et conditions du projet.',anchor:/service|proposition|projet/i},es:{q:'¿Cómo solicito un sitio web o chatbot?',fact:'Explora los servicios LampMind; la propuesta se evalúa según las necesidades y condiciones del proyecto.',anchor:/servicio|propuesta|proyecto/i}},
 academy:{pt:{q:'Onde encontro a formação?',fact:'Na Academia LampMind, consulta os conteúdos de formação apresentados.',anchor:/academia|formaç|conteúdos/i},en:{q:'Where can I find training?',fact:'Browse the training content presented in the LampMind Academy.',anchor:/academy|training|content/i},fr:{q:'Où trouver les formations ?',fact:'Consultez les contenus de formation présentés dans l’Académie LampMind.',anchor:/académie|formation|contenu/i},es:{q:'¿Dónde encuentro formación?',fact:'Consulta los contenidos de formación presentados en la Academia LampMind.',anchor:/academia|forma|contenido/i}}
});
const enc=new TextEncoder(),utc=t=>new Date(t).toISOString().slice(0,10),strict=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const htmlHeaders={'content-type':'text/html;charset=UTF-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
const json=(status,x)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json;charset=UTF-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const textLocal=(q,lang)=>({source:'local',answer:q.fact,fact:q.fact,language:LOCALES[lang].locale,note:LOCALES[lang].localNote});
const CLIENT_I18N=Object.fromEntries(Object.entries(LOCALES).map(([lang,v])=>[lang,{...v,questions:Object.fromEntries(Object.entries(QA).map(([key,x])=>[key,x[lang].q]))}]));
const clientJS=`
const words=${JSON.stringify(CLIENT_I18N)};
const q=document.getElementById('question'),lang=document.getElementById('language'),out=document.getElementById('answer'),badge=document.getElementById('source'),fact=document.getElementById('fact'),note=document.getElementById('note'),form=document.getElementById('ask'),button=document.getElementById('send');
function render(){let w=words[lang.value];document.documentElement.lang=w.locale;document.getElementById('title').textContent=w.title;document.getElementById('intro').textContent=w.intro;document.getElementById('choose').textContent=w.choose;button.textContent=w.ask;for(let option of q.options)option.textContent=w.questions[option.value];badge.textContent='';out.textContent='';fact.textContent='';note.textContent=''}
lang.addEventListener('change',render);
form.addEventListener('submit',async e=>{e.preventDefault();let l=lang.value,w=words[l];button.disabled=true;lang.disabled=true;badge.textContent='…';out.textContent='';fact.textContent='';note.textContent='';try{let r=await fetch('/catalogue-preview/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:crypto.randomUUID(),question:q.value,language:l})});let x=await r.json();if(!r.ok||x.language!==w.locale)throw Error('unavailable');badge.textContent=x.source==='ai'?w.ai:w.local;out.textContent=x.answer;if(x.source==='ai')fact.textContent=w.fact+' '+x.fact;note.textContent=x.note||''}catch{badge.textContent=w.unavailable;out.textContent=w.fallback}finally{button.disabled=false;lang.disabled=false}});
`;
const css=`*{box-sizing:border-box}body{margin:0;background:#f0f6fc;color:#203c59;font:16px/1.6 system-ui,sans-serif}header{padding:20px;background:#fff;color:#144b7c;font-weight:800;letter-spacing:.1em}main{max-width:780px;margin:auto;padding:20px}.hero{border-radius:22px;padding:28px;background:#154e80;color:#fff}.hero h1{font-size:clamp(24px,5vw,38px)}.card{margin-top:16px;border:1px solid #cbdded;border-radius:16px;padding:22px;background:white}label{display:grid;gap:6px}select,button{font:inherit;width:100%;max-width:100%;padding:12px;border:1px solid #b7cde1;border-radius:8px;background:white;color:#163a61}button{margin-top:12px;background:#125c9b;color:#fff;font-weight:700;cursor:pointer}#source{font-weight:800;color:#195c8c}#answer{font-size:18px;overflow-wrap:anywhere}#fact,#note{color:#385673}header small{display:block;font-weight:500;letter-spacing:0}@media(max-width:420px){main{padding:12px}.hero,.card{padding:16px}}`;
const page=`<!doctype html><html lang="pt-MZ"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LampMind | Perguntas do catálogo</title><link rel="stylesheet" href="/catalogue-preview/style.css"><script defer src="/catalogue-preview/app.js"></script><header>LAMPMIND <small>Revisão privada · catálogo</small></header><main><section class="hero"><h1 id="title">Como podemos ajudar?</h1><p id="intro">Escolhe uma pergunta sobre a LampMind. Não introduzas nomes, telefones, e-mails, pagamentos ou documentos.</p></section><form id="ask" class="card"><label>Idioma / Language<select id="language"><option value="pt">Português</option><option value="en">English</option><option value="fr">Français</option><option value="es">Español</option></select></label><label><span id="choose">Escolher pergunta</span><select id="question">${Object.entries(QA).map(([k,v])=>'<option value="'+k+'">'+escape(v.pt.q)+'</option>').join('')}</select></label><button id="send">Perguntar</button></form><section class="card" aria-live="polite"><p id="source">Escolhe uma pergunta.</p><p id="answer"></p><p id="fact"></p><p id="note"></p></section></main></html>`;
async function read(req){
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json'||!req.body)return null;
 if(Number(req.headers.get('content-length')||0)>1024)return null;const r=req.body.getReader();let chunks=[],n=0;try{for(;;){let x=await r.read();if(x.done)break;n+=x.value.byteLength;if(n>1024){await r.cancel();return null}chunks.push(x.value)}}finally{r.releaseLock()}const b=new Uint8Array(n);let i=0;for(let c of chunks){b.set(c,i);i+=c.byteLength}try{return JSON.parse(new TextDecoder().decode(b))}catch{return null}
}
async function ipDigest(req,env,day){
 const ip=req.headers.get('cf-connecting-ip');if(!ip||ip.length>64||!env?.CATALOGUE_AI_IP_SECRET||env.CATALOGUE_AI_IP_SECRET.length<32||env.CATALOGUE_AI_TRUST_PROXY!=='true')return null;
 const key=await crypto.subtle.importKey('raw',enc.encode(env.CATALOGUE_AI_IP_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const signature=new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(day+':'+ip)));
 return Array.from(signature,v=>v.toString(16).padStart(2,'0')).join('');
}
const reserveSQL=`INSERT OR IGNORE INTO catalogue_ai_requests(id,tenant,question,ip_digest,utc_day,created_ms,reserved,state)
 SELECT ?,?,?,?,?,?,?,'reserved'
 WHERE EXISTS(SELECT 1 FROM catalogue_ai_tenants WHERE tenant=? AND active=1 AND valid_until_ms>?)
 AND EXISTS(SELECT 1 FROM catalogue_ai_control c WHERE singleton=1 AND enabled=1 AND free_plan_verified=1 AND utc_day=? AND snapshot_ms BETWEEN ? AND ?
   AND (SELECT count(*) FROM catalogue_ai_requests WHERE utc_day=c.utc_day)<c.call_cap
   AND (SELECT coalesce(sum(coalesce(used,reserved)),0) FROM catalogue_ai_requests WHERE utc_day=c.utc_day)+?<=min(c.neuron_cap,c.free_neurons_remaining))
 AND NOT EXISTS(SELECT 1 FROM catalogue_ai_requests WHERE state IN('unknown','incident'))
 AND (SELECT count(*) FROM catalogue_ai_requests WHERE tenant=? AND utc_day=?)<5
 AND (SELECT count(*) FROM catalogue_ai_requests WHERE ip_digest=? AND utc_day=?)<2
 RETURNING id`;
export function createCatalogueLedger(db,clock=Date.now){
 const first=(q,...p)=>db.prepare(q).bind(...p).first(),run=(q,...p)=>db.prepare(q).bind(...p).run();
 return {
 async reserve(x){let t=clock(),d=utc(t);const row=await first(reserveSQL,x.requestId,TENANT,x.question,x.ipDigest,d,t,RESERVE_NEURONS,TENANT,t,d,t-300000,t,RESERVE_NEURONS,TENANT,d,x.ipDigest,d);return row?.id===x.requestId},
 async settle(x,r){let s=await run("UPDATE catalogue_ai_requests SET state='settled',used=?,provider_neurons_text=? WHERE id=? AND tenant=? AND question=? AND ip_digest=? AND state='reserved'",r.neurons,r.reported,x.requestId,TENANT,x.question,x.ipDigest);return s?.success===true&&s.meta?.changes===1},
 async hold(x,incident){await run("UPDATE catalogue_ai_requests SET state=? WHERE id=? AND tenant=? AND question=? AND ip_digest=? AND state='reserved'",incident?'incident':'unknown',x.requestId,TENANT,x.question,x.ipDigest)}
 };
}
async function modelAnswer(ai,q,lang){
 const messages=[{role:'system',content:'Answer in '+LOCALES[lang].instruction+'. Use only the given public fact. No extra facts, links, prices, contacts or promises.'},{role:'user',content:'Public fact: '+q.fact+' Question: '+q.q}];
 if(enc.encode(JSON.stringify(messages)).length>INPUT_LIMIT-128)return null;
 let timer;try{const x=await Promise.race([ai.run(MODEL,{messages,max_tokens:OUTPUT_LIMIT,temperature:0.1,stream:false}),new Promise((_,reject)=>{timer=setTimeout(reject,15000)})]);const u=x?.usage,answer=x?.response??x?.choices?.[0]?.message?.content;
 if(!u||!Number.isSafeInteger(u.prompt_tokens)||!Number.isSafeInteger(u.completion_tokens)||u.prompt_tokens<0||u.prompt_tokens>INPUT_LIMIT||u.completion_tokens<0||u.completion_tokens>OUTPUT_LIMIT||u.total_tokens!==u.prompt_tokens+u.completion_tokens||typeof u.neurons!=='number'||!Number.isFinite(u.neurons)||u.neurons<0||u.neurons>RESERVE_NEURONS)throw {incident:true};
 const n=Math.max(neurons(u.prompt_tokens,u.completion_tokens),Math.ceil(u.neurons));if(n>RESERVE_NEURONS)throw {incident:true};
 // Never interpret model's output as a tool or command. Apply basic output safety; exact source fact always shown.
 const safe=typeof answer==='string'&&answer.trim().length>0&&enc.encode(answer).length<=1024&&!x.tool_calls?.length&&!x.choices?.[0]?.message?.tool_calls?.length&&!x.choices?.[0]?.message?.function_call&&(!x.choices?.[0]?.finish_reason||x.choices[0].finish_reason==='stop')&&!/https?:|www\.|@|\d{3,}|\bMZN\b|\bUSD\b|\bEUR\b|\bgratis\b|\bgrátis\b|\bgratuito\b|\bgratuita\b|comprad[oa]|confirmad[oa]/i.test(answer)&&q.anchor.test(answer);
 // A generated but unsafe output is accounted for yet never displayed. No retry.
 return {answer:safe?answer.trim():null,neurons:n,reported:String(u.neurons),inputTokens:u.prompt_tokens,outputTokens:u.completion_tokens};
 }finally{clearTimeout(timer)}
}
export function runCatalogueModel(ai,question,language){
 if(!Object.hasOwn(QA,question)||!Object.hasOwn(LOCALES,language))throw Error('invalid_question');
 return modelAnswer(ai,QA[question][language],language);
}
export function createCatalogueHandler({clock=Date.now,ledgerFactory=createCatalogueLedger}={}){
 return async(req,env)=>{
 const u=new URL(req.url),path=u.pathname;
 if(u.search)return json(404,{status:'not_found'});
 if(req.method==='GET'&&path==='/catalogue-preview')return new Response(page,{headers:htmlHeaders});
 if(req.method==='GET'&&path==='/catalogue-preview/app.js')return new Response(clientJS,{headers:{...htmlHeaders,'content-type':'text/javascript;charset=UTF-8'}});
 if(req.method==='GET'&&path==='/catalogue-preview/style.css')return new Response(css,{headers:{...htmlHeaders,'content-type':'text/css;charset=UTF-8'}});
 if(req.method!=='POST'||path!=='/catalogue-preview/answer')return json(404,{status:'not_found'});
 if(req.headers.get('origin')!==u.origin)return json(403,{status:'origin_denied'});
 let x;try{x=await read(req)}catch{}if(!strict(x,['requestId','question','language'])||typeof x.requestId!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(x.requestId)||!Object.hasOwn(QA,x.question)||!Object.hasOwn(LOCALES,x.language))return json(400,{status:'invalid_question'});
 const q=QA[x.question][x.language],lang=x.language,locale=LOCALES[lang],local=()=>json(200,textLocal(q,lang));
 if(env?.CATALOGUE_AI_ENABLED!=='true'||env.CATALOGUE_AI_BILLING_MODE!=='workers_free_verified'||!env.CATALOGUE_AI_DB||typeof env.AI?.run!=='function')return local();
 let hashed;try{hashed=await ipDigest(req,env,utc(clock()))}catch{return local()}if(!hashed)return local();
 let ledger;const ctx={...x,question:x.question+':'+lang,ipDigest:hashed};try{ledger=ledgerFactory(env.CATALOGUE_AI_DB,clock);if(!await ledger.reserve(ctx))return local()}catch{return local()}
 let result;try{result=await modelAnswer(env.AI,q,lang)}catch(e){try{await ledger.hold(ctx,e?.incident===true)}catch{}return local()}
 if(!result){try{await ledger.hold(ctx,false)}catch{}return local()}
 try{if(!await ledger.settle(ctx,result))return local()}catch{return local()}
 if(!result.answer)return local();
 return json(200,{source:'ai',answer:result.answer,fact:q.fact,language:locale.locale,note:locale.aiNote});
 };
}
export default {fetch:createCatalogueHandler()};
