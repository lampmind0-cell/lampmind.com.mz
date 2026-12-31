import{validateKnowledge,answer,quickQuestions,selectedModel,seedForModel}from'./chatbot-standard-model.mjs';
const $=id=>document.getElementById(id),colors={azul:'#174b82',verde:'#245f47',terracota:'#98563f',editorial:'#333d37'};
const fixture={business:'Café Múcua (exemplo)',bot:'Atendimento',description:'Café e pequenas refeições.',hours:'Segunda a sábado, 8h–18h.',contact:'840000001 (fictício)',greeting:'Olá! Como podemos ajudar?',theme:'verde',faq:[{q:'Fazem entregas?',a:'Neste exemplo não fazemos entregas.'}]};
let config=structuredClone(fixture),guideIndex=0,started=false,dirty=false;
const starter={business:'O meu negócio',bot:'Assistente',description:'',hours:'',contact:'',greeting:'Olá! Como posso ajudar?',theme:'verde',faq:[]};
const model=selectedModel(location.search),seed=seedForModel(model);
if(seed){starter.bot=seed.name;starter.theme=seed.theme;starter.faq=seed.faq;}

const guide=[
 {key:'bot',q:'Como se vai chamar o teu assistente?',choices:['Assistente','Atendimento'],fallback:'Assistente'},
 {key:'business',q:'Qual é o nome do teu negócio?',choices:['O meu negócio'],fallback:'O meu negócio'},
 {key:'greeting',q:'Como deve receber os teus clientes?',choices:['Olá! Como posso ajudar?','Bem-vindo à nossa loja!'],fallback:'Olá! Como posso ajudar?'},
 {key:'description',q:'O que deve saber sobre o negócio? Escreve uma descrição pública.',choices:['Adicionar depois'],fallback:''},
 {key:'hours',q:'Qual é o horário de atendimento? Podes adicionar depois.',choices:['Adicionar depois'],fallback:''},
 {key:'contact',q:'Se não souber responder, como pode o cliente falar com a equipa?',choices:['Adicionar contacto depois'],fallback:''}
];
if(seed){guide[0].choices=[seed.name,'Assistente'];guide[0].fallback=seed.name;}
function guideMessage(text,user=false){const e=n('p',text);e.className='bubble '+(user?'user':'bot');$('guide-log').append(e);$('guide-log').scrollTop=$('guide-log').scrollHeight}
function showQuestion(){const step=guide[guideIndex];$('guide-progress').textContent=step?'Pergunta '+(guideIndex+1)+' de '+guide.length:'Pronto!';$('guide-form').hidden=!step;$('guide-suggestions').replaceChildren();
 if(!step){guideMessage('A prévia está pronta. Ensina perguntas e respostas em “Editar todos os dados”.');$('config').hidden=false;form(config);return}
 guideMessage(step.q);$('guide-answer').value='';$('guide-back').disabled=guideIndex===0;
 for(const choice of step.choices){const b=n('button',choice);b.type='button';b.onclick=()=>applyGuide(choice=== 'Adicionar depois'||choice==='Adicionar contacto depois'?'':choice);$('guide-suggestions').append(b)}
}
function applyGuide(value){const step=guide[guideIndex];if(!step)return;try{
 const x={...config,[step.key]:value};config=validateKnowledge(x);dirty=true;guideMessage(value||'Adicionar depois',true);preview();form(config);guideIndex++;$('guide-status').textContent='';showQuestion()}catch(e){$('guide-status').textContent='Revê esta resposta antes de continuar.'}
}

const n=(tag,text)=>{const x=document.createElement(tag);x.textContent=text;return x};
function row(f={q:'',a:''}){const r=n('div',''),ql=n('label','Pergunta do cliente'),al=n('label','Resposta'),q=n('input',''),a=n('textarea',''),b=n('button','Remover');r.className='faqrow';q.value=f.q;q.maxLength=120;a.value=f.a;a.maxLength=400;ql.append(q);al.append(a);b.type='button';b.className='secondary';b.onclick=()=>{r.remove();dirty=true};r.append(ql,al,b);return r}
function form(p){for(const e of document.querySelectorAll('[data-field]'))e.value=p[e.dataset.field];$('faq').replaceChildren(...p.faq.map(row))}
function message(text,user=false){const e=n('p',text);e.className='bubble '+(user?'user':'bot');$('log').append(e);$('log').scrollTop=$('log').scrollHeight}
function ask(t){if(!t.trim())return;message(t,true);message(answer(config,t));$('question').value=''}
function preview(){$('bot-name').textContent=config.bot;$('business-name').textContent=config.business;$('bot-frame').style.setProperty('--bot-color',colors[config.theme]);$('log').replaceChildren();message(config.greeting);$('quick').replaceChildren(...quickQuestions(config).map(q=>{const b=n('button',q);b.type='button';b.onclick=()=>ask(q);return b}))}
function startGuide(){started=true;dirty=false;$('workspace').hidden=false;config=structuredClone(starter);guideIndex=0;$('guide-log').replaceChildren();$('config').hidden=true;form(config);preview();if(seed)guideMessage('Preparei respostas iniciais editáveis sobre '+seed.focus+'. Testa-as na prévia e ensina-me os dados reais do teu negócio.');showQuestion();$('product-choices').open=false;$('essential').textContent='Continuar a prévia';$('workspace').scrollIntoView({block:'start'})}
function canDiscard(){return !started||!dirty||confirm('Existem alterações nesta sessão. Queres recomeçar e perder essas alterações?')}
$('essential').onclick=()=>{if(!started){startGuide();return}$('product-choices').open=false;$('workspace').scrollIntoView({block:'start'})};
$('back-shop').onclick=e=>{if(started&&dirty&&!confirm('A prévia fica apenas nesta sessão. Voltar à Loja sem guardar?')){e.preventDefault();return;}dirty=false};
window.addEventListener('beforeunload',e=>{if(started&&dirty){e.preventDefault();e.returnValue=''}});
$('config').addEventListener('input',()=>{dirty=true});
$('config').addEventListener('change',()=>{dirty=true});

$('guide-form').onsubmit=e=>{e.preventDefault();applyGuide($('guide-answer').value.trim())};
$('guide-suggest').onclick=()=>applyGuide(guide[guideIndex]?.fallback||'');
$('guide-back').onclick=()=>{if(guideIndex>0){guideIndex--;showQuestion()}};
$('show-config').onclick=()=>{$('config').hidden=!$('config').hidden;if(!$('config').hidden)form(config)};

$('add').onclick=()=>{if($('faq').children.length<30){$('faq').append(row());dirty=true}else $('status').textContent='Limite de 30 perguntas.'};
$('config').onsubmit=e=>{e.preventDefault();try{const p=Object.fromEntries(Array.from(document.querySelectorAll('[data-field]')).map(x=>[x.dataset.field,x.value]));p.faq=Array.from($('faq').children).map(x=>({q:x.querySelector('input').value,a:x.querySelector('textarea').value}));config=validateKnowledge(p);dirty=true;preview();$('status').textContent='Prévia actualizada. Testa as respostas.'}catch(e){$('status').textContent=e.message}};
$('chat').onsubmit=e=>{e.preventDefault();ask($('question').value)};
$('reset').onclick=()=>{if(canDiscard())startGuide()};

// One storefront CTA opens the sector-specific category choice. The Essential
// questionnaire begins only after explicit selection; reopening the category
// details keeps all current answers, and the existing Reset remains explicit.
if(seed){$('product-choices').hidden=false;$('product-choices').open=true;$('product-choices').querySelector('summary').textContent='Escolher tipo de assistente · '+seed.name;$('mode-note').textContent='Prévia Essencial com respostas iniciais editáveis. Não envia mensagens, não confirma pedidos e não usa IA generativa. Ensina apenas informações públicas.'}

$('jump').onclick=()=>{$('question').focus();$('bot-frame').scrollIntoView({block:'start'})}
const brief=$('brief'),quote=$('quote'),goal=brief.querySelector('textarea'),channel=brief.elements.channel,phone=brief.elements.phone
channel.onchange=()=>{phone.required=channel.value!=='E-mail';$('quote-phone-label').textContent=phone.required?'Telefone':'Telefone (opcional)';phone.setCustomValidity('')}
const resetReview=()=>{$('review').hidden=true;brief.hidden=false;$('mail').removeAttribute('href');$('summary').textContent=''}
$('leave').onclick=()=>quote.close()
$('correct').onclick=()=>{resetReview();goal.focus()}
for(const button of document.querySelectorAll('[data-request]')){
 button.onclick=()=>{
  resetReview()
  $('title-quote').textContent='Orçamento de chatbot · '+(seed?.name||'Atendimento')+' / '+button.dataset.request
  quote.showModal()
 }
}
brief.oninput=e=>e.target.setCustomValidity('')
brief.onsubmit=e=>{
 e.preventDefault()
 for(const field of [goal,brief.elements.person]){
  if(!field.value.trim()){field.setCustomValidity('Preenche este campo.');field.reportValidity();return}
 }
 if((channel.value!=='E-mail'||phone.value.trim())&&(!/^\+?[\d ()-]+$/.test(phone.value.trim())||phone.value.replace(/\D/g,'').length<7)){phone.setCustomValidity('Revê o telefone.');phone.reportValidity();return}
 const {person,company,email,phone:phoneValue}=Object.fromEntries(new FormData(brief))
 const subject=$('title-quote').textContent
 const body=[subject,'Pedido: '+goal.value.trim(),'Nome: '+person.trim(),company.trim()&&'Empresa: '+company.trim(),'E-mail: '+email,phoneValue.trim()&&'Telefone: '+phoneValue.trim(),'Contacto preferido: '+channel.value].filter(Boolean).join('\n')
 $('summary').textContent=body
 $('mail').href='mailto:lampmind0@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
 brief.hidden=true;$('review').hidden=false;$('summary').focus()
}
