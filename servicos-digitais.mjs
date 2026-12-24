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
const domainLabels=Object.freeze({undecided:"A decidir",owned:"Domínio próprio existente",independent:"Domínio adquirido directamente pelo cliente",lampmind:"Subdomínio LampMind (futuro)",custom:"Domínio personalizado pago"});
const hostingLabels=Object.freeze({undecided:"A decidir",owned:"Alojamento do cliente",free:"Alojamento gratuito quando adequado",managed:"Alojamento gerido",local:"Protótipo local sem publicação"});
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
 return {service,market:input.market==="international"?"international":"moz",webStatus,webScope:scope.id,domain:label(domainLabels,input.domain,"undecided"),chatCategory:label(categoryLabels,input.chatCategory,"support"),chatLevel:label(levelLabels,input.chatLevel,"faq"),channels,hosting:label(hostingLabels,input.hosting,"undecided"),maintenance:input.maintenance==="yes"?"yes":"none",extras};
}
export function estimate(input={}) {
 const s=normalized(input);const hasWeb=s.service!=="chatbot",hasChat=s.service!=="website";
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
  if(s.domain==="custom"){
   recurring.push(item("Domínio próprio · registo e renovação anuais",quoted+" (anual)"));
   annualQuote=true;pending.push("Extensão, disponibilidade, titularidade em nome do cliente, registo inicial e preço de renovação anual do domínio próprio. Compra pela LampMind apenas após aprovação e pagamento autorizado. Registo não efectuado.");
  }else if(s.domain==="owned"){
   recurring.push(item("Renovação do domínio existente","Fornecedor do cliente (anual)"));
   pending.push("Acesso autorizado e renovação do domínio mantidos pelo cliente; montante segundo o contrato existente.");
  }else if(s.domain==="independent"){
   recurring.push(item("Registo e renovação do domínio pelo cliente","Fornecedor escolhido pelo cliente (anual)"));
   annualQuote=true;pending.push("O cliente escolhe o fornecedor e adquire o domínio directamente em seu nome. Preço de registo e renovação anual do fornecedor a confirmar; não é cobrado pela LampMind.");
  }else if(s.domain==="lampmind"){
   recurring.push(item("Subdomínio LampMind","Futuro · incluído no plano básico só quando disponível"));
   annualQuote=true;pending.push("A disponibilidade efectiva do subdomínio LampMind e condições do plano básico ainda precisam de confirmação. Não existe registo reservado.");
   flags.push("Subdomínio LampMind é uma opção futura, não um endereço disponível neste momento.");
  }else{
   recurring.push(item("Endereço e domínio","A definir (anual, se aplicável)"));annualQuote=true;pending.push("Escolher tipo de endereço e confirmar eventual custo anual.");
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
    addExtra(channelLabels[c]+" · protótipo",channelLabels[c]+": validação da publicação real do endereço e âmbito adicional.");
    flags.push(channelLabels[c]+" é uma opção de protótipo; não é criado um endereço ou QR público neste configurador.");
   }else{
    addExtra(channelLabels[c]+" · integração futura",channelLabels[c]+": integração oficial e autorizações, permissões, fornecedor, implementação e custos a confirmar.");
    monthlyQuote=true;recurring.push(item(channelLabels[c]+" · eventuais taxas",quoted+" (utilização / mensal)"));
    flags.push(channelLabels[c]+" não está integrado; depende de configuração oficial, permissões e validação.");
    usage.push(channelLabels[c]+": quotas, regras e encargos do fornecedor a confirmar; nenhuma conta ou pagamento activado.");
   }
  }
 }
 if(s.hosting==="owned"){
  recurring.push(item("Alojamento existente","Fornecedor do cliente"));
  usage.push("Recursos e limites segundo o contrato de alojamento do cliente; reavaliar se o projecto ultrapassar a capacidade.");
 }else if(s.hosting==="free"){
  recurring.push(item("Alojamento gratuito elegível","A confirmar"));monthlyQuote=true;
  pending.push("Confirmar se o projecto se enquadra num alojamento gratuito e o que acontece se exceder os limites.");
  usage.push("Armazenamento, tráfego, limites de pedidos e funcionalidades dependem da plataforma gratuita; sem promessa de capacidade ilimitada.");
 }else if(s.hosting==="managed"){
  recurring.push(item("Alojamento gerido",quoted+" (mensal, proposta)"));monthlyQuote=true;
  usage.push("Capacidade de alojamento e limites de tráfego, armazenamento e utilização por mês: a definir no orçamento.");
 }else if(s.hosting==="local"){
  recurring.push(item("Alojamento","Sem publicação (protótipo local)"));
  usage.push("Protótipo local: não inclui publicação online, domínio activo ou serviço de alojamento.");
  if((hasWeb&&s.domain!=="undecided")||(hasChat&&s.channels.length)){flags.push("Escolheste um protótipo local: qualquer endereço, instalação no website ou canal público só poderá existir após novo acordo de publicação.");pending.push("Resolver a opção de publicação antes de activar domínio ou qualquer canal público.");}
 }else{
  recurring.push(item("Alojamento","A definir (mensal, se aplicável)"));monthlyQuote=true;usage.push("A capacidade e os limites de alojamento serão definidos na proposta.");
 }
 if(s.maintenance==="yes"){
  recurring.push(item("Manutenção opcional",quoted+" (mensal)"));monthlyQuote=true;pending.push("Frequência, suporte, actualizações e preço da manutenção recorrente.");
 }else recurring.push(item("Manutenção recorrente","Não seleccionada"));
 for(const e of s.extras){
  addExtra(extraLabels[e],extraLabels[e]+": requisitos adicionais e valor a confirmar.");
  if(e==="integrations"){monthlyQuote=true;recurring.push(item("Serviços externos das integrações","A cotar se aplicável"));usage.push("Integrações externas: regras, limites, disponibilidade e custos de utilização a confirmar.");}
 }
 pending.push("Confirmação por escrito de encargos de terceiros, impostos aplicáveis, prazos, entregas, suporte e valor total. Não há renovação automática sem autorização.");
 const initialTotal=known?"Desde "+money(known)+(initialQuote?" + cotação":""):"Sob orçamento";
 let initialNote=initialQuote?(known?"Parcela de referência conhecida; os itens a cotar ainda não estão incluídos no total.":"Ainda não existem valores de referência aplicáveis a este âmbito."):"Preço de entrada de referência, não preço final. Encargos adicionais e impostos serão confirmados no orçamento.";
 if(s.market==="international"){initialNote+=" Referências locais em MZN, sem conversão; moeda, preço final e condições internacionais a confirmar na proposta.";pending.push("Proposta internacional: acordar moeda, condições comerciais, impostos e encargos aplicáveis; não há pagamento multimoeda neste planeamento.");}
 const monthlyTotal=monthlyQuote?"A confirmar":"Sem mensalidade LampMind seleccionada";
 const monthlyNote=monthlyQuote?"Valor mensal ou por utilização a cotar.":"Não inclui contratos mantidos directamente com terceiros, se existirem.";
 const annualTotal=annualQuote?"A confirmar":hasWeb&&s.domain==="owned"?"Fornecedor do cliente":"Sem custo anual seleccionado";
 const annualNote=annualQuote?"Registo, renovação ou disponibilidade a confirmar.":"Outros encargos de terceiros, quando aplicáveis, serão discriminados.";
 const billing=s.service==="both"?"É possível propor uma factura única mediante acordo escrito de cobrança e regras aplicáveis. As parcelas inicial, mensal, anual e eventuais custos de utilização continuam discriminadas.":"Facturação e periodicidade a acordar por escrito. Se houver mais de um serviço, pode ser proposta factura conjunta, sem misturar encargos nem esconder parcelas.";
 const context=serviceLabels[s.service]+(s.market==="international"?" · Cliente internacional":" · Moçambique")+(hasWeb?" · "+(s.webStatus==="new"?"Criação":"Melhoria"):"")+(hasChat?" · "+categoryLabels[s.chatCategory]:"");
 return {state:s,hasWeb,hasChat,context,known,initialQuote,monthlyQuote,annualQuote,initialTotal,initialNote,monthlyTotal,monthlyNote,annualTotal,annualNote,initial,recurring,usage,pending,flags,billing};
}
export function report(e){
 const lines=a=>a.map(x=>"- "+x.name+": "+x.value).join("\n");
 return ["LAMPMIND | RESUMO DO PLANO", e.context,"Planeamento local, sem compromisso. Não é encomenda, proposta vinculativa ou factura.","","INVESTIMENTO INICIAL: "+e.initialTotal,e.initialNote,lines(e.initial),"","MENSAL: "+e.monthlyTotal,e.monthlyNote,"ANUAL: "+e.annualTotal,e.annualNote,lines(e.recurring),"","LIMITES E UTILIZAÇÕES",textList(e.usage),"","OPÇÕES E CONDIÇÕES",e.hasWeb?"Website: "+(e.state.webStatus==="new"?"Novo":"Existente"):"Website: não seleccionado",e.hasWeb?"Domínio: "+domainLabels[e.state.domain]:"",e.hasChat?"Chatbot: "+levelLabels[e.state.chatLevel]:"",e.hasChat?"Canais: "+(e.state.channels.map(c=>channelLabels[c]).join(", ")||"Por definir"):"","Alojamento: "+hostingLabels[e.state.hosting],textList(e.flags),"","POR CONFIRMAR NO ORÇAMENTO",textList(e.pending),"",e.billing,"Não há renovação automática sem autorização. Nenhuma conta, domínio ou integração foi criada. Nenhuma informação foi enviada à LampMind."].join("\n");
}
function mount(){
 const $=id=>document.getElementById(id), f=$("planner"),scope=$("web-scope");
 const entries=name=>Array.from(f.querySelectorAll('input[name="'+name+'"]:checked'),x=>x.value);
 const val=name=>new FormData(f).get(name);
 const read=()=>({service:val("service"),market:val("market"),webStatus:val("webStatus"),webScope:val("webScope"),domain:val("domain"),chatCategory:val("chatCategory"),chatLevel:val("chatLevel"),channels:entries("channel"),hosting:val("hosting"),maintenance:val("maintenance"),extras:entries("extra")});
 const txt=(id,value)=>{$(id).textContent=value};
 function list(id,items){const el=$(id);el.replaceChildren(...items.map(value=>{const x=document.createElement("li");x.textContent=value;return x}))}
 function dl(id,items){const el=$(id);el.replaceChildren(...items.map(({name,value})=>{const div=document.createElement("div"), dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=name;dd.textContent=value;div.append(dt,dd);return div}))}
 function scopes(reset=false){const choices=scopeOptions[val("webStatus")==="existing"?"existing":"new"],old=scope.value;
  if(reset||!choices.some(c=>c.id===old)){scope.replaceChildren(...choices.map(v=>new Option(v.label,v.id)));scope.value=choices[0].id}
  else if(scope.options.length!==choices.length){scope.replaceChildren(...choices.map(v=>new Option(v.label,v.id)));scope.value=old}
  txt("web-scope-help",choices.find(c=>c.id===scope.value)?.help||"");}
 let latest;
 function render(){
  latest=estimate(read());
  $("website-panel").hidden=!latest.hasWeb;$("chatbot-panel").hidden=!latest.hasChat;txt("chatbot-step",latest.hasWeb?"03":"02");txt("hosting-step",latest.hasWeb&&latest.hasChat?"04":"03");
  txt("summary-context",latest.context);txt("initial-total",latest.initialTotal);txt("initial-note",latest.initialNote);
  txt("monthly-total",latest.monthlyTotal);txt("annual-total",latest.annualTotal);
  txt("monthly-note",latest.monthlyNote);txt("annual-note",latest.annualNote);txt("billing-note",latest.billing);
  dl("initial-lines",latest.initial);dl("recurring-lines",latest.recurring);
  list("usage-list",latest.usage);list("pending-list",[...latest.flags,...latest.pending]);
  txt("channel-help",latest.hasChat?(latest.state.channels.length?latest.state.channels.map(x=>channelLabels[x]).join(" · "):"Selecciona pelo menos um canal para completar o plano."):"");
  txt("download-status","O resumo é guardado no teu dispositivo. Nenhuma informação é enviada à LampMind.");
 }
 const preferred=new URLSearchParams(location.search).get("servico");
 if(preferred&&Object.prototype.hasOwnProperty.call(serviceLabels,preferred))f.querySelector('input[name="service"][value="'+preferred+'"]').checked=true;
 f.addEventListener("submit",e=>e.preventDefault());
 f.addEventListener("change",e=>{if(e.target.name==="webStatus")scopes(true);else if(e.target.name==="webScope")scopes();render()});
 f.addEventListener("reset",()=>setTimeout(()=>{scopes(true);render()},0));
 $("download").addEventListener("click",()=>{
  const object=URL.createObjectURL(new Blob([report(latest)],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");a.href=object;a.download="LampMind_Plano_Servicos.txt";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(object),1000);txt("download-status","Resumo preparado para descarregar. Nenhuma informação foi enviada à LampMind.");
 });
 scopes(true);render();
}
if(typeof document!=="undefined"&&document.getElementById("planner"))mount();
