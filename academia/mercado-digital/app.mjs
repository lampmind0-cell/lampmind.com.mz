import {task} from './extra.mjs'
import {title as courseName,active,modules,marketStep,activity} from './market.mjs'
const digital=document.body.classList.contains('market')
import {portuguese,spoken,presentation} from './voice.mjs'
import {pairStep,drawPair} from './pair.mjs'
import {lesson,series,localStep,restore,choices,validate} from './lesson.mjs'
const $=id=>document.getElementById(id)
let second=false,key,course;
let state=restore(null),voice=null,step,speaking=false,engaged=false
const NS='lampmind-academia-mercado-v1:'
function actualProgress(raw,id){
 const item=restore(raw,id);if(item.done||item.i>0)return true
 try{
  const v=JSON.parse(raw)
  if(v?.lesson===id&&v.started===true)return true
  const g=JSON.parse(localStorage.getItem(NS+'guide:'+id))
  if(g&&(Number(g.ms)>0||Number(g.index)>0))return true
  for(let stage=2;stage<4;stage++){
   const draft=JSON.parse(localStorage.getItem(NS+'draft:'+id+'-'+stage))
   if(Array.isArray(draft)&&draft.some(x=>typeof x==='string'&&x.trim()))return true
  }
 }catch{}
 return false
}
function markStarted(){if(digital&&!engaged&&course){engaged=true;save()}}
function changeCourse(flag){guide.pause();guide.reset(true);
 second=flag;course=ids[Number(flag)];key='lampmind-academia-mercado-v1:progress:'+course;state=restore(null);engaged=false;try{const raw=localStorage.getItem(key);state=restore(raw,course);engaged=actualProgress(raw,course)}catch{}
 $('title').textContent=flag?'Série e paralelo':'Lei de Ohm'
 $('review').open=false
 $('recap').textContent=flag?'Em série, soma as resistências. Em paralelo, divide o produto pela soma para dois resistores. Com 3 Ω e 6 Ω obténs 9 Ω em série e 2 Ω em paralelo.':'A tensão é o produto da resistência pela corrente. Para calcular a corrente, divide a tensão pela resistência. Com 12 V e 4 Ω obténs 3 A.'
 $('pair').setAttribute('aria-pressed',String(flag));$('ohm').setAttribute('aria-pressed',String(!flag));$('question').value=''
 const suggestions=document.querySelectorAll('.suggestions button');suggestions[0].textContent=flag?'O que é série?':'O que é a tensão?';suggestions[1].textContent=flag?'Como calcular em paralelo?':'Se duplicar a resistência?'
 $('question').placeholder=flag?'Ex.: O que é paralelo?':'Ex.: O que é a corrente?'
 if(digital){
  const m=active[Number(flag)]
  $('choose').value=m.id
  $('title').textContent=m.name
  $('recap').textContent=flag?'Observa sem recolher dados pessoais. Pede autorização, pergunta pelo último caso, pela solução e pelo custo. Testa o preço antes de contar com uma venda.':'Define o problema, a oferta, o cliente, o pagamento e a entrega. Margem bruta é o preço menos os custos directos.'
  suggestions[0].textContent='Explica de outra forma'
  suggestions[1].textContent=flag?'Que perguntas faço?':'Quem é o cliente?'
  $('question').placeholder=m.hint||(flag?'Ex.: O que é evidência?':'Ex.: O que é margem?')
  if(m.recap){$('recap').textContent=m.recap;suggestions[1].textContent=m.hint}
  const help=document.querySelector('.question-help');if(help)help.textContent='Experimenta: «'+(m.hint||(flag?'O que é evidência?':'O que é margem?'))+'»'
 }
 show(getStep(state.i));if(!digital||engaged)save();else $('save').textContent='O progresso será guardado quando começares';guide.restore()
}
function getStep(i,q=null){return digital?marketStep(course,i,q):second?pairStep(i,!!state.parallel,q):localStep(i,state.r,q)}
// Reading is the default. The 3D renderer is downloaded only on explicit choice.
let teacherEngine=null,teacherLoading=false,teacherEnabled=false
const room=document.querySelector('.room'),teacherChoice=document.createElement('button')
room.classList.add('reading-room')
teacherChoice.type='button';teacherChoice.id='teacherChoice';teacherChoice.textContent='Mostrar professor 3D';teacherChoice.setAttribute('aria-pressed','false')
const note=document.createElement('p');note.className='reading-choice-note';note.textContent='Lê a matéria e resolve os exercícios. A voz e o professor são opcionais.'
const mode=document.createElement('div');mode.className='reading-choice';mode.append(note,teacherChoice);room.before(mode)
function teacherMode(on){
 teacherEnabled=on;room.classList.toggle('reading-room',!on);teacherChoice.setAttribute('aria-pressed',String(on));teacherChoice.textContent=on?'Ocultar professor 3D':'Mostrar professor 3D'
 if(!on)teacherEngine?.suspend()
}
const gesture=(...args)=>{if(teacherEnabled)teacherEngine?.(...args)}
for(const method of ['speech','silence','target','suspend','resume','narrating'])gesture[method]=(...args)=>{if(teacherEnabled)teacherEngine?.[method](...args)}
teacherChoice.onclick=async()=>{
 if(teacherEnabled){teacherMode(false);return}
 if(teacherLoading)return
 teacherLoading=true;teacherChoice.disabled=true;teacherChoice.textContent='A preparar professor…'
 try{
  if(!teacherEngine){const m=await import('./render.mjs');teacherEngine=m.professor($('teacher'))}
  if(!$('classroom').hidden){teacherMode(true);teacherEngine.resume();teacherEngine(step?.gesture||'rest')}
 }catch{note.textContent='O professor não está disponível. Continua a leitura e os exercícios.'}
 finally{teacherLoading=false;teacherChoice.disabled=false;if(!teacherEnabled)teacherMode(false)}
}

const mouth=presentation(gesture)
const labels=['Conceito','Exemplo',digital?'Prática':'Simular','Desafio']
const synth=window.speechSynthesis
// Local OS speech only. No recordings or external voice service. Voice name alone
// may not establish gender: select an explicitly identified voice or let learner choose.
let voiceChoice=null
function voices(){
 const previousVoice=voice?.voiceURI||null
 const list=(synth?.getVoices()||[]).filter(v=>v.localService===true&&/^pt(-|$)/i.test(v.lang))
 const malePortuguese=list.find(v=>/^pt-(MZ|PT)$/i.test(v.lang)&&/\b(Duarte|António|Antonio|João|Joao|Manuel)\b/i.test(v.name))
 if(digital){
  const menu=$('speaker')
  if(voiceChoice===null&&malePortuguese)voiceChoice=malePortuguese.voiceURI
  voice=list.find(x=>x.voiceURI===voiceChoice)||null
  menu.replaceChildren(new Option('Leitura sem voz',''),...list.map(v=>new Option(v.name+' · '+v.lang,v.voiceURI,false,v===voice)))
  menu.value=voice?.voiceURI||''
  menu.onchange=()=>{guide.pause();stop();voiceChoice=menu.value;voice=list.find(x=>x.voiceURI===voiceChoice)||null;updateVoice()}
 }else voice=malePortuguese||null
 updateVoice(previousVoice!==(voice?.voiceURI||null))
}
function updateVoice(enable=true){
 $('narrate').disabled=$('speak').disabled=!voice
 if(!voice)$('narrate').checked=false
 $('audio').textContent=voice?'Voz do dispositivo · '+voice.lang:'Leitura por texto · escolhe uma voz local disponível'
 if(!digital&&!voice)$('audio').textContent='Leitura por texto · sem voz masculina portuguesa identificada'
 if(digital){$('voiceNotice').textContent=voice?'Podes usar a voz portuguesa deste aparelho.':'Sem voz portuguesa neste aparelho. Podes estudar lendo.';$('narrateLabel').textContent=voice?'Com voz':'Sem voz'}
}
let manual=null,watchdog
function stop(){
 clearTimeout(watchdog);manual=null
 mouth.stop();if(speaking)synth?.cancel()
 speaking=false;$('speak').setAttribute('aria-pressed','false');$('speak').querySelector('span').textContent='Ouvir'
}
voices();synth?.addEventListener('voiceschanged',voices)
$('speak').onclick=()=>{
 if(guide.isActive()){guide.listen();return}
 guide.pause();
 if(speaking||!voice){stop();return}
 markStarted();const u=new SpeechSynthesisUtterance(spoken((digital&&$('feedback').hidden&&$('text').textContent===guide.line()?guide.line():null)||step.voice.text))
 manual=u;u.lang=voice.lang;u.voice=voice;u.rate=.95
 u.onend=()=>{if(manual!==u)return;speaking=false;stop()};u.onerror=()=>{if(manual!==u)return;speaking=false;stop();$('audio').textContent='Leitura interrompida.'}
 speaking=true;$('speak').setAttribute('aria-pressed','true');$('speak').querySelector('span').textContent='Parar'
 watchdog=setTimeout(()=>{if(manual===u){stop();$('audio').textContent='Continua a leitura no quadro.'}},45000)
 gesture.speech(u);mouth.bind(u,'manual');try{synth.speak(u)}catch{u.onerror()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
addEventListener('pagehide',stop)
function save(){
 try{localStorage.setItem('lampmind-academia-mercado-v1:progress:last',course);localStorage.setItem(key,JSON.stringify({lesson:course,...state,...(digital&&engaged?{started:true}:{})}));$('save').textContent='Progresso guardado neste navegador'}
 catch{$('save').textContent='Progresso apenas nesta página'}
}
function button(parent,label,action){
 const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=action;parent.append(b);return b
}
labels.forEach((l,i)=>button($('steps'),l,()=>go(i)))
function feedback(s){
 const box=$('feedback')
 box.hidden=!s;box.textContent=s||''
 if(digital&&s){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=$('play').textContent==='Retomar'?'Retomar explicação':'Voltar ao quadro'
  button.onclick=()=>{if($('play').textContent==='Retomar')$('play').click();else feedback(null);toBoard()}
  box.append(button)
  box.scrollIntoView({block:'nearest'})
 }
}
function toBoard(){
 $('play').focus({preventScroll:true})
 $('choose').scrollIntoView({block:'start'})
}
function work(){
 const field=$('activity').querySelector('input,select')
 if(field){field.focus({preventScroll:true});$('activity').scrollIntoView({block:'start'})}
}
if(digital){
 $('study').onclick=()=>{if(state.i<2){go(state.i+1);toBoard()}else work()}
 $('doubt').onclick=()=>{$('question').focus({preventScroll:true});$('ask').scrollIntoView({block:'center'})}
 $('activity').addEventListener('input',()=>{
  markStarted()
  $('result').hidden=true
  const line=$('activity').querySelector('p')
  if(line)line.textContent=''
  $('activity').removeAttribute('data-verdict')
 })
}
// Optional next step follows the completed mini-offer challenge, never blocks studying.
const nextProject=document.createElement('aside');nextProject.className='next-project';nextProject.hidden=true
if(digital){
 const h=document.createElement('h3');h.textContent='Da ideia ao projecto'
 const p=document.createElement('p');p.textContent='Revê a tua mini-oferta guardada: o que vais entregar, em quanto tempo e por quanto? Pede opinião antes de prometer resultados.'
 const lead=document.createElement('p');lead.textContent='Queres transformar esta ideia num projecto real? Explora os cursos práticos e serviços da LampMind.'
 const links=document.createElement('div')
 for(const [href,label] of [['/#produto-foco-diario-pwa','Ver mini-curso Foco Diário'],['/#loja','Explorar cursos e serviços na Loja']]){
  const a=document.createElement('a');a.href=href;a.textContent=label;links.append(a)
 }
 nextProject.append(h,p,lead,links);$('result').after(nextProject)
}
function verdict(msg,completed){
 const box=$('activity'),line=box.querySelector('p')
 const retry=msg.startsWith('Revê')
 for(const field of box.querySelectorAll('[aria-describedby=hint]'))field.removeAttribute('aria-describedby')
 box.dataset.verdict=retry?'retry':(/^Margem bruta de -|^Margem bruta de 0 MT/.test(msg)?'notice':'ok')
 $('result').hidden=!completed
 if(digital)nextProject.hidden=!(completed&&course===ids.at(-1))
 if(completed){
  const next=ids.indexOf(course)+1
  $('score').textContent='Desafio superado · '+active[next-1].name
  $('continue').textContent=next<ids.length?'A seguir · '+active[next].name+' →':'Ver o meu progresso →'
  $('continue').onclick=()=>navigate(routes[next]||'#academia')
 }else if(retry){
  const field=box.querySelector(':focus')
  if(field&&field.matches('input,select')){
   line.id='hint';field.setAttribute('aria-describedby','hint')
   field.closest('label').after(line)
  }
 }
 const target=completed?$('result'):line
 target.scrollIntoView({block:'nearest'})
}
function go(i){$('review').open=false;guide.reset();const changed=i!==state.i;state.i=i;if(changed)markStarted();show(getStep(i));if(!digital||engaged)save();$("meter").value=i}
function updateBoard(){
 document.querySelector('.circuit').style.display=second?'none':'block';$('pairBoard').style.display=second?'block':'none'
 if(second){drawPair(step,$);return}
 const {resistance:r,kind}=step.board,I=12/r
 $('equation').textContent=kind==='circuit'?'U = R × I':kind==='quiz'?'I = 12 ÷ 6 = ?':'I = 12 ÷ '+r+' = '+I+' A'
 $('resistor').textContent=r+' Ω';$('amps').textContent=kind==='quiz'?'? A':I+' A'
 $('desc').textContent='Circuito ideal de 12 volts e '+r+' ohms. '+(kind==='quiz'?'Calcula a corrente.':'Corrente de '+I+' amperes.')
}
function suggestionsForOhm(i){document.querySelector('.suggestions button').textContent=i===1?'Explica de outra forma':'O que é a tensão?'}
function show(data,automatic=false){
 stop();step=digital?data:validate(data)
 const i=step.sequence
 if(!digital&&!second)suggestionsForOhm(i)
 if(!automatic)gesture(step.gesture)
 $('heading').textContent=['A relação entre as grandezas','Cálculo passo a passo','Laboratório virtual','Desafio final'][i]
 $('topic').textContent=step.title;$('text').textContent=step.explanation;$('stepno').textContent='0'+(i+1)+' / 04'
 for(const [j,b] of [...$('steps').children].entries()){
  if(i===j)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
  b.classList.toggle('done',state.done||j<i)
 }
 $('progress').textContent=state.done?'Concluída':(i+1)+' de 4'
 $('back').disabled=i===0;$('next').textContent=i===3?'Rever aula ↺':'Seguinte →'
 const ctrl=$('control');ctrl.replaceChildren();feedback(step.answer)
 if(digital){
  $('chart').classList.remove('money');$('equation').classList.remove('answer');$('result').hidden=true;nextProject.hidden=!(state.done&&i===3&&course===ids.at(-1))
  $('activity').removeAttribute('data-verdict')
  $('study').textContent=['Ver exemplo →','Praticar →','Ir à prática ↓','Responder ↓'][i]
  $('heading').textContent=['Ideia principal','Exemplo fictício','Pratica sem enviar dados','Testa o que aprendeste'][i]
  $('equation').textContent=step.equation
  $('chart').replaceChildren(...step.rows.map(x=>{const b=document.createElement('div');b.textContent=x;return b}))
  const entry=active.find(m=>m.id===course)
  const run=entry.tasks?task:activity
  run(entry.tasks?entry:second,i,$('activity'),(msg,completed)=>{
   guide.pause();stop();markStarted();step.voice.text=msg.replace(/MT/g,'meticais');gesture(completed?'welcome':'explain')
   if(!msg.startsWith('Revê'))$('activity').append($('activity').querySelector('p'))
   verdict(msg,completed)
   if(completed){state.done=true;save();$('progress').textContent='Concluída';$('meter').value=4;for(const b of $('steps').children)b.classList.add('done')}
  })
  return
 }
 updateBoard()
 if(second&&i<2)ctrl.textContent=i?'Mesma tensão nos dois ramos':'A mesma corrente passa nos dois resistores'
 if(!second&&i<2)ctrl.textContent=i===0?'U em V · R em Ω · I em A':'12 V = 4 Ω × 3 A'
 if(i===2&&second){
  for(const mode of [false,true]){const b=button(ctrl,mode?'Paralelo':'Série',()=>{state.parallel=mode;go(2);$('control').children[Number(mode)].focus({preventScroll:true})});b.setAttribute('aria-pressed',String(mode===!!state.parallel))}
 }
 if(i===2&&!second){
  const l=document.createElement('label'),slider=document.createElement('input')
  l.htmlFor='resistance';slider.type='range';slider.id=l.htmlFor;slider.min=0;slider.max=choices.length-1;slider.value=choices.indexOf(state.r)
  const label=()=>{l.textContent='Resistência · '+state.r+' Ω';slider.setAttribute('aria-valuetext',state.r+' ohms. Corrente de '+12/state.r+' amperes.')}
  label();slider.oninput=()=>{guide.reset();stop();state.r=choices[Number(slider.value)];step=localStep(i,state.r);feedback(null);label();updateBoard();save()}
  ctrl.append(l,slider)
 }
 if(i===3)for(const n of (second?[3,6,12]:[1,2,6])){
  button(ctrl,n+(second?' Ω':' A'),e=>{
   guide.reset();stop()
   for(const b of ctrl.children)b.setAttribute('aria-pressed',String(b===e.currentTarget))
   const ok=n===(second?3:2)
   if(ok){state.done=true;save();$('meter').value=4;$('progress').textContent='Concluída';for(const b of $('steps').children)b.classList.add('done')}
   const answer=second?(ok?'Correcto. Dois resistores iguais de 6 Ω em paralelo dão 3 Ω.':'Tenta novamente. Dois resistores iguais em paralelo dão metade do valor de um deles.'):ok?'Correcto. 12 V ÷ 6 Ω = 2 A. Se aumentares a resistência de 6 Ω para 12 Ω, a corrente passa de 2 A para 1 A.':'Tenta novamente. Divide os 12 volts pelos 6 ohms.'
   step=validate({...step,answer,voice:{locale:'pt-MZ',text:answer},gesture:ok?'welcome':'point'})
   feedback(answer);gesture(step.gesture)
  })
 }
}
$('next').onclick=()=>{go((state.i+1)%4);if(digital)toBoard()}
$('back').onclick=()=>{go(Math.max(0,state.i-1));if(digital)toBoard()}
$('repeat').onclick=()=>{if(speaking){stop();$('speak').click()}else if(!guide.repeat())go(state.i)}
$('question').addEventListener('focus',()=>{if(speaking)stop()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
function ask(q){guide.pause();if(q.trim())markStarted();
 try{
  const reply=getStep(state.i,q)
  for(const el of [$('equation'),$('pairBoard'),document.querySelector('.circuit')])el.style.clipPath=''
  $('equation').textContent=$('equation').textContent;stop();step=reply;gesture(reply.answer.includes("inverter")?"point":reply.gesture);feedback(reply.answer);$('question').value=''
 }catch(e){feedback(e.message)}
}
$('ask').onsubmit=e=>{e.preventDefault();ask($('question').value)}
for(const b of document.querySelectorAll('.suggestions button'))b.onclick=()=>ask(b.textContent)
import {guided} from './guide.mjs'
const guide=guided({$,mouth,gesture,stop,feedback,get:()=>({course,state,voice}),started:markStarted,advance:i=>{state.i=i;show(getStep(i),true);save();$("meter").value=i}})

const ids=digital?active.map(m=>m.id):[lesson,series],routes=digital?ids.map(id=>'#aula/'+id):['#aula/ohm','#aula/associacao']
if(digital){
 $('courseTitle').textContent=courseName
 active.forEach((m,i)=>{
  const card=i<2?document.querySelectorAll('.cards article')[i]:document.querySelector('.cards article').cloneNode(true)
  if(i>=2)document.querySelector('.cards').append(card)
  card.querySelector('button').id='open'+i
  card.querySelector('span').id='info'+i
  card.querySelector('small').textContent='AULA 0'+(i+1)+' · ≈ '+[6,7,6,8,6,8,15][i]+' min'
  $('choose').add(new Option('0'+(i+1)+' · '+m.name,m.id))
  $('open'+i).onclick=()=>navigate(routes[i])
  card.querySelector('strong').textContent=m.mark
  card.querySelector('h2').textContent=m.name
  card.querySelector('p').textContent=m.brief
  $('ohm').hidden=$('pair').hidden=true
 })
 $('choose').onchange=()=>navigate(routes[$('choose').selectedIndex])
 $('activity').onfocusin=()=>{guide.pause();stop()}
}
function route(){
 const n=routes.indexOf(location.hash)
 guide.pause();stop()
 $('classroom').hidden=$('exit').hidden=n<0
 $('academy').hidden=$('local').hidden=n>=0
 if(n<0){
  teacherMode(false);let done=0,first=null
  ids.forEach((id,i)=>{
   let raw
   try{raw=localStorage.getItem('lampmind-academia-mercado-v1:progress:'+id)}catch{}
   const item=restore(raw,id)
   const hasStarted=digital?actualProgress(raw,id):!!raw
   if(item.done)done++;else if(first===null)first={i,hasStarted}
   $('info'+i).textContent=item.done?'Concluída':hasStarted?'Etapa '+(item.i+1)+' de 4 · '+labels[item.i]:'Por iniciar'
   const button=$('open'+i)
   button.textContent=item.done?'Rever aula':hasStarted?'Continuar':digital?'Começar':'Entrar na aula'
   button.setAttribute('aria-label',button.textContent+' · '+(digital?active[i].name:i?'Série e paralelo':'Lei de Ohm'))
  })
  $('summary').textContent=done+' de '+ids.length+' aulas concluídas'
  if(digital){const button=$('startCourse');const i=first?.i??0;button.textContent=!first?'Rever o curso':first.hasStarted?'Continuar a aula '+(i+1):i===0?'Começar a primeira aula':'Começar a aula '+(i+1);button.onclick=()=>navigate(routes[i]);$('courseProgress').value=done}
  document.title=(digital?'Mercado digital':'Circuitos')+' · LampMind Academia'
  $('courseTitle').focus()
 }else{
  gesture.resume();changeCourse(digital?n:n===1)
  document.title=$('title').textContent+' · LampMind Academia'
  $('title').focus()
 }
 scrollTo(0,0)
}
function navigate(hash){
 if(location.hash!==hash)history.pushState(null,'',hash)
 route()
}
for(const [i,id] of ['ohm','pair'].entries())$('open'+i).onclick=$(id).onclick=()=>navigate(routes[i])
$('exit').onclick=()=>navigate('#academia')
$('review').ontoggle=()=>{if($('review').open){guide.pause();stop()}}
$('exercise').onclick=()=>{go(3);(digital?$('activity').querySelector('input,select'):$('control').firstElementChild).focus()}
addEventListener('hashchange',route)
route()
// Explicit, nested scope. No root, account, checkout or API control.
const offline=ready=>{const label=ready?'Leitura disponível offline · professor opcional':'Sem cópia offline garantida';$('local').textContent=label;$('offlineState').textContent=label}
if('serviceWorker' in navigator&&location.pathname.startsWith('/academia/mercado-digital/')){
 const expected=new URL('/academia/mercado-digital/sw.js',location.origin).href
 navigator.serviceWorker.register('/academia/mercado-digital/sw.js',{scope:'/academia/mercado-digital/',updateViaCache:'none'}).then(reg=>{
  const check=()=>offline(reg.scope===new URL('/academia/mercado-digital/',location.origin).href&&navigator.serviceWorker.controller?.scriptURL===expected&&reg.active?.state==='activated')
  navigator.serviceWorker.addEventListener('controllerchange',check);check()
  const observe=w=>w?.addEventListener('statechange',check)
  observe(reg.installing);observe(reg.waiting);reg.addEventListener('updatefound',()=>observe(reg.installing))
 }).catch(()=>offline(false))
}else offline(false)




// Apresentação da aula. Mantém os mesmos controlos, quadro e sessão.
{
 const room=$('classroom'), bar=room.querySelector('.guide')
 const toggle=document.createElement('button'), hint=document.createElement('div')
 toggle.id='fullscreen'
 toggle.type='button'
 toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path/></svg><span></span>'
 hint.className='orientationHint'
 hint.setAttribute('role','status')
 bar.append(toggle)
 bar.after(hint)
 let mode='',requested=false,busy=false
 const native=()=>document.fullscreenElement===room
 const phone=()=>navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches||innerWidth<=640
 function unlock(){
  if(requested)try{screen.orientation.unlock()}catch{}
  requested=false
 }
 function label(){
  const text=mode==='native'?'Sair do ecrã inteiro':mode?'Sair da apresentação':'Ecrã inteiro'
  toggle.title=text
  toggle.setAttribute('aria-label',text)
  toggle.setAttribute('aria-pressed',String(!!mode))
  toggle.querySelector('span').textContent=mode?'Sair':text
  toggle.querySelector('path').setAttribute('d',mode?'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6':'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6')
 }
 const wide=matchMedia('(orientation:landscape) and (max-height:510px)')
 function frame(){
  if(mode&&wide.matches&&room.scrollTop<160){
   room.scrollTop+=bar.getBoundingClientRect().top-room.getBoundingClientRect().top
  }
 }
 wide.addEventListener?.('change',frame)
 function show(next){
  if(next===mode)return
  mode=next
  room.classList.toggle('presenting',!!mode)
  document.body.classList.toggle('immersive',!!mode)
  for(const element of document.querySelectorAll('.lm-academia-nav,.lm-academia-credits'))element.inert=!!mode
  if(mode){room.setAttribute('role','dialog');room.setAttribute('aria-modal','true')}else{room.removeAttribute('role');room.removeAttribute('aria-modal')}
  hint.textContent=mode&&phone()?'Vira o telefone para estudar na horizontal.':''
  label()
  if(!mode)unlock()
  if(!room.hidden){
   toggle.focus({preventScroll:true})
   if(mode){room.scrollTop=0;frame()}
   else toggle.scrollIntoView({block:'nearest'})
  }
  if(mode==='native'&&native()&&phone()&&screen.orientation?.lock){
   requested=true
   try{screen.orientation.lock('landscape').then(()=>{if(!native())screen.orientation.unlock()}).catch(()=>{})}catch{}
  }
 }
 async function leave(){
  if(native()){
   try{await document.exitFullscreen()}catch{}
  }
  if(!native())show('')
 }
 toggle.onclick=async()=>{
  if(busy)return
  busy=true
  try{
   if(mode)return await leave()
   try{await room.requestFullscreen()}catch{}
   if(room.hidden)return await leave()
   show(native()?'native':'presentation')
  }finally{busy=false}
 }
 document.addEventListener('fullscreenchange',()=>{
  if(native()&&room.hidden)void leave()
  else if(native()||mode==='native')show(native()?'native':'')
 })
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&mode==='presentation')void leave()
 })
 new MutationObserver(()=>{if(room.hidden&&mode)void leave()}).observe(room,{attributes:true,attributeFilter:['hidden']})
 label()
}
