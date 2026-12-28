"use strict";
(() => {
 const relay="lm-service-owner-pilot-ui";
 const states=new Set(["requested","offered","expired","uncertain","pending","review","confirmed","failed","cancelled","blocked"]);
 const labels={requested:"Pedido registado",offered:"Proposta preparada",expired:"Proposta expirada",uncertain:"Estado por confirmar",pending:"Pagamento pendente",review:"Pagamento em verificação",confirmed:"Pagamento confirmado",failed:"Pagamento não confirmado",cancelled:"Pagamento cancelado",blocked:"Pagamento em revisão"};
 const uuid=x=>typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
 const digest=x=>typeof x==="string"&&/^[a-f0-9]{64}$/i.test(x),scope=x=>typeof x==="string"&&x===x.trim()&&x.length>0&&x.length<=2000&&!/[\u0000-\u001f\u007f]/u.test(x);
 const cents=x=>Number.isSafeInteger(x)&&x>=100&&x<=25000000;
 const iso=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(x)&&Number.isFinite(Date.parse(x));
 const liveTime=x=>iso(x)&&Date.parse(x)>Date.now()&&Date.parse(x)<=Date.now()+30*60000+5000;
 const price=x=>new Intl.NumberFormat("pt-MZ",{minimumFractionDigits:2,maximumFractionDigits:2}).format(x/100)+" MT";
 const showDate=x=>new Intl.DateTimeFormat("pt-MZ",{dateStyle:"short",timeStyle:"short",timeZone:"Africa/Maputo"}).format(new Date(x));
 function checkoutURL(value){try{const u=new URL(value);if(u.origin!=="https://checkout.epay.co.mz"||u.username||u.password||u.search||u.hash||!/^\/p\/[A-Za-z0-9_-]{1,255}$/.test(u.pathname))return null;return u.href}catch{return null}}
 function terms(data){if(data?.state!=="ready"||!data.terms||data.terms.kind!=="website"||!scope(data.terms.scope)||!cents(data.terms.amount_minor)||data.terms.currency!=="MZN"||!liveTime(data.terms.expires_at)||!data.flags||!["intake","quote","checkout"].every(k=>typeof data.flags[k]==="boolean"))return null;
  const t=data.terms;return {kind:t.kind,scope:t.scope,amount_minor:t.amount_minor,currency:t.currency,expires_at:t.expires_at,flags:{intake:data.flags.intake,quote:data.flags.quote,checkout:data.flags.checkout},human_ready:data.human_ready===true,sitekey:typeof data.sitekey==="string"&&/^[A-Za-z0-9_-]{20,100}$/.test(data.sitekey)?data.sitekey:null};
 }
 const sameTerms=(a,b)=>!!a&&!!b&&a.kind===b.kind&&a.scope===b.scope&&a.amount_minor===b.amount_minor&&a.currency===b.currency&&Date.parse(a.expires_at)===Date.parse(b.expires_at);
 function safeQuote(q,t,id){return !!q&&uuid(id)&&uuid(q.quote_id)&&digest(q.digest)&&q.revision===1&&q.scope===t.scope&&q.amount===t.amount_minor&&q.currency==="MZN"&&iso(q.expires_at)&&Date.parse(q.expires_at)===Date.parse(t.expires_at)&&Date.parse(q.expires_at)>Date.now()}
 function safeState(o,t){
  if(!o||!states.has(o.state))throw Error("state");if(o.amount!==undefined&&(!cents(o.amount)||o.currency!=="MZN"||t&&o.amount!==t.amount_minor))throw Error("amount");
  if(o.state==="pending"&&(!cents(o.amount)||o.currency!=="MZN"||t&&o.amount!==t.amount_minor))throw Error("amount");
  if(o.state==="confirmed"&&!o.receipt)return {state:"review",amount:o.amount,receipt:null,checkout:null};
  let receipt=null;if(o.state==="confirmed"&&o.receipt){const r=o.receipt;if(!uuid(r.reference)||!cents(r.amount)||r.currency!=="MZN"||o.amount!==r.amount||t&&t.amount_minor!==r.amount||!["mpesa","emola","izi"].includes(r.method)||!iso(r.paid_at))throw Error("receipt");receipt={reference:r.reference,amount:r.amount,currency:r.currency,method:r.method,paid_at:r.paid_at}}
  return {state:o.state,amount:o.amount,receipt,checkout:o.state==="pending"?checkoutURL(o.checkout):null};
 }
 const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
 const el=(tag,content)=>{const x=document.createElement(tag);if(content!==undefined)x.textContent=content;return x};
 let session=null,host=null,guard=null,challenge=null,epoch=0,timer=null;
 const valid=()=>!!host&&!!session&&typeof guard==="function"&&guard()===true;
 function clearTimer(){if(timer)clearTimeout(timer);timer=null}
 function detach(){epoch++;clearTimer();if(session){session.terms=null;session.checkoutCheckedAt=0;if(session.status?.checkout)session.status.checkout=null;}if(host)host.replaceChildren();host=null;guard=null;challenge=null}
 function wipeProof(s){if(s){if(s.proofTimer)clearTimeout(s.proofTimer);s.proofTimer=null;s.proof=null;s.proofUntil=0}}
 function clear(){if(session)wipeProof(session);detach();session=null}
 function mount(node,client,authorizationStillValid,humanProof){
  detach();if(!node||!client||typeof client.functions?.invoke!=="function"||typeof authorizationStillValid!=="function"||authorizationStillValid()!==true)return;
  if(!session||session.client!==client)session={client,checked:false,terms:null,original:null,guest:null,requestKey:null,issueKey:null,proof:null,proofUntil:0,proofTimer:null,requestId:null,quote:null,status:null,attempted:false,issueAttempted:false,acceptAttempted:false,checkoutCheckedAt:0,busy:false,recovery:false,info:"",unavailable:false};
  host=node;guard=authorizationStillValid;challenge=typeof humanProof==="function"?humanProof:null;render();
 }
 async function invoke(action,args={}){
  if(!valid())throw Error("session");
  const s=session,e=epoch;
  // Same Auth project only. SDK retains the founder session in memory; never copy a JWT.
  const r=await s.client.functions.invoke(relay,{body:{action,...args}});
  if(s!==session||e!==epoch||!valid()||r.error||!r.data||typeof r.data!=="object")throw Error("unavailable");
  return r.data;
 }
 function btn(label,fn,disabled=false,secondary=false){const b=el("button",label);b.type="button";b.disabled=disabled;if(secondary)b.className="outline";b.addEventListener("click",fn);return b}
 function note(value){const p=el("p",value);p.className="lm-pilot-note";return p}
 const active=()=>session.terms&&Date.parse(session.terms.expires_at)>Date.now()&&sameTerms(session.terms,session.original);
 function render(){
  clearTimer();if(!valid())return;
  const s=session;host.replaceChildren();
  const live=active();
  if(s.terms&&live){const expiry=Date.parse(s.terms.expires_at),linkUntil=s.status?.checkout&&s.checkoutCheckedAt?Math.min(expiry,s.checkoutCheckedAt+30000):expiry;timer=setTimeout(()=>{if(valid()){if(Date.now()>=expiry)session.info="A validade da proposta terminou. Não repitas o pagamento.";else{session.checkoutCheckedAt=0;if(session.status)session.status.checkout=null;session.info="Actualiza o estado antes de abrir novamente o pagamento.";}render()}},Math.max(50,linkUntil-Date.now()+30));}
  const status=el("p",s.info||"Esta opção é reservada à tua sessão autorizada. Nenhum pagamento é feito sem a tua confirmação.");status.id="owner-pilot-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");host.append(status);
  const panel=el("div");panel.className="lm-pilot-panel";host.append(panel);
  if(!s.checked){
   panel.append(note("Consulta a autorização antes de preparar uma encomenda."),btn("Experimentar encomenda",()=>void run(check),s.busy));return;
  }
  if(s.recovery){
   panel.append(el("h3","Encomenda existente"),note(labels[s.status?.state]||"Estado da encomenda por confirmar."),note("A sessão anterior não está disponível para pagar novamente. Consulta o estado; não cries outro pedido nem repitas o pagamento."));
   if(s.status?.reference)panel.append(note("Referência: "+s.status.reference));if(s.status?.state==="confirmed")panel.append(note("O registo indica confirmação; o comprovativo não está disponível nesta sessão."));
   panel.append(btn("Actualizar estado",()=>void run(check),s.busy));return;
  }
  if(s.original){
   const t=s.original;const summary=el("div");summary.className="lm-pilot-summary";summary.append(el("span","Website · Encomenda à medida"),el("h3",t.scope),el("strong",price(t.amount_minor)),note("Pagamento único · Validade: "+showDate(t.expires_at)+" (Moçambique)"));panel.append(summary);
  }
  if(!live&&(!s.requestId||!s.attempted)){
   panel.append(note(s.proof&&Date.now()<s.proofUntil?"Verificação concluída. Actualiza a autorização para registar o pedido.":"A encomenda não está autorizada neste momento. Nada foi criado ou cobrado."),btn("Actualizar autorização",()=>void run(check),s.busy,true));return;
  }
  if(!s.requestId){
   if(s.attempted){panel.append(note("O resultado do pedido ainda não foi confirmado. Não repitas a operação."),btn("Consultar estado",()=>void run(check),s.busy));return}
   const humanReady=s.terms?.human_ready&&s.terms?.sitekey&&challenge;
   panel.append(note("Primeiro regista-se o pedido. A verificação humana é necessária; não há pagamento nesta etapa."));
   if(!humanReady)panel.append(note("A verificação humana ainda não está disponível."));
   const proofCurrent=!!s.proof&&Date.now()<s.proofUntil;
   panel.append(proofCurrent?note("Verificação concluída. Regista o pedido quando estiveres pronto."):note("Abre a verificação numa janela separada e regressa aqui."));
   panel.append(btn(proofCurrent?"Registar pedido":"Verificar segurança",()=>void run(proofCurrent?create:verifyProof),s.busy||!live||!s.terms?.flags.intake||!humanReady),btn("Actualizar autorização",()=>void run(check),s.busy,true));return;
  }
  const label=s.status?.state&&labels[s.status.state];if(label)panel.append(el("h3",label));
  if(!s.quote&&!s.acceptAttempted){
   panel.append(note("A proposta utiliza apenas os valores já aprovados. Prepará-la não cobra qualquer montante."));
   if(!s.issueAttempted&&live&&s.terms?.flags.quote)panel.append(btn("Confirmar e preparar proposta",()=>void run(issue),s.busy));
   panel.append(btn("Actualizar estado",()=>void run(check),s.busy,true));return;
  }
  if(s.quote&&!s.acceptAttempted&&s.status?.state==="offered"){
   panel.append(note("Revê o âmbito e o valor. Aceitar prepara o checkout; a confirmação do pagamento será feita por ti na ePay."));
   const box=el("label");box.className="lm-pilot-confirm";const c=el("input");c.type="checkbox";box.append(c,document.createTextNode(" Confirmo a proposta e quero preparar o pagamento."));
   const a=btn("Aceitar proposta",()=>void run(()=>accept(c.checked)),true);
   c.addEventListener("change",()=>a.disabled=s.busy||!live||!s.terms?.flags.checkout||!c.checked);panel.append(box,a);
  }
  const l=s.status?.checkout;
  if(l&&live&&s.terms?.flags.checkout&&s.acceptAttempted&&s.status.state==="pending"&&Date.now()-s.checkoutCheckedAt<30000){
   const link=el("a","Abrir ePay para pagar");link.href=l;link.target="_blank";link.rel="noopener noreferrer";link.referrerPolicy="no-referrer";link.className="lm-pilot-pay";link.addEventListener("click",e=>{if(!valid()||!active()||Date.now()-s.checkoutCheckedAt>=30000){e.preventDefault();s.checkoutCheckedAt=0;s.info="Actualiza o estado antes de pagar.";render()}});panel.append(link,note("Confirma o montante na ePay. Introduz o PIN apenas lá. Mantém esta página aberta e depois consulta o estado."));
  }else if(["pending","uncertain","review"].includes(s.status?.state)){panel.append(note("Consulta o estado antes de agir. Não inicies outro pagamento."));}
  if(s.status?.state==="confirmed"){
   const receipt=s.status.receipt;panel.append(note("O pagamento foi confirmado. A execução do trabalho e a liquidação continuam separadas."));
   if(receipt){const box=el("dl");box.className="lm-pilot-receipt";for(const [k,v] of [["Referência",receipt.reference],["Montante",price(receipt.amount)],["Método",({mpesa:"M-Pesa",emola:"e-Mola",izi:"IZI"})[receipt.method]],["Confirmado em",showDate(receipt.paid_at)]])box.append(el("dt",k),el("dd",v));panel.append(box);}
  }
  if(["failed","cancelled","blocked","expired"].includes(s.status?.state))panel.append(note("Não repitas o pagamento. Consulta o estado antes de decidir."));
  panel.append(btn("Actualizar estado",()=>void run(check),s.busy,true));
 }
 async function run(work){
  if(!valid()||session.busy)return;const s=session,e=epoch;s.busy=true;render();
  try{await work()}catch(_){if(session===s)s.info=s.attempted?"Não foi possível confirmar esta operação. Consulta o estado; não repitas o pagamento.":"A encomenda não está disponível agora. Nenhum novo pedido foi iniciado.";if(session===s&&!s.attempted){s.checked=true;s.terms=null;}}
  finally{if(session===s){s.busy=false;if(valid())render()}}
 }
 async function check(){
  const s=session;s.checked=true;const raw=await invoke("capabilities"),t=terms(raw);s.terms=t;
  if(t&&!s.original)s.original=t;
  if(t&&s.original&&!sameTerms(t,s.original)){s.terms=null;s.info="Os termos autorizados mudaram. Esta encomenda não pode avançar.";return}
  // Actual founder queue read-only. No capability recovered in a new session; status only.
  const r=await invoke("recover");
  if(r.state==="off"){s.terms=null;s.info="A encomenda não está disponível agora. Nenhum novo pedido será criado.";return}
  if(r.state!=="none"&&(!states.has(r.state)||!uuid(r.request_id)))throw Error("recovery");
  if(r.state!=="none"&&(!s.requestId||r.request_id!==s.requestId)){
   s.recovery=true;s.status={state:r.state,reference:uuid(r.reference)?r.reference:null};s.terms=null;s.info="Existe uma encomenda anterior.";return;
  }
  if(s.requestId&&s.guest){
   const o=await invoke("history",{request_id:s.requestId,guest:s.guest});
   if(o.state==="offered"){
    if(!s.original||!safeQuote(o,s.original,s.requestId))throw Error("quote");
    s.quote={quote_id:o.quote_id,digest:o.digest};s.issueAttempted=true;s.status={state:"offered"};
   }else {s.status=safeState(o,s.original);s.checkoutCheckedAt=s.status.checkout?Date.now():0;if(s.status.state!=="requested"&&s.status.state!=="offered")s.acceptAttempted=true;}
   s.info="Estado consultado.";return;
  }
  if(!t){s.info="A encomenda não está disponível agora. Nenhum pedido foi criado.";return}
  s.info="Condições autorizadas pelo servidor. Revê antes de avançar.";
 }
 async function verifyProof(){
  if(!active()||session.attempted||!session.terms.flags.intake||!session.terms.human_ready||!session.terms.sitekey||!challenge)return;
  const s=session,t=s.terms;s.guest=s.guest||key();s.requestKey=s.requestKey||crypto.randomUUID();s.issueKey=s.issueKey||crypto.randomUUID();wipeProof(s);
  const proof=await challenge({sitekey:t.sitekey,action:"service_request",requestKey:s.requestKey});
  // The popup can hide and detach this panel on mobile. Never consume proof or send a request while hidden.
  if(s!==session||!s.original||!sameTerms(t,s.original)||Date.parse(t.expires_at)<=Date.now()||typeof proof!=="string"||!proof.length||proof.length>2048||/[\u0000-\u0020\u007f]/.test(proof))return;
  s.proof=proof;s.proofUntil=Date.now()+90000;s.proofTimer=setTimeout(()=>{wipeProof(s);if(session===s&&valid())render()},90000);s.info="Verificação concluída. Regressa e confirma o registo do pedido.";
 }
 async function create(){
  const s=session;if(!valid()||document.hidden||s.attempted||!s.proof||Date.now()>=s.proofUntil)return;
  await check();if(s!==session||!valid()||document.hidden||!active()||s.recovery||!s.terms.flags.intake||!s.terms.human_ready||!s.proof||Date.now()>=s.proofUntil)return;
  const t=s.terms,proof=s.proof;wipeProof(s);s.attempted=true;
  const r=await invoke("request",{guest:s.guest,request_key:s.requestKey,kind:t.kind,scope:t.scope,human_proof:proof});
  if(r.state!=="requested"||!uuid(r.request_id))throw Error("request");s.requestId=r.request_id;s.status={state:"requested"};s.info="Pedido registado. Nenhum pagamento foi preparado.";
 }
 async function issue(){
  const s=session,t=s.terms;if(!active()||!s.requestId||s.issueAttempted||!t.flags.quote)return;
  s.issueAttempted=true;
  const q=await invoke("issue",{request_id:s.requestId,issue_key:s.issueKey,scope:t.scope,amount:t.amount_minor,expires_at:t.expires_at});
  if(!safeQuote(q,t,s.requestId))throw Error("quote");
  s.quote={quote_id:q.quote_id,digest:q.digest};s.status={state:"offered"};s.info="Proposta exacta preparada. Ainda não houve cobrança.";
 }
 async function accept(confirmed){
  const s=session;if(!confirmed||!active()||!s.terms.flags.checkout||!s.quote||s.acceptAttempted||s.status?.state!=="offered")return;
  s.acceptAttempted=true;
  const o=await invoke("accept",{guest:s.guest,request_id:s.requestId,quote_id:s.quote.quote_id,digest:s.quote.digest,accepted:true});
  s.status=safeState(o,s.original);s.checkoutCheckedAt=s.status.checkout?Date.now():0;s.info=s.status.state==="pending"?"Checkout preparado. O pagamento é feito por ti.":"Consulta o estado antes de agir.";
 }
 // No credentials, terms, identifiers, recovery keys or guest capability are exposed on window.
 window.lmOwnerServicePilot={mount,detach,clear};
})();

