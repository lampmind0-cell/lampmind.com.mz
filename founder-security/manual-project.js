(()=>{"use strict";
const $=id=>document.getElementById(id),status=$("manualProjectStatus"),content=$("manualProjectContent");
if(!status||!content)return;
const services=Object.freeze({"website":"Websites","documents":"Documentos","engineering":"Engenharia","simulation":"Simulação","automation-iot":"Automação e IoT","modelling-3d":"Modelação 3D","research-prototyping":"Investigação e protótipos","model-customization":"Personalização de modelo","chatbot":"Chatbots"});
const origins=Object.freeze({manual_email:"E-mail",manual_phone:"Telefone"});
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k),exact=(x,k)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>own(x,y));
const uuid=x=>typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x),hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x),stamp=x=>typeof x==="string"&&Number.isFinite(Date.parse(x)),ref=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{8,80}$/.test(x);
const money=x=>{const m=/^(\d{1,6})(?:[,.](\d{1,2}))?$/.exec(String(x).trim());if(!m)return null;const n=Number(m[1])*100+Number((m[2]||"").padEnd(2,"0"));return Number.isSafeInteger(n)&&n>=100&&n<=25000000?n:null};
const minor=x=>Number.isSafeInteger(x)&&x>=100&&x<=25000000,half=x=>minor(x)&&x>=200&&x%2===0,mt=x=>(x/100).toFixed(2).replace(".",",")+" MT";
const plans=["full","half_balance"];
function validObligations(a,p,n){return Array.isArray(a)&&a.length===(p==="full"?1:2)&&new Set(a.map(x=>x.obligation_id)).size===a.length&&a.every((x,i)=>exact(x,["obligation_id","ordinal","amount_minor","currency","state"])&&uuid(x.obligation_id)&&x.ordinal===i+1&&x.amount_minor===(p==="full"?n:n/2)&&x.currency==="MZN"&&x.state==="pending")}
const rowFields=["request_id","origin","service","agreement_ref","created_at","contact_state","proposal_id","plan","total_minor","paid_confirmed_minor","balance_minor","currency","expires_at","obligations","payment_authorized"];
function validRow(r){
 if(!exact(r,rowFields)||!uuid(r.request_id)||!own(origins,r.origin)||!own(services,r.service)||!ref(r.agreement_ref)||!stamp(r.created_at)||r.contact_state!=="unverified"||r.paid_confirmed_minor!==0||r.payment_authorized!==false)return false;
 if(r.proposal_id===null)return r.plan===null&&r.total_minor===null&&r.balance_minor===null&&r.currency===null&&r.expires_at===null&&Array.isArray(r.obligations)&&r.obligations.length===0;
 return uuid(r.proposal_id)&&plans.includes(r.plan)&&minor(r.total_minor)&&(r.plan!=="half_balance"||half(r.total_minor))&&r.balance_minor===r.total_minor&&r.currency==="MZN"&&stamp(r.expires_at)&&validObligations(r.obligations,r.plan,r.total_minor);
}
function validList(v){return exact(v,["enabled","rows"])&&typeof v.enabled==="boolean"&&Array.isArray(v.rows)&&v.rows.length<=25&&(!v.enabled?v.rows.length===0:v.rows.every(validRow)&&new Set(v.rows.map(x=>x.request_id)).size===v.rows.length)}
const make=(tag,txt="")=>{const node=document.createElement(tag);node.textContent=txt;return node};
let owner=null,guard=null,epoch=0,busy=false,panel=null,preview=null,editEpoch=0;
const active=()=>{try{return !!owner&&guard?.()===true&&!document.hidden}catch{return false}};
const current=(o,e)=>active()&&o===owner&&e===epoch;
function clear(){epoch++;editEpoch++;owner=null;guard=null;busy=false;content.hidden=true;content.replaceChildren();panel=null;preview=null;status.textContent="Consulta indisponível."}
function eraseForm(){editEpoch++;if(preview)preview.replaceChildren()}
function field(form,id,label,el){const l=make("label",label);l.htmlFor=id;el.id=id;el.required=true;form.append(l,el);return el}
function input(form,id,label,type="text"){const el=make("input");el.type=type;el.autocomplete="off";return field(form,id,label,el)}
function select(form,id,label,options){const el=make("select");for(const [v,t] of [["","Seleccionar…"],...options]){const o=make("option",t);o.value=v;el.append(o)}return field(form,id,label,el)}
function button(label,fn){const b=make("button",label);b.type="button";b.className="outline";b.addEventListener("click",fn);return b}
function formTitle(name){eraseForm();const form=make("form");preview.append(make("h4",name),form);return form}
function submit(form,label,fn){const b=make("button",label);b.type="submit";form.append(b);form.addEventListener("submit",ev=>{ev.preventDefault();if(!busy&&active())void fn(b)});return b}
async function list(before=null){
 if(!active()||busy)return;
 const o=owner,e=++epoch;busy=true;eraseForm();content.hidden=true;content.replaceChildren();status.textContent="A consultar encomendas à medida…";
 try{
  const r=await o.rpc("lm_manual_project_list",{p_limit:25,p_before_at:before?.created_at??null,p_before_id:before?.request_id??null});
  if(!current(o,e))return;
  if(r.error||!validList(r.data))throw Error();
  if(!r.data.enabled){status.textContent="Registo manual ainda indisponível.";return}
  const rows=r.data.rows;content.hidden=false;content.append(button("Registar pedido recebido",openRequest),button("Actualizar lista",()=>void list()));
  panel=make("div");preview=make("div");content.append(panel,preview);
  status.textContent=rows.length?rows.length+" encomenda(s) nesta página.":"Nenhuma encomenda à medida registada.";
  for(const row of rows)renderRow(row);
  if(rows.length===25)panel.append(button("Próxima página",()=>void list(rows.at(-1))));
 }catch(_){if(current(o,e)){content.hidden=true;content.replaceChildren();status.textContent="Consulta indisponível. Confirma novamente a sessão."}}
 finally{if(current(o,e))busy=false}
}
function renderMoney(card,n){
 card.append(make("p","Total acordado: "+mt(n)),make("p","Opção integral: "+mt(n)+" agora."));
 card.append(make("p",half(n)?"Opção faseada: "+mt(n/2)+" de entrada + "+mt(n/2)+" antes de entregar.":"Opção faseada indisponível: o valor não permite duas metades exactas."));
}
function renderRow(r){
 const card=make("article");card.className="panel";panel.append(card);
 card.append(make("h5",services[r.service]),make("p","Recebido por: "+origins[r.origin]),make("p","Referência interna: "+r.agreement_ref),make("p","Contacto por confirmar"));
 if(r.proposal_id===null){card.append(make("p","Pedido registado · sem proposta"),button("Registar proposta acordada",()=>openProposal(r)));return}
 renderMoney(card,r.total_minor);card.append(make("p","Plano acordado: "+(r.plan==="full"?"Integral":"Entrada e saldo")),make("p","Confirmação automática indisponível: consulta a ePay."),make("p","Montante por verificar neste painel: "+mt(r.balance_minor)),make("p",Date.parse(r.expires_at)>Date.now()?"Proposta registada":"Validade da proposta terminada"));
 for(const o of r.obligations)card.append(make("p",(r.plan==="full"?"Integral":o.ordinal===1?"Entrada":"Saldo")+": "+mt(o.amount_minor)+" · Estado a confirmar na ePay"));
 card.append(make("p","Cria a ligação manualmente na ePay e envia-a por e-mail; confirma o estado no painel da ePay."));
}
function openRequest(){
 if(!active()||busy||!preview)return;
 const form=formTitle("Registar pedido recebido"),e=editEpoch;
 const origin=select(form,"manualOrigin","Recebido por",Object.entries(origins)),service=select(form,"manualService","Serviço",Object.entries(services));
 const email=input(form,"manualEmail","E-mail de contacto","email");email.maxLength=254;
 const agreement=input(form,"manualReference","Referência interna do acordo");agreement.maxLength=80;agreement.placeholder="Ex.: PEDIDO-0001";
 form.append(make("p","Usa uma referência interna, sem telefone, endereço ou outro dado pessoal."));
 const confirm=input(form,"manualRequestConfirm","Confirmo que o pedido foi recebido e revejo o contacto.","checkbox");
 submit(form,"Registar pedido",async b=>{
  if(!active()||e!==editEpoch||!confirm.checked||!own(origins,origin.value)||!own(services,service.value)||!ref(agreement.value)||!/^\S+@\S+\.\S+$/.test(email.value)||email.value.length>254||typeof crypto?.randomUUID!=="function")return;
  const o=owner,k=epoch;busy=true;b.disabled=true;for(const field of [origin,service,email,agreement,confirm])field.disabled=true;status.textContent="A confirmar o registo…";
  try{
   const r=await o.rpc("lm_manual_project_request",{p_key:crypto.randomUUID(),p_origin:origin.value,p_service:service.value,p_email:email.value,p_agreement_ref:agreement.value,p_confirmed:true});
   if(!current(o,k)||e!==editEpoch)return;
   const v=r.data;
   if(r.error||!exact(v,["request_id","origin","service","contact_state","state","payment_authorized"])||!uuid(v.request_id)||v.origin!==origin.value||v.service!==service.value||v.contact_state!=="unverified"||v.state!=="manual_recorded"||v.payment_authorized!==false)throw Error();
   email.value="";eraseForm();busy=false;await list();
  }catch(_){if(current(o,k)&&e===editEpoch){email.value="";eraseForm();status.textContent="Não foi possível confirmar o registo. Actualiza a lista antes de tentar novamente."}}
  finally{if(current(o,k))busy=false}
 });
}
function openProposal(row){
 if(!active()||busy||!preview||row.proposal_id!==null)return;
 const form=formTitle("Registar proposta acordada"),e=editEpoch;
 form.append(make("p","Referência: "+row.agreement_ref+" · "+services[row.service]));
 const scope=input(form,"manualScope","Descrição curta do trabalho acordado");scope.maxLength=2000;
 form.append(make("p","Não coloques informações pessoais nem a conversa do cliente no âmbito."));
 const amount=input(form,"manualTotal","Preço total acordado (MT)");amount.inputMode="decimal";amount.placeholder="Ex.: 4500,00";
 const alternatives=make("div");form.append(alternatives);
 const plan=select(form,"manualPlan","Plano acordado",[["full","100% agora"],["half_balance","50% agora + 50% antes da entrega"]]);
 const expiry=input(form,"manualExpires","Validade do acordo (hora local do dispositivo)","datetime-local");
 const file=input(form,"manualAgreementFile","Ficheiro da proposta acordada (apenas impressão digital local)","file");file.accept=".pdf,.docx,.txt";
 form.append(make("p","Escolhe o documento exacto já acordado. Apenas o seu resumo criptográfico será transmitido; o ficheiro não é enviado."));
 const agreed=input(form,"manualAgreed","Confirmo que esta proposta, preço e plano foram acordados com o cliente.","checkbox");
 const reviewed=input(form,"manualContactReviewed","Revi o contacto original; a identidade ainda não está confirmada.","checkbox");
 function alternativesUpdate(){alternatives.replaceChildren();const n=money(amount.value);if(n!==null)renderMoney(alternatives,n);const halfOption=Array.from(plan.options).find(o=>o.value==="half_balance");if(halfOption)halfOption.disabled=!half(n);if(plan.value==="half_balance"&&!half(n))plan.value="";agreed.checked=false}
 amount.addEventListener("input",alternativesUpdate);amount.addEventListener("change",alternativesUpdate);alternativesUpdate();
 for(const f of [scope,plan,expiry,file]){f.addEventListener("change",()=>{agreed.checked=false});f.addEventListener("input",()=>{agreed.checked=false})}
 submit(form,"Guardar acordo",async b=>{
  const n=money(amount.value),p=plan.value,x=Date.parse(expiry.value),s=scope.value.trim(),f=file.files?.[0],now=Date.now();
  if(!active()||e!==editEpoch||!agreed.checked||!reviewed.checked||!n||!plans.includes(p)||(p==="half_balance"&&!half(n))||!s||s.length>2000||/[<>@\u0000-\u001f\u007f]/.test(s)||!Number.isFinite(x)||x<=now||x>now+30*86400000||!f||f.size<1||f.size>10*1024*1024||typeof crypto?.subtle?.digest!=="function"||typeof crypto?.randomUUID!=="function")return;
  const o=owner,k=epoch,fields=[scope,amount,plan,expiry,file,agreed,reviewed];busy=true;b.disabled=true;for(const el of fields)el.disabled=true;status.textContent="A confirmar o acordo…";
  try{
   const bytes=await f.arrayBuffer();if(!current(o,k)||e!==editEpoch)return;
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
   if(!current(o,k)||e!==editEpoch||!agreed.checked||!reviewed.checked||!hex(digest))return;
   const r=await o.rpc("lm_manual_project_proposal",{p_request:row.request_id,p_key:crypto.randomUUID(),p_scope:s,p_agreement_digest:digest,p_total:n,p_plan:p,p_expires:new Date(x).toISOString(),p_agreed:true,p_contact_reviewed:true});
   if(!current(o,k)||e!==editEpoch)return;const v=r.data;
   if(r.error||!exact(v,["request_id","proposal_id","version","digest","plan","total_minor","paid_confirmed_minor","balance_minor","currency","expires_at","obligations","state","contact_state","payment_authorized","delivery_authorized"])||v.request_id!==row.request_id||!uuid(v.proposal_id)||v.version!==1||!hex(v.digest)||v.plan!==p||v.total_minor!==n||v.paid_confirmed_minor!==0||v.balance_minor!==n||v.currency!=="MZN"||Date.parse(v.expires_at)!==x||!validObligations(v.obligations,p,n)||v.state!=="agreement_recorded"||v.contact_state!=="unverified"||v.payment_authorized!==false||v.delivery_authorized!==false)throw Error();
   eraseForm();busy=false;await list();
  }catch(_){if(current(o,k)&&e===editEpoch){eraseForm();status.textContent="Não foi possível confirmar o acordo. Actualiza a lista antes de tentar novamente."}}
  finally{if(current(o,k))busy=false}
 });
}
window.LMManualProject=Object.freeze({mount(client,allowed){clear();owner=client;guard=allowed;void list()},clear});
})();
