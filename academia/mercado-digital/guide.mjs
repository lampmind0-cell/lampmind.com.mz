import {active as courses} from './market.mjs'
const scripts=[
 [
 ['Repara na fonte de 12 volts. É ela que mantém a tensão neste circuito.','Segue o caminho da corrente até ao resistor. Ele oferece oposição à passagem da corrente.','Lê comigo. A tensão é igual à resistência vezes a corrente.'],
 ['Queremos encontrar a corrente. Vamos dividir a tensão pela resistência.','Substituímos a tensão por 12 volts e a resistência por 4 ohms.','Doze a dividir por quatro dá três amperes. Confere comigo. Quatro vezes três dá doze.'],
 ['Mantém os 12 volts e observa o valor da resistência.','Se passarmos de 3 para 6 ohms, a corrente baixa de 4 para 2 amperes.','Experimenta o comando para comparar outros valores. Ao dobro da resistência corresponde metade da corrente.'],
 ['Agora é a tua vez. Temos 12 volts e 6 ohms.','Qual é a corrente? Divide a tensão pela resistência e escolhe a resposta no quadro.']
 ],[
 ['Segue o fio. A corrente passa primeiro por um resistor e depois pelo outro.','Só existe um caminho. Por isso, a corrente é a mesma nos dois resistores.','Somamos as resistências. Três mais seis dá nove ohms.'],
 ['Agora há dois caminhos entre os mesmos dois pontos. A tensão é igual nos dois ramos.','Para dois resistores em paralelo, divide o produto pela soma. Três vezes seis dá dezoito.','A soma é nove. Dezoito a dividir por nove dá dois ohms. É menos do que três, como esperávamos.'],
 ['Vamos comparar os mesmos dois resistores, de três e seis ohms.','Em série obtemos nove ohms. Em paralelo, os dois caminhos reduzem o equivalente para dois ohms.','Alterna entre Série e Paralelo no quadro. Repara como muda o caminho da corrente.'],
 ['Desta vez os dois resistores têm seis ohms e estão em paralelo.','Qual é o valor equivalente? Pensa no produto dividido pela soma e escolhe no quadro.']
 ]]
export function guided({$,gesture,stop,feedback,get,advance}){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let active=false,index=0,ms=0,start,timer,token=0,utterance,paused=false,last=0,failed=false,previousFront=-1,previousEquation=null
 const parts=()=>courses.find(m=>m.id===get().course)?.pages[get().state.i][3]??scripts[Number(get().course==='associacao-02')][get().state.i]
 const duration=()=>Math.max(4100,parts()[index].length*62)
 const key=()=>'lampmind-academia-mercado-v1:guide:'+get().course
 function store(remove=false){
  try{if(remove)localStorage.removeItem(key());else localStorage.setItem(key(),JSON.stringify({i:get().state.i,index,ms}))}catch{}
 }
 function cancel(){
  token++;clearInterval(timer)
  if(utterance){utterance=null;speechSynthesis.cancel()}
  gesture.silence()
 }
 function chalk(e,portion){
  if(!e.children.length){
   const text=e.textContent
   e.replaceChildren(...text.split(' ').map((word,i)=>{
    const token=document.createElement('span')
    token.textContent=(i?' ':'')+word
    return token
   }))
  }
  const tokens=[...e.children],n=Math.min(tokens.length,Math.floor(portion*tokens.length)+1)
  if(previousEquation!==e.firstElementChild||previousFront!==n){tokens.forEach((word,i)=>word.style.opacity=i<n?'1':'0');previousEquation=e.firstElementChild;previousFront=n}
  if(n===tokens.length)return 1
  const r=e.getBoundingClientRect()
  return (tokens[n-1].getBoundingClientRect().right-r.left)/Math.max(1,r.width)
 }
 function paint(finished=false){
  const {state}=get(),fraction=(index+Math.min(1,ms/duration()))/parts().length
  const portion=finished||reduce.matches?1:Math.min(1,Math.max(0,(fraction-.24)*1.6))
  const diagram=finished||reduce.matches?1:Math.min(1,.08+fraction*2.3)
  const e=$('equation'),front=chalk(e,portion)
  e.dataset.front=front===1?0:String(front)
  for(const svg of [document.querySelector('.circuit'),$('pairBoard')])svg.style.clipPath='inset(0 '+(100-100*diagram)+'% 0 0)'
  gesture.target()
  $('meter').value=state.i+fraction
  $('status').textContent=finished?'A tua vez':(paused?'Pausa':utterance?'A narrar':'Explicação')+' · '+(index+1)+' de '+parts().length
  $('play').textContent=active?'Pausar':paused?'Retomar':'Iniciar aula'
 }
 let resumeAt=null
 function pause(){
  if(!active)return
  resumeAt=utterance?.wordAt??null
  ms=Math.min(duration(),performance.now()-start);active=false;paused=true
  cancel();paint();store()
 }
 function reset(keep=false){
  resumeAt=null;cancel();active=paused=false;ms=index=0
  $('play').textContent='Iniciar aula';$('status').textContent='Aula guiada'
  $('equation').textContent=$('equation').textContent;$('equation').dataset.front=0
  for(const el of [$('equation'),$('pairBoard'),document.querySelector('.circuit')])el.style.clipPath=''
  if(get().course){if(!keep)store(true);$('meter').value=get().state.i}
 }
 function restore(){
  $("meter").value=get().state.done?4:get().state.i;let v
  try{v=JSON.parse(localStorage.getItem(key()))}catch{}
  if(v?.i!==get().state.i||!Number.isInteger(v.index)||!parts()[v.index]||!Number.isFinite(v.ms)||v.ms<0)return
  index=v.index;ms=Math.min(duration(),v.ms);paused=true
  $('text').textContent=parts()[index];paint()
 }
 function run(){
  stop();cancel();active=true;paused=false;feedback(null)
  const id=token,{state,voice}=get(),text=parts()[index]
  $('heading').textContent=['Vamos observar','Um exemplo','Experimenta','Agora responde'][state.i]
  $('text').textContent=text
  gesture(state.i===3?'ask':index===0?'explain':'point')
  start=performance.now()-ms;last=ms;paint();store()
  if($('narrate').checked&&voice&&!failed){
   const fail=()=>{if(id!==token)return;failed=true;utterance=null;gesture.silence();$('narrate').checked=false;$('audio').textContent='Continuamos com texto.'}
   try{
    const pos=resumeAt??Math.floor(text.length*ms/duration());resumeAt=null
    const offset=pos===0?0:text.lastIndexOf(' ',pos-1)+1
    const u=utterance=new SpeechSynthesisUtterance(text.slice(offset))
    u.lang=voice.lang;u.voice=voice;u.rate=.95;gesture.speech(u)
    for(const key of ['onstart','onboundary']){const fn=u[key];u[key]=e=>{if(id===token&&utterance===u)fn(e)}}
    const boundary=u.onboundary;u.onboundary=e=>{if(Number.isInteger(e.charIndex))u.wordAt=offset+e.charIndex;boundary(e)}
    u.onerror=fail;u.onend=()=>{if(id===token){utterance=null;gesture.silence()}}
    speechSynthesis.speak(u)
   }catch{fail()}
  }
  resumeAt=null;timer=setInterval(()=>{
   if(id!==token)return
   const elapsed=performance.now()-start
   ms=Math.min(duration(),elapsed);paint()
   if(ms-last>800){store();last=ms}
   if(ms<duration()||utterance&&elapsed<duration()+5000)return
   if(utterance){cancel();$('narrate').checked=false;$('audio').textContent='Continuamos com texto.'}
   if(index+1<parts().length){index++;ms=0;run();return}
   if(state.i<3){index=ms=0;advance(state.i+1);run();return}
   active=false;cancel();store(true);paint(true);index=ms=0
  },$('light').checked?140:100)
 }
 $('play').onclick=()=>{if(active)return pause();failed=false;run()}
 $('narrate').onchange=()=>{if(active){pause();failed=false;run()}}
 $('question').addEventListener('focus',pause)
 $('question').addEventListener('input',pause)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 addEventListener('pagehide',pause)
 return {pause,reset,restore,repeat(){if(!active)return false;resumeAt=null;ms=0;run();return true}}
}

