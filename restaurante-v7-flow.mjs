import {installV7Demos} from './website-v7-demos.mjs';
import {V7_STAGES,ASSISTANTS,createV7State,applyV7StageChrome,applyV7CommercialCopy} from './website-v7-flow.mjs';
import {installV7Domain} from './website-v7-domain.mjs';
// Thin V7 shell for the original interactive premium Pizzaria. No checkout, persistence or provider calls.
export function installPremiumV7(guide,{initialStage=2}={}){
 const $=id=>document.getElementById(id),state=createV7State(initialStage);
 applyV7CommercialCopy(false);
 const buttons=[...document.querySelectorAll('#lm-v7-steps [data-v7-step]')],radios=[...document.querySelectorAll('input[name=lm-v7-assistant-kind]')];
 const titles={1:'Escolhe o teu modelo de pizzaria',2:'Conta-nos sobre o teu negócio',3:'Escolhe as fotografias',4:'Revê o teu website',5:'Personaliza a ementa',6:'Assistente opcional',7:'Demonstração da gestão',8:'Endereço do website',9:'Rever modelo',10:'Pagamento ePay'};
 const hints={1:'Escolhe um dos modelos existentes e confirma a tua escolha.',2:'Uma pergunta de cada vez. Usa Seguinte para guardar a resposta, ou Avançar para saltar a etapa.',3:'Escolhe a imagem de cada produto ou mantém as fotografias do modelo.',4:'Confirma os dados antes de personalizar o website.',5:'Usa a ementa interactiva na prévia e escolhe o elemento a editar.',6:'Experimenta as opções de atendimento ou continua sem assistente.',7:'Conhece uma possível área de gestão com os dados da tua prévia.',8:'Compara os dois tipos de endereço antes de rever o modelo.',9:'Revê as opções escolhidas. A compra ainda está indisponível.',10:'O pagamento não está disponível nesta prévia.'};
 const nextNames={1:'Avançar para identidade →',2:'Avançar para imagens →',3:'Avançar para revisão →',4:'Avançar para estúdio →',5:'Avançar para assistente →'};
 const tabs=['content','team','orders'];
 const roles={owner:'Exemplo: gere a ementa, os conteúdos, a equipa e as configurações acordadas.',editor:'Exemplo: actualiza os produtos e conteúdos autorizados; não gere permissões nem pagamentos.',orders:'Exemplo: consulta pedidos quando a função for contratada; não gere equipa nem pagamentos.'};
 const put=(node,text)=>{node.textContent=text};
 const hide=(id,flag)=>{$(id).hidden=!!flag};
 const firstItem=()=>guide.project()?.products?.[0]?.name||'Pizza de exemplo';
 function list(id,rows){const nodes=[];for(const [label,value] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');put(dt,label);put(dd,String(value||'Não indicado'));nodes.push(dt,dd)}$(id).replaceChildren(...nodes)}
 function adminTab(active){for(const id of tabs){$('lm-owner-tab-'+id).setAttribute('aria-pressed',String(id===active));hide('lm-owner-'+id,id!==active)}}
 function showRole(){const role=$('lm-owner-role-example').value;put($('lm-owner-role-help'),Object.hasOwn(roles,role)?roles[role]:'')}
 function refresh(){
  const q=guide.project();if(!q)return;put($('lm-owner-demo-brand'),q.brand);put($('lm-v7-demo-brand'),q.brand);
  list('lm-premium-review-fields',[['Nome',q.brand],['Título',q.headline+' '+q.emphasis],['Introdução',q.intro],['Ementa',q.products.map(x=>x.name).join(' · ')]]);
  domainPref.refresh();list('lm-v7-quote-summary',[['Website',q.brand],['Assistente',ASSISTANTS[state.kind()]],...domainPref.summaryRows()]);
  const entries=q.products.map(p=>{const li=document.createElement('li');put(li,p.name+' · 24 cm: '+p.prices[0]+' MT · 30 cm: '+p.prices[1]+' MT · 36 cm: '+p.prices[2]+' MT');return li});
  $('lm-owner-demo-sections').replaceChildren(...entries);
  const sample=state.sample();hide('lm-v7-orders-empty',!!sample);hide('lm-v7-orders-sample',!sample);put($('lm-v7-order-item'),sample?'Produto: '+sample.item:'');
 }
 function chat(text,user=false){const node=document.createElement('div');node.className='lm-conversation-bubble'+(user?' lm-conversation-user':'');put(node,text);$('lm-v7-demo-log').append(node);$('lm-v7-demo-log').scrollTop=$('lm-v7-demo-log').scrollHeight}
 function assistantView(clear=false){const k=state.kind();for(const r of radios)r.checked=r.value===k;hide('lm-v7-demo-empty',k!=='none');hide('lm-v7-demo-chat',k==='none');hide('lm-v7-demo-order',k!=='sales');if(clear){$('lm-v7-demo-log').replaceChildren();if(k!=='none')chat('Olá! Sou o assistente de demonstração da tua pizzaria. Experimenta uma das perguntas abaixo.')} $('lm-v7-demo-order').disabled=!!state.sample();refresh()}
 function render(scroll=false){
  const step=state.stage();applyV7StageChrome(step);put($('lm-premium-title'),titles[step]);put($('lm-premium-description'),hints[step]);put($('lm-v7-status'),'Etapa '+step+' de 10 · '+V7_STAGES[step-1]);$('lm-v7-progress-bar').style.width=step*10+'%';
  for(const b of buttons){const n=Number(b.dataset.v7Step);b.disabled=n>state.furthest();if(n===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')}
  hide('lm-premium-workspace',step>5);hide('lm-premium-models',step!==1);hide('lm-premium-guide',step!==2&&step!==3);hide('lm-premium-review',step!==4);hide('lm-premium-studio',step!==5);
  guide.closeEditor();guide.setMode(({1:'model',2:'identity',3:'images',4:'review',5:'studio'})[step]||'later');
  $('lm-premium-back').hidden=step===1;$('lm-premium-next').textContent=nextNames[step]||'Avançar →';
  hide('lm-review-quote',step<6);hide('lm-v7-assistant',step!==6);hide('lm-customer-admin-demo',step!==7);hide('lm-review-domain',step!==8);hide('quote-panel',step!==9);hide('lm-v7-payment',step!==10);
  refresh();if(step===6)assistantView();if(step===7)adminTab(state.sample()?'orders':'content');demos.render(step);
  if(scroll){$('lm-v7-steps').scrollIntoView({block:'start'});const b=buttons[step-1],strip=b?.parentElement;if(strip&&b){const left=b.offsetLeft-strip.offsetLeft;if(left<strip.scrollLeft||left+b.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=Math.max(0,left-10)}}
 }
 function move(action,{skipFlush=false,skipInvalid=false}={}){const step=state.stage();if(step<=5&&!skipFlush&&!guide.flush(skipInvalid))return false;if(!action())return false;render(true);return true}
 function domainReady(target){if(target<9||domainPref.ready())return true;if(state.stage()!==8&&state.furthest()>=8)move(()=>state.go(8));domainPref.validateForQuote();return false}
 const go=n=>n===state.stage()?true:Number.isInteger(n)&&n>=1&&n<=state.furthest()&&domainReady(n)?move(()=>state.go(n)):false;
 const next=()=>domainReady(state.stage()+1)&&move(()=>state.next(),{skipInvalid:state.stage()===2||state.stage()===3});
 const back=()=>state.stage()>1&&move(()=>state.back());
 const nextFromGuide=()=>move(()=>state.next(),{skipFlush:true});
 function editIdentity(){if(state.stage()===1){if(!next())return}else if(!go(2))return;guide.firstIdentity?.();document.querySelector('.panel').scrollIntoView({block:'start'})}
 function openEditor(which='menu'){if(state.stage()>5&&!go(5))return;if(state.stage()<5&&state.furthest()>=5&&!go(5))return;guide.openEditor(which)}
 for(const b of buttons)b.addEventListener('click',()=>go(Number(b.dataset.v7Step)));
 $('lm-premium-payment-exit').addEventListener('click',e=>{const exit=$('back');if(exit&&exit.getAttribute('href')){e.preventDefault();exit.click()}});
 $('lm-premium-back').addEventListener('click',back);$('lm-premium-next').addEventListener('click',next);
 $('lm-premium-review-identity').addEventListener('click',editIdentity);$('lm-premium-review-images').addEventListener('click',()=>go(3));
 $('lm-premium-edit-identity').addEventListener('click',()=>openEditor('identity'));$('lm-premium-edit-menu').addEventListener('click',()=>openEditor('menu'));
 for(const id of ['lm-v7-assistant-back','lm-v7-admin-back','lm-owner-domain-back','lm-v7-quote-back','lm-v7-payment-back'])$(id).addEventListener('click',back);
 for(const id of ['lm-v7-assistant-next','lm-owner-domain-next','lm-v7-domain-next','lm-v7-quote-next'])$(id).addEventListener('click',next);
 $('lm-owner-edit-preview').addEventListener('click',()=>openEditor('identity'));$('lm-owner-edit-sections').addEventListener('click',()=>openEditor('menu'));
 for(const id of tabs)$('lm-owner-tab-'+id).addEventListener('click',()=>adminTab(id));
 $('lm-owner-role-example').addEventListener('change',showRole);showRole();
 for(const r of radios)r.addEventListener('change',()=>{if(r.checked&&state.choose(r.value)){assistantView(true);demos.render(6)}});
 $('lm-v7-demo-services').addEventListener('click',()=>{if(state.kind()==='none')return;chat('Que opções têm na ementa?',true);chat('Nesta ementa de exemplo encontra-se, entre outras opções, '+firstItem()+'. Podes consultar os tamanhos e preços na prévia.')});
 $('lm-v7-demo-hours').addEventListener('click',()=>{if(state.kind()==='none')return;chat('Qual é o horário?',true);chat('O horário deverá ser confirmado pelo responsável da pizzaria. O assistente poderá responder quando essa informação for configurada.')});
 $('lm-v7-demo-order').addEventListener('click',()=>{if(!state.simulateOrder(firstItem()+' · 30 cm'))return;chat('Quero encomendar: '+state.sample().item+'. Local: Tete (exemplo).',true);chat('Pedido fictício registado nesta demonstração. Vê-o na área de gestão na etapa seguinte. Nenhum pedido foi enviado ou pago.');assistantView()});
 const domainPref=installV7Domain({group:'guide-domain',customValue:'Próprio',lampmindValue:'LampMind',readBrand:()=>guide.project()?.brand,onChange:refresh});
 const demos=installV7Demos({readProject:()=>guide.project(),previewId:'preview',state,go});
 render();assistantView(true);
 return {go,next,back,nextFromGuide,editIdentity,openEditor,stage:()=>state.stage(),assistantLabel:()=>ASSISTANTS[state.kind()],domainQuoteLines:()=>domainPref.quoteLines(),reset(start=2){state.reset(start);domainPref.reset();demos.reset();assistantView(true);render(true)}}
}
if(typeof window!=='undefined'&&window.lmPremiumGuide)window.lmPremiumV7=installPremiumV7(window.lmPremiumGuide);

