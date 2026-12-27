export function portuguese(list){
 return [...list].filter(v=>v.localService===true&&/^pt(-|$)/i.test(v.lang)).sort((a,b)=>Number(/^pt-MZ$/i.test(b.lang))-Number(/^pt-MZ$/i.test(a.lang)))[0]
}
export function spoken(text){
 return text.replace(/\bPDF\b/g,'pê dê efe').replace(/\bIA\b/g,'inteligência artificial').replace(/÷/g,' a dividir por ').replace(/×/g,' vezes ').replace(/=/g,' é igual a ').replace(/Ω/g,' ohms').replace(/(\d)\s*V\b/g,'$1 volts').replace(/(\d)\s*A\b/g,'$1 amperes')
}
export function lips(word){
 const v=word.normalize('NFD').toLowerCase().match(/[aeiou]/)?.[0]
 return [v==='a'?.72:v?.length?.46:.22,v==='o'||v==='u'?.59:.04]
}

export function pace(text,speed=.97){
 return Math.max(.78,Math.min(1.12,Number(speed)||.97)-(/[0-9]|meticais|por cento/i.test(text)?.055:0))
}
export function segments(lines){
 return lines.flatMap(line=>line.length<115?[line]:line.split(/(?<=[.!?]) +/)).filter(Boolean)
}
export function presentation(gesture){
 let live=null,id=0
 const notify=(phase,detail={})=>{
  const label=document.querySelector('.name')
  if(label&&document.getElementById('teacher')?.dataset.state==='ready'&&phase!=='word')label.textContent=phase==='start'?'A falar':phase==='ready'?'A preparar voz':'Professor 3D'
  document.dispatchEvent(new CustomEvent('lm:tutor-voice',{detail:{id,phase,...detail}}))
 }
 function stop(reason='stop'){
  if(live){live=null;notify(reason)}
  gesture.silence()
 }
 function bind(u,channel){
  if(live)stop()
  const seq=++id;live=u
  u.rate=pace(u.text,document.getElementById('speed')?.value)
  const starts=u.onstart,word=u.onboundary
  notify('ready',{channel,rate:u.rate,lang:u.lang})
  let started=false,last=-1
  u.onstart=e=>{if(live!==u||seq!==id)return;started=true;notify('start',{channel});starts?.(e)}
  u.onboundary=e=>{
   if(!started||live!==u||seq!==id||!Number.isInteger(e.charIndex)||last===e.charIndex||e.charIndex<0||e.charIndex>=u.text.length)return
   last=e.charIndex;notify('word',{index:last,length:e.charLength||0});word?.(e)
  }
 }
 return {stop,bind}
}
