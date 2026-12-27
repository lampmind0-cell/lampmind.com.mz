import {task} from './extra.mjs'
import {title as courseName,active,modules,marketStep,activity} from './market.mjs'
const digital=document.body.classList.contains('market')
import {portuguese,spoken} from './voice.mjs'
import {professor} from './render.mjs'
import {pairStep,drawPair} from './pair.mjs'
import {lesson,series,localStep,restore,choices,validate} from './lesson.mjs'
const $=id=>document.getElementById(id)
let second=false,key,course;
let state=restore(null),voice=null,step,speaking=false
function changeCourse(flag){guide.pause();guide.reset(true);
 second=flag;course=ids[Number(flag)];key='lampmind-academia-mercado-v1:progress:'+course;state=restore(null);try{state=restore(localStorage.getItem(key),course)}catch{}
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
 }
 show(getStep(state.i));save();guide.restore()
}
function getStep(i,q=null){return digital?marketStep(course,i,q):second?pairStep(i,!!state.parallel,q):localStep(i,state.r,q)}
const gesture=professor($('teacher'))
const labels=['Conceito','Exemplo',digital?'Prática':'Simular','Desafio']
const synth=window.speechSynthesis
function voices(){
 voice=window.SpeechSynthesisUtterance&&portuguese(synth?.getVoices()||[])
 $('narrate').disabled=$('speak').disabled=!voice
 $('audio').textContent=voice?'Voz local · '+voice.lang:'Voz local em português indisponível'
}
let manual=null,watchdog
function stop(){
 clearTimeout(watchdog);manual=null
 gesture.silence();if(speaking)synth?.cancel()
 speaking=false;$('speak').setAttribute('aria-pressed','false');$('speak').querySelector('span').textContent='Ouvir'
}
voices();synth?.addEventListener('voiceschanged',voices)
$('speak').onclick=()=>{guide.pause();
 if(speaking||!voice){stop();return}
 const u=new SpeechSynthesisUtterance(spoken(step.voice.text))
 manual=u;u.lang=voice.lang;u.voice=voice;u.rate=.95
 u.onend=()=>{if(manual!==u)return;speaking=false;stop()};u.onerror=()=>{if(manual!==u)return;speaking=false;stop();$('audio').textContent='Leitura interrompida.'}
 speaking=true;$('speak').setAttribute('aria-pressed','true');$('speak').querySelector('span').textContent='Parar'
 watchdog=setTimeout(()=>{if(manual===u){stop();$('audio').textContent='Continua a leitura no quadro.'}},45000)
 gesture.speech(u);try{synth.speak(u)}catch{u.onerror()}
}
addEventListener('pagehide',stop)
function save(){
 try{localStorage.setItem('lampmind-academia-mercado-v1:progress:last',course);localStorage.setItem(key,JSON.stringify({lesson:course,...state}));$('save').textContent='Progresso guardado neste navegador'}
 catch{$('save').textContent='Progresso apenas nesta página'}
}
function button(parent,label,action){
 const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=action;parent.append(b);return b
}
labels.forEach((l,i)=>button($('steps'),l,()=>go(i)))
function feedback(s){$('feedback').hidden=!s;$('feedback').textContent=s||''}
function go(i){$('review').open=false;guide.reset();state.i=i;show(getStep(i));save();$("meter").value=i}
function updateBoard(){
 document.querySelector('.circuit').style.display=second?'none':'block';$('pairBoard').style.display=second?'block':'none'
 if(second){drawPair(step,$);return}
 const {resistance:r,kind}=step.board,I=12/r
 $('equation').textContent=kind==='circuit'?'U = R × I':kind==='quiz'?'I = 12 ÷ 6 = ?':'I = 12 ÷ '+r+' = '+I+' A'
 $('resistor').textContent=r+' Ω';$('amps').textContent=kind==='quiz'?'? A':I+' A'
 $('desc').textContent='Circuito ideal de 12 volts e '+r+' ohms. '+(kind==='quiz'?'Calcula a corrente.':'Corrente de '+I+' amperes.')
}
function suggestionsForOhm(i){document.querySelector('.suggestions button').textContent=i===1?'Explica de outra forma':'O que é a tensão?'}
function show(data){
 stop();step=digital?data:validate(data)
 const i=step.sequence
 if(!digital&&!second)suggestionsForOhm(i)
 gesture(step.gesture)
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
  $('heading').textContent=['Ideia principal','Exemplo fictício','Pratica sem enviar dados','Testa o que aprendeste'][i]
  $('equation').textContent=step.equation
  $('chart').replaceChildren(...step.rows.map(x=>{const b=document.createElement('div');b.textContent=x;return b}))
  const entry=active.find(m=>m.id===course)
  const run=entry.tasks?task:activity
  run(entry.tasks?entry:second,i,$('activity'),(msg,completed)=>{
   guide.pause();stop();step.voice.text=msg.replace(/MT/g,'meticais');gesture(completed?'welcome':'explain')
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
$('next').onclick=()=>go((state.i+1)%4)
$('back').onclick=()=>go(Math.max(0,state.i-1))
$('repeat').onclick=()=>{if(speaking){stop();$('speak').click()}else if(!guide.repeat())go(state.i)}
$('question').addEventListener('focus',()=>{if(speaking)stop()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
function ask(q){guide.pause();
 try{
  const reply=getStep(state.i,q)
  for(const el of [$('equation'),$('pairBoard'),document.querySelector('.circuit')])el.style.clipPath=''
  $('equation').textContent=$('equation').textContent;stop();step=reply;gesture(reply.answer.includes("inverter")?"point":reply.gesture);feedback(reply.answer);$('question').value=''
 }catch(e){feedback(e.message)}
}
$('ask').onsubmit=e=>{e.preventDefault();ask($('question').value)}
for(const b of document.querySelectorAll('.suggestions button'))b.onclick=()=>ask(b.textContent)
import {guided} from './guide.mjs'
const guide=guided({$,gesture,stop,feedback,get:()=>({course,state,voice}),advance:i=>{state.i=i;show(getStep(i));save();$("meter").value=i}})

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
  gesture.suspend();let done=0
  ids.forEach((id,i)=>{
   let raw
   try{raw=localStorage.getItem('lampmind-academia-mercado-v1:progress:'+id)}catch{}
   const item=restore(raw,id)
   if(item.done)done++
   $('info'+i).textContent=item.done?'Concluída':raw?'Etapa '+(item.i+1)+' de 4 · '+labels[item.i]:'Por iniciar'
   const button=$('open'+i)
   button.textContent=item.done?'Rever aula':raw?'Continuar':'Entrar na aula'
   button.setAttribute('aria-label',button.textContent+' · '+(digital?active[i].name:i?'Série e paralelo':'Lei de Ohm'))
  })
  $('summary').textContent=done+' de '+ids.length+' aulas concluídas'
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
const offline=ready=>{const label=ready?'Aulas disponíveis offline':'Sem cópia offline garantida';$('local').textContent=label;$('offlineState').textContent=label}
if('serviceWorker' in navigator&&location.pathname.startsWith('/academia/mercado-digital/')){
 const expected=new URL('/academia/mercado-digital/sw.js',location.origin).href
 navigator.serviceWorker.register('/academia/mercado-digital/sw.js',{scope:'/academia/mercado-digital/',updateViaCache:'none'}).then(reg=>{
  const check=()=>offline(reg.scope===new URL('/academia/mercado-digital/',location.origin).href&&navigator.serviceWorker.controller?.scriptURL===expected&&reg.active?.state==='activated')
  navigator.serviceWorker.addEventListener('controllerchange',check);check()
  const observe=w=>w?.addEventListener('statechange',check)
  observe(reg.installing);observe(reg.waiting);reg.addEventListener('updatefound',()=>observe(reg.installing))
 }).catch(()=>offline(false))
}else offline(false)



