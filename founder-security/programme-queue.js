// Private candidate for the existing Founder Admin. Read only, no approval or e-mail execution.
(function(root){
"use strict";
const roles=new Set(["affiliate","partner"]);
const labels=Object.freeze({received:"Recebida",in_review:"Em análise",needs_information:"Precisa de informação",approved:"Aprovada",rejected:"Rejeitada",withdrawn:"Retirada"});
const ids=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validDate=s=>typeof s==="string"&&s.length<=40&&Number.isFinite(Date.parse(s));
function parse(rows){
 if(!Array.isArray(rows)||rows.length>50)return null;
 const seen=new Set(),out=[];
 for(const r of rows){
  if(!r||!ids.test(r.applicationId||"")||seen.has(r.applicationId)||!roles.has(r.programme)||!Object.hasOwn(labels,r.status)||!Number.isInteger(r.revision)||r.revision<1||!validDate(r.submittedAt)||!validDate(r.updatedAt)||typeof r.termsVersion!=="string"||r.termsVersion.length>100)return null;
  if(r.publicReason!==null&&(typeof r.publicReason!=="string"||r.publicReason.length>400))return null;
  seen.add(r.applicationId);
  // Only minimal reference/state; never retain ownerId or profile from list response.
  out.push(Object.freeze({applicationId:r.applicationId,programme:r.programme,status:r.status,revision:r.revision,submittedAt:r.submittedAt,updatedAt:r.updatedAt,termsVersion:r.termsVersion,publicReason:r.publicReason}));
 }
 return Object.freeze(out);
}
function nextActions(status){
 switch(status){case "received":return ["start_review","request_information","reject"];case "in_review":return ["request_information","approve","reject"];case "needs_information":return ["start_review","reject"];default:return []}
}
function describe(row,action,reason){
 if(!row||!nextActions(row.status).includes(action))throw Error("Decisão incompatível");
 if(["request_information","reject"].includes(action)){if(typeof reason!=="string"||reason.trim().length<5||reason.trim().length>400||/[\x00-\x09\x0b-\x1f\x7f]/.test(reason))throw Error("Indica o motivo (5–400 caracteres).");reason=reason.trim()}
 else if(reason!=null&&reason!=="")throw Error("Motivo inesperado");
 // A proposta de aprovação jamais contém atestação inventada nem pode executar RPC.
 return Object.freeze({applicationId:row.applicationId,expectedRevision:row.revision,action,publicReason:reason||null,approvalRequiresFounderEvidence:action==="approve",canSubmit:false})
}
// Minimal review projection; no contact, owner identifier, URL or storage.
const fields=Object.freeze({
 affiliate:[['country','País',2,2],['channelType','Tipo de canal',2,30],['channelDescription','Canal',2,200],['activityDescription','Actividade',5,800],['audienceDescription','Público',3,400]],
 partner:[['country','País',2,2],['profileType','Tipo de participante',2,20],['proposalType','Tipo de proposta',2,30],['proposalTitle','Título',3,100],['proposalSummary','Proposta',20,2000],['portfolioSummary','Experiência',5,1000],['capacitySummary','Capacidade',5,500]]
});
function projectReview(role,p){
 if(!Object.hasOwn(fields,role)||!p||typeof p!=='object'||Array.isArray(p))return null;
 const entries=[];
 for(const [key,label,min,max] of fields[role]){const v=p[key];if(typeof v!=='string'||v.trim().length<min||v.length>max)return null;entries.push(Object.freeze({label,value:v.trim()}))}
 entries.push(Object.freeze({label:'Maioridade',value:p.ageAttestation===true?'Declarada pelo candidato; por verificar':'Não confirmada'}));
 entries.push(Object.freeze({label:role==='affiliate'?'Promoção responsável':'Titularidade dos direitos',value:p[role==='affiliate'?'responsiblePromotion':'rightsAttestation']===true?'Declarada pelo candidato; por verificar':'Não confirmada'}));
 return Object.freeze(entries);
}

let generation=0,active=null;const reviewCache=new Map();
function clear(){reviewCache.clear();generation++;if(active){active.replaceChildren();active=null}}
function element(tag,text){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node}
const actionLabels={start_review:"Iniciar análise",request_information:"Pedir informações",approve:"Preparar aprovação",reject:"Preparar rejeição"};
async function mount(client,canConsult,role){
 clear();if(!roles.has(role)||!client||typeof canConsult!=="function"||!canConsult())return;
 const host=document.querySelector('[data-programme-queue="'+role+'"]');if(!host)return;active=host;
 const epoch=generation;
 const current=()=>epoch===generation&&active===host&&canConsult();
 const status=element("p","A consultar candidaturas…");status.setAttribute("role","status");host.append(status);
 let cursor=null,btn;
 async function load(){
  if(!current())return;
  if(btn)btn.disabled=true;
  try{
   const result=await client.rpc("lm_programme_admin_queue",{p_status:null,p_limit:50,p_after:cursor?.submittedAt??null,p_after_id:cursor?.applicationId??null});
   if(!current())return;
   const rows=(!result?.error&&parse(result?.data))||null;
   if(!rows){status.textContent="Consulta indisponível. Nenhuma decisão foi efectuada.";return}
   const own=rows.filter(r=>r.programme===role);for(const item of result.data){if(item.programme===role){const projected=projectReview(role,item.profile);if(projected)reviewCache.set(item.applicationId,projected)}}
   status.textContent=rows.length===50?"Página de resultados; há possibilidade de mais registos.":own.length===0?"Sem candidaturas desta área nesta página.":"Candidaturas desta área consultadas.";
   for(const row of own){
    const article=element("article");article.className="panel";
    article.append(element("h4",labels[row.status]),element("p","Referência "+row.applicationId+" · Revisão "+row.revision),element("p","Submetida em "+new Date(row.submittedAt).toLocaleDateString("pt-PT")),element("p","Condições: "+row.termsVersion));
    if(row.publicReason)article.append(element("p","Motivo público: "+row.publicReason));
    const detail=element("button","Consultar elementos da candidatura");detail.type="button";detail.className="outline";
    const area=element("div");area.hidden=true;
    detail.onclick=()=>{if(!current())return;if(!area.hidden){area.replaceChildren();area.hidden=true;detail.textContent="Consultar elementos da candidatura";return}
      const profile=reviewCache.get(row.applicationId);area.replaceChildren();area.hidden=false;detail.textContent="Ocultar elementos";
      if(!profile){area.append(element("p","Elementos não disponíveis ou incompletos; não decidir sem revisão."));return}
      const list=element("dl");for(const entry of profile)list.append(element("dt",entry.label),element("dd",entry.value));area.append(list,element("p","Declarações não equivalem a verificação documental. O painel não autoriza adesão, comissão ou pagamento."));
    };
    article.append(detail,area);
    for(const action of nextActions(row.status)){
     const button=element("button",actionLabels[action]);button.type="button";button.className="outline";
     button.onclick=()=>{if(!current())return;const box=element("div");box.append(element("p","Preparação apenas; a decisão ainda não será executada."));
       let reason=null;if(action==="request_information"||action==="reject"){reason=element("textarea");reason.maxLength=400;const lab=element("label","Motivo a apresentar ao candidato");lab.append(reason);box.append(lab)}
       if(action==="approve")box.append(element("p","A aprovação exige confirmação do titular, identidade, capacidade, requisitos e condições em vigor. Nenhuma confirmação automática."));
       const check=element("button","Rever proposta");check.type="button";const result=element("p");result.setAttribute("role","status");check.onclick=()=>{if(!current())return;try{const d=describe(row,action,reason?.value??null);result.textContent="Proposta preparada: "+actionLabels[d.action]+". Nenhuma alteração no servidor."}catch(e){result.textContent=e.message}};box.append(check,result);article.append(box);button.disabled=true};
     article.append(button)
    }
    host.append(article)
   }
   if(rows.length===50){cursor=rows.at(-1);btn=element("button","Próximos registos");btn.type="button";btn.className="outline";btn.onclick=()=>{if(!current())return;btn.remove();void load()};host.append(btn)}
  }catch{if(current())status.textContent="Consulta indisponível. Nenhuma decisão foi efectuada."}
 }
 await load()
}
root.LMProgrammeQueue=Object.freeze({mount,clear,parse,nextActions,describe,projectReview});
})(typeof window==="undefined"?globalThis:window);
