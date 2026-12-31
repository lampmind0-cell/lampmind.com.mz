import {installV7Demos} from './website-v7-demos.mjs';
import {installV7Domain} from './website-v7-domain.mjs';
// Visible, local V7 stages; this module has no provider integration, order or payment side effects.
export const V7_STAGES=Object.freeze(['Modelos','Identidade','Imagens','Revisão','Estúdio','Assistente','Admin','Domínio','Revisão final','ePay']);
export const ASSISTANTS=Object.freeze({none:'Sem assistente',essential:'Essencial',intelligent:'Inteligente',sales:'Vendas · por encomenda'});
export function createV7State(start=1){
 let stage=Number.isInteger(start)&&start>=1&&start<=10?start:1,furthest=stage,kind='none',sample=null;
 return {
  stage:()=>stage,furthest:()=>furthest,kind:()=>kind,sample:()=>sample?{...sample}:null,
  go(target){if(!Number.isInteger(target)||target<1||target>furthest)return false;stage=target;return true},
  next(){if(stage===10)return false;stage++;furthest=Math.max(stage,furthest);return true},
  back(){if(stage===1)return false;stage--;return true},
  reset(start=1){stage=Number.isInteger(start)&&start>=1&&start<=10?start:1;furthest=stage;kind='none';sample=null},
  choose(value){if(!Object.hasOwn(ASSISTANTS,value))return false;if(value!==kind){kind=value;sample=null;return true}return false},
  simulateOrder(title){if(kind!=='sales'||sample)return false;const item=String(title||'Produto de exemplo').slice(0,160);sample={item};return true}
 }
}
// Platform Donna must not cover the simulated on-site assistant. This changes visibility only for step 6.
export function applyV7StageChrome(step){document.body.classList.toggle('lm-v7-assistant-demo-active',step===6);if(!document.getElementById('lm-v7-assistant-chrome-style')){const style=document.createElement('style');style.id='lm-v7-assistant-chrome-style';style.textContent='body.lm-v7-assistant-demo-active #donna-root{display:none!important}';document.head.append(style)}}
const put=(node,text)=>{node.textContent=text};
// Visible commercial wording only. Existing exports and checkout availability stay unchanged.
export function applyV7CommercialCopy(custom=false){
 const $=id=>document.getElementById(id),heading=$('lm-v7-quote-heading');
 if(!heading||!heading.nextElementSibling)return;
 const label=$('lm-v7-steps')?.querySelector('[data-v7-step="9"]');
 if(label)label.textContent='9. Revisão final';
 heading.textContent=custom?'Website à medida · pedir orçamento':'Modelo pronto · rever opções';
 heading.nextElementSibling.textContent=custom
  ?'A LampMind analisa o pedido manualmente e propõe preço e prazo. A entrega não é imediata. Depois de aceitares a proposta, o trabalho começa com o pagamento integral ou uma entrada de 50%. O saldo é pago antes da entrega final.'
  :'Os valores apresentados são indicativos. Envia o pedido de orçamento à LampMind, que confirma o preço total e o prazo após análise. Depois de aceitares a proposta, o trabalho começa com o pagamento integral ou uma entrada de 50%. O saldo é pago antes da entrega final.';
 const domainNext=$('lm-v7-domain-next'),paymentBack=$('lm-v7-payment-back'),quoteNext=$('lm-v7-quote-next');
 if(domainNext)domainNext.textContent=custom?'Avançar para orçamento →':'Rever modelo →';
 if(paymentBack)paymentBack.textContent=custom?'← Voltar ao orçamento':'← Voltar ao modelo';
 if(quoteNext)quoteNext.textContent='Como funciona o pagamento →';
 const note=$('lm-v7-payment')?.querySelector('.lm-v7-payment-note');
 if(note)note.textContent=custom
  ?'Nesta prévia não é possível pagar. Após aceitares a proposta, a LampMind prepara manualmente o link ePay conforme o acordo. Guarda o comprovativo da ePay.'
  :'Nesta prévia não é possível pagar. Após aceitares a proposta, a LampMind prepara manualmente o link ePay conforme o acordo. Guarda o comprovativo da ePay.';
 if(!custom){
  const help=heading.parentElement?.querySelector('.wb-help'),link=help?.querySelector('a');
  if(help&&link)help.replaceChildren('Descarrega o pedido de orçamento e anexa-o ao e-mail para ',link,'. Podes anexar também imagens de referência. A descarga não envia o pedido nem inicia uma compra.');
 }
}

export function installV7Flow({readProject,readIdentity,setConversationView,clearTemporaryPreview,onStudio,onAdmin,identityTitle='Conta-nos sobre o teu negócio',initialStage=1}){
 const $=id=>document.getElementById(id);const state=createV7State(initialStage);
 const mode=new URLSearchParams(location.search);applyV7CommercialCopy(mode.getAll('modo').length===1&&mode.get('modo')==='medida');
 const stepButtons=[...document.querySelectorAll('#lm-v7-steps [data-v7-step]')],radios=[...document.querySelectorAll('input[name=lm-v7-assistant-kind]')];
 const titles={2:identityTitle,3:'Escolhe as fotografias',4:'Revê o teu website',5:'Personaliza o teu website'};
 const instructions={2:'Uma pergunta de cada vez. Usa Seguinte para guardar a resposta ou Avançar para saltar toda esta etapa.',3:'Selecciona cada posição na prévia e mantém ou substitui a fotografia. Podes avançar sem alterar imagens.',4:'Confirma as respostas e imagens antes de entrar no estúdio.',5:'Toca num elemento na prévia para editar ou escreve o que queres alterar.'};
 const nextLabels={2:'Avançar para imagens →',3:'Avançar para revisão →',4:'Avançar para estúdio →',5:'Avançar para assistente →'};
 const setHidden=(id,hide)=>{$(id).hidden=!!hide};
 const firstItem=()=>readProject()?.sections?.find(s=>s.visible&&s.kind==='cards'&&s.cards.length)?.cards[0]?.title||null;
 function fillList(id,entries){const box=$(id),nodes=[];for(const [label,value] of entries){const dt=document.createElement('dt'),dd=document.createElement('dd');put(dt,label);put(dd,String(value||'Não indicado'));nodes.push(dt,dd)}box.replaceChildren(...nodes)}
 function showOrder(){const sample=state.sample();setHidden('lm-v7-orders-empty',!!sample);setHidden('lm-v7-orders-sample',!sample);put($('lm-v7-order-item'),sample?'Produto ou serviço: '+sample.item:'')}
 function refresh(){
  const q=readProject();if(!q)return;const a=readIdentity();put($('lm-v7-demo-brand'),q.brand||'O teu negócio');
  fillList('lm-v7-review-fields',[['Nome',a.name],['Descrição',a.description],['Título',a.headline],['Contacto público',a.contact]]);
  domainPref.refresh();fillList('lm-v7-quote-summary',[['Website',q.brand],['Assistente',ASSISTANTS[state.kind()]],...domainPref.summaryRows()]);
  showOrder()
 }
 function chat(text,user=false){const node=document.createElement('div');node.className='lm-conversation-bubble'+(user?' lm-conversation-user':'');put(node,text);$('lm-v7-demo-log').append(node);$('lm-v7-demo-log').scrollTop=$('lm-v7-demo-log').scrollHeight}
 function assistantView(reset=false){
  const kind=state.kind();for(const r of radios)r.checked=r.value===kind;
  setHidden('lm-v7-demo-empty',kind!=='none');setHidden('lm-v7-demo-chat',kind==='none');setHidden('lm-v7-demo-order',kind!=='sales');
  if(reset){$('lm-v7-demo-log').replaceChildren();if(kind!=='none')chat('Olá! Sou o assistente de demonstração do teu website. Experimenta uma das perguntas abaixo.')}
  $('lm-v7-demo-order').disabled=!!state.sample();refresh();
 }
 function render(scroll=false,previous=null){
  const step=state.stage(),working=step>=2&&step<=5;applyV7StageChrome(step);
  for(const b of stepButtons){const num=Number(b.dataset.v7Step);b.disabled=num>state.furthest();if(num===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')}
  put($('lm-v7-status'),'Etapa '+step+' de 10 · '+V7_STAGES[step-1]);$('lm-v7-progress-bar').style.width=(step*10)+'%';
  setHidden('lm-v7-model-gallery',step!==1);setHidden('lm-v7-workspace',!working);setHidden('lm-advanced',step!==1&&step!==5);
  if(step!==1&&step!==5)$('lm-advanced').open=false;
  setHidden('lm-review-quote',step<6);setHidden('lm-v7-assistant',step!==6);setHidden('lm-customer-admin-demo',step!==7);setHidden('lm-review-domain',step!==8);setHidden('lm-v7-quote',step!==9);setHidden('lm-v7-payment',step!==10);
  if(previous!==step)put($('lm-conversation-error'),'');
  if(working){
   put($('lm-conversation-title'),titles[step]);put($('lm-v7-instruction'),instructions[step]);
   setHidden('lm-v7-conversation-fields',step!==2&&step!==5);setHidden('lm-guide-images',step!==3);setHidden('lm-v7-review',step!==4);setHidden('lm-v7-studio-note',step!==5);
   setHidden('lm-guide-review',true);setHidden('lm-image-skip',true);
   if(step===3)$('lm-guide-images').open=true;else $('lm-guide-images').open=false;
   $('lm-v7-stage-next').textContent=nextLabels[step];
   if(step===2)setConversationView('identity');if(step===5){setConversationView('studio');if(previous!==5)onStudio?.()}
  }
  refresh();if(step===6)assistantView();if(step===7)onAdmin?.(!!state.sample());demos.render(step);
  if(scroll){$('lm-v7-steps').scrollIntoView({block:'start'});const b=stepButtons[step-1],strip=b?.parentElement;if(strip&&b){const left=b.offsetLeft-strip.offsetLeft;if(left<strip.scrollLeft||left+b.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=Math.max(0,left-10)}}
 }
 function change(action){const prev=state.stage();if(!action())return false;clearTemporaryPreview?.();render(true,prev);return true}
 function domainReady(target){if(target<9||domainPref.ready())return true;if(state.stage()!==8&&state.furthest()>=8)change(()=>state.go(8));domainPref.validateForQuote();return false}
 const go=step=>step<=state.furthest()&&domainReady(step)&&change(()=>state.go(step)),next=()=>domainReady(state.stage()+1)&&change(()=>state.next()),back=()=>change(()=>state.back());
 for(const b of stepButtons)b.addEventListener('click',()=>go(Number(b.dataset.v7Step)));
 $('lm-v7-stage-back').addEventListener('click',back);$('lm-v7-stage-next').addEventListener('click',next);
 $('lm-v7-review-identity').addEventListener('click',()=>go(2));$('lm-v7-review-images').addEventListener('click',()=>go(3));
 for(const id of ['lm-v7-assistant-back','lm-v7-admin-back','lm-owner-domain-back','lm-v7-quote-back','lm-v7-payment-back'])$(id).addEventListener('click',back);
 for(const id of ['lm-v7-assistant-next','lm-owner-domain-next','lm-v7-domain-next','lm-v7-quote-next'])$(id).addEventListener('click',next);
 for(const r of radios)r.addEventListener('change',()=>{if(r.checked&&state.choose(r.value)){assistantView(true);demos.render(6)}});
 $('lm-v7-demo-services').addEventListener('click',()=>{if(state.kind()==='none')return;chat('Que serviços têm?',true);const item=firstItem();chat(item?'Na prévia encontra-se, por exemplo, '+item+'. Confirma com o negócio os serviços e os detalhes disponíveis.':'Podes apresentar aqui os produtos ou serviços do teu negócio.')});
 $('lm-v7-demo-hours').addEventListener('click',()=>{if(state.kind()==='none')return;chat('Qual é o horário?',true);chat('O horário deverá ser indicado pelo responsável do negócio. Quando estiver configurado, o assistente poderá responder com essa informação.')});
 $('lm-v7-demo-order').addEventListener('click',()=>{if(!state.simulateOrder(firstItem()))return;const sample=state.sample();chat('Quero encomendar: '+sample.item+'. Local: Tete (exemplo).',true);chat('Pedido fictício registado nesta demonstração. Vê-o na área de gestão na etapa seguinte. Nenhum pedido foi enviado ou pago.');assistantView()});
 const domainPref=installV7Domain({group:'lm-domain',customValue:'custom',lampmindValue:'lampmind',readBrand:()=>readProject()?.brand,onChange:refresh});
 const demos=installV7Demos({readProject,previewId:'website-preview',state,go});
 render(false);assistantView(true);
 return {go,next,back,stage:()=>state.stage(),refresh,assistantQuoteLabel:()=>ASSISTANTS[state.kind()],domainQuoteLines:()=>domainPref.quoteLines(),reset(start=2){state.reset(start);domainPref.reset();demos.reset();assistantView(true);render(true)}}
}
