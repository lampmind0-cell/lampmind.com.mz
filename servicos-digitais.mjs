import {bindModelExit} from './model-exit.mjs';
/* LampMind local planning: public reference prices only. No network or personal data. */
const serviceLabels=Object.freeze({website:"Website",chatbot:"Chatbot",both:"Website + chatbot"});
const scopeOptions=Object.freeze({
 new:[{id:"page",label:"Página estática responsiva",price:4500,help:"Desde 4 500 MZN, com uma revisão e conteúdos fornecidos pelo cliente."},{id:"five",label:"Website simples até cinco páginas",price:8500,help:"Desde 8 500 MZN, sujeito à definição de requisitos."},{id:"custom",label:"Website à medida / funções avançadas",price:null,help:"Comércio electrónico, pagamentos, conteúdos adicionais e integrações exigem análise e orçamento próprio."}],
 existing:[{id:"update",label:"Melhorar conteúdos ou apresentação",price:null,help:"O preço depende do estado actual, das alterações pretendidas e do acesso autorizado ao projecto."},{id:"redesign",label:"Actualizar design e estrutura",price:null,help:"A migração, compatibilidade e preservação do conteúdo serão avaliadas antes de orçamentar."},{id:"expand",label:"Novas funções / integrações",price:null,help:"A integração, os acessos e os serviços externos precisam de diagnóstico e orçamento."}]
});
const categoryLabels=Object.freeze({support:"Atendimento e perguntas frequentes",sales:"Orientação comercial e produtos",education:"Aprendizagem e formação",business:"Informação institucional ou empresarial",other:"Outra finalidade"});
const levelLabels=Object.freeze({faq:"FAQ configurado",knowledge:"Assistente especializado",ai:"Assistente com IA generativa",automation:"Automação e integrações"});
const channelLabels=Object.freeze({website:"Website",link:"Link dedicado",qr:"Código QR",whatsapp:"WhatsApp Business",instagram:"Instagram / Messenger",telegram:"Telegram"});
const extraLabels=Object.freeze({content:"Textos e conteúdos",design:"Design personalizado",seo:"SEO adicional",integrations:"Integrações avançadas"});
const domainLabels=Object.freeze({undecided:"A decidir",owned:"Domínio próprio existente",lampmind:"Endereço LampMind (publicação futura)",custom:"Domínio personalizado gerido pela LampMind"});
const countryLabels=Object.freeze({other:"Outro país / a confirmar",angola:"Angola",portugal:"Portugal",brasil:"Brasil","south-africa":"África do Sul","cabo-verde":"Cabo Verde",uk:"Reino Unido",usa:"Estados Unidos"});
const hostingLabels=Object.freeze({undecided:"A decidir",owned:"Alojamento existente do cliente",free:"Publicação estática gratuita na LampMind (futura)",managed:"Alojamento independente gerido (pago)",local:"Protótipo sem publicação"});
const label=(obj,value,fallback)=>Object.prototype.hasOwnProperty.call(obj,value)?value:fallback;
const money=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g," ")+" MZN";
const quoted="A cotar";
const item=(name,value)=>({name,value});
const textList=a=>a.map(v=>"- "+v).join("\n");
function normalized(input={}) {
 const service=label(serviceLabels,input.service,"website"), webStatus=input.webStatus==="existing"?"existing":"new";
 const scope=scopeOptions[webStatus].find(s=>s.id===input.webScope)||scopeOptions[webStatus][0];
 const channels=Array.from(new Set(Array.isArray(input.channels)?input.channels:[])).filter(v=>Object.prototype.hasOwnProperty.call(channelLabels,v));
 const extras=Array.from(new Set(Array.isArray(input.extras)?input.extras:[])).filter(v=>Object.prototype.hasOwnProperty.call(extraLabels,v));
 return {service,market:input.market==="international"?"international":"moz",country:label(countryLabels,input.country,"other"),webStatus,webScope:scope.id,domain:label(domainLabels,input.domain,"undecided"),chatCategory:label(categoryLabels,input.chatCategory,"support"),chatLevel:label(levelLabels,input.chatLevel,"faq"),channels,hosting:label(hostingLabels,input.hosting,"undecided"),hostingCycle:input.hostingCycle==="annual"?"annual":"monthly",maintenance:input.maintenance==="yes"?"yes":"none",extras};
}
export function estimate(input={}) {
 const s=normalized(input);const hasWeb=s.service!=="chatbot",hasChat=s.service!=="website";
 const hasDomain=hasWeb||(hasChat&&s.channels.some(c=>c==="link"||c==="qr"));
 const country=s.market==="international"?countryLabels[s.country]:"Moçambique";
 const freeCandidate=s.hosting==="free"&&hasWeb&&s.webStatus==="new"&&["page","five"].includes(s.webScope)&&!s.extras.includes("integrations")&&(!hasChat||(s.chatLevel==="faq"&&s.channels.every(c=>["website","link","qr"].includes(c))));
 const initial=[],recurring=[],usage=[],pending=[],flags=[];
 let known=0,initialQuote=false,monthlyQuote=false,annualQuote=false;
 function addBase(name,price){
  if(price===null){initial.push(item(name,quoted));initialQuote=true}
  else {known+=price;initial.push(item(name,"Desde "+money(price)))}
 }
 function addExtra(name,reason){initial.push(item(name,quoted));initialQuote=true;if(reason)pending.push(reason)}
 if(hasWeb){
  const scope=scopeOptions[s.webStatus].find(v=>v.id===s.webScope);
  addBase(scope.label,scope.price);
  if(scope.price===null)pending.push("Âmbito do website e condições técnicas, antes de fixar o preço.");
  else pending.push("Confirmação da dimensão, conteúdos, revisão e âmbito do website.");
 }
 if(hasDomain){
  if(s.domain==="custom"){
   addExtra("Registo inicial de domínio gerido","Extensão, disponibilidade, preço de primeiro registo, titularidade em nome do cliente e fornecedor autorizado a confirmar. A compra só ocorre após aprovação, pagamento liquidado e fundos disponíveis; nenhum domínio reservado.");
   recurring.push(item("Domínio próprio · renovação anual",quoted+" (anual, LampMind)"));
   annualQuote=true;
   pending.push("Preço de renovação anual distinto do preço do primeiro registo. Sem renovação automática sem autorização.");
  }else if(s.domain==="owned"){
   addExtra("Configuração / migração do domínio existente","Acesso DNS autorizado, titularidade preservada; manutenção do contrato actual até eventual migração acordada.");
   recurring.push(item("Renovação do domínio existente","Contrato do cliente até migração"));
   pending.push("Confirmar encargos já contratados; a gestão ou transferência futura à LampMind depende de autorização e cotação.");
  }else if(s.domain==="lampmind"){
   recurring.push(item("Endereço LampMind","Futuro · incluído na publicação estática só quando disponível"));
   annualQuote=true;pending.push("A disponibilidade da publicação na plataforma própria ainda precisa de validação. Não existe endereço reservado, domínio personalizado incluído ou conta de alojamento revendida.");
   flags.push("Endereço LampMind é uma opção de publicação futura, não um endereço disponível neste momento.");
   if(s.hosting!=="free"&&s.hosting!=="undecided")flags.push("A atribuição futura de endereço LampMind pertence à publicação na plataforma própria; confirma a compatibilidade com o alojamento escolhido.");
  }else{
   recurring.push(item("Endereço e domínio","A definir (registo inicial / anual, se aplicável)"));annualQuote=true;pending.push("Escolher tipo de endereço e confirmar custo de registo inicial e eventual custo anual.");
  }
 }
 if(hasChat){
  const websiteFAQ=s.chatLevel==="faq"&&s.channels.includes("website");
  addBase(websiteFAQ?"FAQ configurado para website":levelLabels[s.chatLevel],websiteFAQ?2000:null);
  if(websiteFAQ)pending.push("Confirmar conteúdo, número de perguntas e apresentação do FAQ.");
  else pending.push("Definir nível, requisitos, conteúdos e canais do chatbot; referência de 2 000 MZN aplica-se apenas ao FAQ para website.");
  if(s.chatLevel==="ai"||s.chatLevel==="automation"){
   monthlyQuote=true;
   recurring.push(item(s.chatLevel==="ai"?"Consumo de IA":"Serviços e integrações",quoted+" (mensal / utilização)"));
   flags.push("A opção seleccionada está em preparação e não constitui uma integração operacional.");
   usage.push("Mensagens, tokens, API, armazenamento ou outras quotas de utilização: limites, preço e excedentes a confirmar antes da contratação.");
  }else if(s.chatLevel==="knowledge"){
   monthlyQuote=true;recurring.push(item("Operação do assistente, se necessária","A cotar (quando aplicável)"));usage.push("Quantidade de conteúdos, consultas e limites de utilização: a definir na proposta.");
  }else usage.push("FAQ de respostas configuradas: não inclui serviço de IA generativa nem plano pago de IA. Limites de conteúdo e alojamento a confirmar.");
  if(!s.channels.length){initialQuote=true;pending.push("Seleccionar pelo menos um canal pretendido para o chatbot.");flags.push("Ainda não seleccionaste nenhum canal.");}
  for(const c of s.channels){
   if(c==="website")continue;
   if(c==="link"||c==="qr"){
    addExtra(channelLabels[c]+" · a definir",channelLabels[c]+": validação da publicação real do endereço e âmbito adicional.");
    flags.push(channelLabels[c]+" fica por definir; a estimativa não cria um endereço ou código QR público.");
   }else{
    addExtra(channelLabels[c]+" · integração futura",channelLabels[c]+": integração oficial e autorizações, permissões, fornecedor, implementação e custos a confirmar.");
    monthlyQuote=true;recurring.push(item(channelLabels[c]+" · eventuais taxas",quoted+" (utilização / mensal)"));
    flags.push(channelLabels[c]+" não está integrado; depende de configuração oficial, permissões e validação.");
    usage.push(channelLabels[c]+": quotas, regras e encargos do fornecedor a confirmar; nenhuma conta ou pagamento activado.");
   }
  }
 }
 if(s.hosting==="owned"){
  addExtra("Configuração em alojamento existente","Avaliar recursos, acesso autorizado, migração e preço da configuração; contrato do fornecedor permanece até eventual alteração acordada.");
  recurring.push(item("Alojamento existente","Contrato do cliente até migração"));
  usage.push("Recursos e limites segundo o contrato de alojamento existente; nenhum novo fornecedor contratado neste plano.");
 }else if(s.hosting==="free"){
  recurring.push(item("Publicação estática gratuita na LampMind",freeCandidate?"0 MZN/mês proposto · se aprovada":"Elegibilidade a confirmar"));
  monthlyQuote=!freeCandidate||monthlyQuote;
  pending.push("Publicação gratuita dentro da plataforma própria, futura e com capacidade partilhada: elegibilidade, disponibilidade, limites propostos e conteúdo autorizado precisam de confirmação.");
  usage.push("Limites propostos para a publicação estática: 1 publicação por cliente, até 5 páginas, 10 MiB no total, 2 MiB por ficheiro. Não inclui base de dados, funções de servidor, e-mail, pagamentos, manutenção, conta de fornecedor para o cliente nem código arbitrário.");
  usage.push("Sem disponibilidade contratual, garantia de capacidade ilimitada ou prazo vitalício. Se ultrapassados os limites, proposta alternativa antes de qualquer mudança, sem cobrança automática.");
  if(!freeCandidate)flags.push("A combinação escolhida não pode ser assumida como publicação estática gratuita; o âmbito ou funções dinâmicas seleccionadas exigem análise e possível solução independente cotada.");
  if(hasDomain&&(s.domain==="owned"||s.domain==="custom"))flags.push("O domínio próprio não é incluído nesta publicação gratuita. A ligação a domínio próprio exige solução elegível/autorizada; não é garantida pela opção gratuita.");
 }else if(s.hosting==="managed"){
  addExtra("Preparação e configuração do alojamento pago","Fornecedor de alojamento independente autorizado para gestão de clientes, capacidade, preço e configuração a confirmar. Só contratar depois de aprovação, pagamento liquidado e fundos disponíveis.");
  recurring.push(item("Alojamento independente gerido",quoted+(s.hostingCycle==="annual"?" (anual, LampMind)":" (mensal, LampMind)")));
  if(s.hostingCycle==="annual")annualQuote=true;else monthlyQuote=true;
  usage.push("Capacidade de alojamento, limites de tráfego e armazenamento, periodicidade e termos do fornecedor autorizado: a definir na proposta.");
 }else if(s.hosting==="local"){
  recurring.push(item("Alojamento","Sem publicação (protótipo)"));
  usage.push("Protótipo sem publicação: não inclui publicação online, domínio activo ou serviço de alojamento.");
  if((hasDomain&&s.domain!=="undecided")||(hasChat&&s.channels.length)){flags.push("Escolheste um protótipo sem publicação: qualquer endereço, instalação no website ou canal público só poderá existir após acordo de publicação.");pending.push("Resolver a opção de publicação antes de activar domínio ou qualquer canal público.");}
 }else{
  recurring.push(item("Alojamento","A definir (mensal ou anual, se aplicável)"));monthlyQuote=true;usage.push("A capacidade, elegibilidade e periodicidade do alojamento serão definidas na proposta.");
 }
 if(s.maintenance==="yes"){
  recurring.push(item("Manutenção opcional",quoted+" (mensal)"));monthlyQuote=true;pending.push("Frequência, suporte, actualizações e preço da manutenção recorrente.");
 }else recurring.push(item("Manutenção recorrente","Não seleccionada"));
 for(const e of s.extras){
  addExtra(extraLabels[e],extraLabels[e]+": requisitos adicionais e valor a confirmar.");
  if(e==="integrations"){monthlyQuote=true;recurring.push(item("Serviços externos das integrações","A cotar se aplicável"));usage.push("Integrações externas: regras, limites, disponibilidade e custos de utilização a confirmar.");}
 }
 pending.push("Encargos do fornecedor discriminados na proposta da LampMind, impostos aplicáveis, prazos, entregas, suporte e valor total a confirmar por escrito. Sem renovação automática, cobrança de excedentes ou mudança de plano sem autorização.");
 const initialTotal=known?"Desde "+money(known)+(initialQuote?" + cotação":""):"Sob orçamento";
 let initialNote=initialQuote?(known?"Parcela de referência conhecida; os itens a cotar ainda não estão incluídos no total.":"Ainda não existem valores de referência aplicáveis a este âmbito."):"Preço de entrada de referência, não preço final. Encargos adicionais e impostos serão confirmados no orçamento.";
 if(s.market==="international"){initialNote+=" Referências locais em MZN; moeda, preço final e condições internacionais a confirmar na proposta.";pending.push("Proposta internacional: acordar moeda, condições comerciais, impostos e encargos aplicáveis; não há pagamento multimoeda neste planeamento.");}
 const monthlyTotal=monthlyQuote?"A confirmar":freeCandidate?"0 MZN proposto (se aprovada)":"Sem mensalidade LampMind seleccionada";
 const monthlyNote=monthlyQuote?"O valor mensal ou por utilização será discriminado antes da contratação.":freeCandidate?"Apenas publicação estática elegível e futura.":"Contratos existentes do cliente mantêm-se até migração acordada.";
 const annualTotal=annualQuote?"A confirmar":hasDomain&&s.domain==="owned"?"Contrato existente":"Sem custo anual seleccionado";
 const annualNote=annualQuote?"Renovação de domínio, alojamento anual ou disponibilidade a confirmar.":"Custos já existentes permanecem no contrato do cliente até migração autorizada.";
 const billing="Nos serviços geridos, o cliente paga apenas à LampMind pelos encargos acordados, sem cobrança separada pelo fornecedor. "+(s.service==="both"?"É possível propor uma factura única mediante acordo escrito e regras aplicáveis.":"Facturação e periodicidade a acordar por escrito.")+" As parcelas inicial, mensal, anual e por utilização continuam discriminadas.";
 const fundsGate="A aquisição e activação de serviços pagos só pode começar após proposta aprovada, pagamento efectivamente liquidado, fundos disponíveis e confirmação do preço/disponibilidade do fornecedor autorizado. Sem pré-financiamento pela LampMind; se condições mudarem, nova autorização ou devolução conforme acordado. A automatização ainda não está operacional e este plano não recolhe dados de cartão, não recebe dinheiro nem activa serviços.";
 const context=serviceLabels[s.service]+" · "+(s.market==="international"?"Internacional: "+country:country)+(hasWeb?" · "+(s.webStatus==="new"?"Criação":"Melhoria"):"")+(hasChat?" · "+categoryLabels[s.chatCategory]:"");
 return {state:s,hasWeb,hasChat,hasDomain,country,freeCandidate,fundsGate,context,known,initialQuote,monthlyQuote,annualQuote,initialTotal,initialNote,monthlyTotal,monthlyNote,annualTotal,annualNote,initial,recurring,usage,pending,flags,billing};
}
export function report(e){
 const lines=a=>a.map(x=>"- "+x.name+": "+x.value).join("\n");
 return ["LAMPMIND | RESUMO DO PLANO", e.context,"Estimativa sem compromisso. Não é encomenda, proposta vinculativa ou factura.","","INVESTIMENTO INICIAL: "+e.initialTotal,e.initialNote,lines(e.initial),"","MENSAL: "+e.monthlyTotal,e.monthlyNote,"ANUAL: "+e.annualTotal,e.annualNote,lines(e.recurring),"","LIMITES E UTILIZAÇÕES",textList(e.usage),"","OPÇÕES E CONDIÇÕES",e.hasWeb?"Website: "+(e.state.webStatus==="new"?"Novo":"Existente"):"Website: não seleccionado",e.hasDomain?"Domínio: "+domainLabels[e.state.domain]:"",e.hasChat?"Chatbot: "+levelLabels[e.state.chatLevel]:"",e.hasChat?"Canais: "+(e.state.channels.map(c=>channelLabels[c]).join(", ")||"Por definir"):"","Alojamento: "+hostingLabels[e.state.hosting],textList(e.flags),"","POR CONFIRMAR NO ORÇAMENTO",textList(e.pending),"",e.billing,e.fundsGate,"Não há renovação automática sem autorização. Nenhuma conta, domínio ou integração foi criada. Nenhuma informação foi enviada à LampMind."].join("\n");
}
function renderPrint(e){
 const root=document.getElementById("lm-print-report");if(!root)return;
 const make=(tag,content,className)=>{const x=document.createElement(tag);if(className)x.className=className;if(content!==undefined)x.textContent=content;return x};
 const h=make("header",undefined,"lm-print-header"),logo=make("img");logo.src="./apps/gestor-stock/logo.png";logo.alt="LampMind";h.append(logo,make("div","LAMPMIND · SERVIÇOS DIGITAIS","lm-print-brand"));
 const heading=make("h1","Estimativa de serviços"),ctx=make("p",e.context,"lm-print-context"),disclaimer=make("p","Estimativa sem compromisso. Valores de referência em MZN. Não é encomenda, proposta vinculativa ou factura.","lm-print-disclaimer");
 const totals=make("div",undefined,"lm-print-totals");
 for(const [label,value,note] of [["Investimento inicial",e.initialTotal,e.initialNote],["Mensal",e.monthlyTotal,e.monthlyNote],["Anual",e.annualTotal,e.annualNote]]){const box=make("div",undefined,"lm-print-total");box.append(make("small",label),make("strong",value),make("p",note));totals.append(box)}
 function section(title,children){const sec=make("section",undefined,"lm-print-section");sec.append(make("h2",title),...children);return sec}
 function lines(items){const dl=make("dl",undefined,"lm-print-lines");for(const x of items){const row=make("div");row.append(make("dt",x.name),make("dd",x.value));dl.append(row)}return dl}
 function list(items){const ul=make("ul");for(const x of items)if(x)ul.append(make("li",x));return ul}
 const selections=[e.hasWeb?"Website: "+(e.state.webStatus==="new"?"Novo":"Existente"):null,e.hasDomain?"Domínio: "+domainLabels[e.state.domain]:null,e.hasChat?"Chatbot: "+levelLabels[e.state.chatLevel]:null,e.hasChat?"Canais: "+(e.state.channels.map(c=>channelLabels[c]).join(", ")||"Por definir"):null,"Alojamento: "+hostingLabels[e.state.hosting]];
 root.replaceChildren(h,heading,ctx,disclaimer,totals,section("Investimento inicial",[lines(e.initial)]),section("Despesas recorrentes",[lines(e.recurring)]),section("Opções seleccionadas",[list(selections)]),section("Limites e utilizações",[list(e.usage)]),section("Por confirmar no orçamento",[list([...e.flags,...e.pending])]),section("Condições",[make("p",e.billing),make("p",e.fundsGate),make("p","Nenhuma conta, pagamento ou integração foi activada. Nenhuma informação foi enviada à LampMind.")]));
}
function mount(){
 const $=id=>document.getElementById(id), f=$("planner"),scope=$("web-scope");
 const entries=name=>Array.from(f.querySelectorAll('input[name="'+name+'"]:checked'),x=>x.value);
 const val=name=>new FormData(f).get(name);
 const read=()=>({service:val("service"),market:val("market"),country:val("country"),webStatus:val("webStatus"),webScope:val("webScope"),domain:val("domain"),chatCategory:val("chatCategory"),chatLevel:val("chatLevel"),channels:entries("channel"),hosting:val("hosting"),hostingCycle:val("hostingCycle"),maintenance:val("maintenance"),extras:entries("extra")});
 // Convert presentation only; estimate() and report() retain authoritative MZN.
 function priceText(el,value){
  const parts=[];let start=0;const re=/(?:\d{1,3}(?: \d{3})+|\d+) MZN(?=\b|\/)/g;
  for(const m of value.matchAll(re)){
   const minor=Number(m[0].replace(/ MZN| /g,''))*100;
   if(![0,5000,200000,450000,850000,650000,1050000].includes(minor))continue;
   parts.push(document.createTextNode(value.slice(start,m.index)));
   const span=document.createElement('span');span.dataset.lmPriceMinor=String(minor);span.dataset.lmPriceBase=m[0];span.textContent=m[0];parts.push(span);start=m.index+m[0].length;
  }
  parts.push(document.createTextNode(value.slice(start)));el.replaceChildren(...parts);
 }
 const txt=(id,value)=>{priceText($(id),value)};
 function list(id,items){const el=$(id);el.replaceChildren(...items.map(value=>{const x=document.createElement("li");priceText(x,value);return x}))}
 function dl(id,items){const el=$(id);el.replaceChildren(...items.map(({name,value})=>{const div=document.createElement("div"), dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=name;priceText(dd,value);div.append(dt,dd);return div}))}
 function scopes(reset=false){const choices=scopeOptions[val("webStatus")==="existing"?"existing":"new"],old=scope.value;
  if(reset||!choices.some(c=>c.id===old)){scope.replaceChildren(...choices.map(v=>new Option(v.label,v.id)));scope.value=choices[0].id}
  else if(scope.options.length!==choices.length){scope.replaceChildren(...choices.map(v=>new Option(v.label,v.id)));scope.value=old}
  txt("web-scope-help",choices.find(c=>c.id===scope.value)?.help||"");}
 let latest;
 function render(){
  latest=estimate(read());
  renderPrint(latest);
   $("country-panel").hidden=latest.state.market!=="international";$("website-panel").hidden=!latest.hasWeb;$("chatbot-panel").hidden=!latest.hasChat;$("domain-panel").hidden=!latest.hasDomain;$("hosting-cycle-panel").hidden=latest.state.hosting!=="managed";$("free-limits").hidden=latest.state.hosting!=="free";txt("chatbot-step",latest.hasWeb?"03":"02");txt("hosting-step",latest.hasWeb&&latest.hasChat?"04":"03");txt("activation-step",latest.hasWeb&&latest.hasChat?"05":"04");
  txt("summary-context",latest.context);txt("initial-total",latest.initialTotal);txt("initial-note",latest.initialNote);window.dispatchEvent(new CustomEvent("lampmind:currency-change"));
  txt("monthly-total",latest.monthlyTotal);txt("annual-total",latest.annualTotal);
  txt("monthly-note",latest.monthlyNote);txt("annual-note",latest.annualNote);txt("billing-note",latest.billing);
  dl("initial-lines",latest.initial);dl("recurring-lines",latest.recurring);
  list("usage-list",latest.usage);list("pending-list",[...latest.flags,...latest.pending]);
  txt("channel-help",latest.hasChat?(latest.state.channels.length?latest.state.channels.map(x=>channelLabels[x]).join(" · "):"Selecciona pelo menos um canal para completar o plano."):"");
  txt("download-status","O resumo é guardado no teu dispositivo. Nenhuma informação é enviada à LampMind.");
 }
 const preferred=new URLSearchParams(location.search).get("servico");
 const back=document.querySelector('.lm-nav-back[data-model-exit]');if(back)back.href=preferred==='chatbot'?'./?modelGroup=chatbot#loja':preferred==='website'?'./?modelGroup=website#loja':'./#loja';
 if(preferred&&Object.prototype.hasOwnProperty.call(serviceLabels,preferred))f.querySelector('input[name="service"][value="'+preferred+'"]').checked=true;
 f.addEventListener("submit",e=>e.preventDefault());
 f.addEventListener("change",e=>{if(e.target.name==="webStatus")scopes(true);else if(e.target.name==="webScope")scopes();render()});
 f.addEventListener("reset",()=>setTimeout(()=>{scopes(true);render()},0));
 $("download").addEventListener("click",()=>{
  const object=URL.createObjectURL(new Blob([report(latest)],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");a.href=object;a.download="LampMind_Plano_Servicos.txt";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(object),1000);txt("download-status","Resumo preparado para descarregar. Nenhuma informação foi enviada à LampMind.");
 });
 $("print-plan").addEventListener("click",()=>{renderPrint(latest);window.print()});
 scopes(true);render();const baseline=JSON.stringify(read());bindModelExit(()=>JSON.stringify(read())!==baseline,'Alteraste o plano de serviços. Guarda ou descarrega o resumo antes de voltar. Sair sem guardar?');
}
if(typeof document!=="undefined"&&document.getElementById("planner"))mount();
