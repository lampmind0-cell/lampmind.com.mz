import {lips} from './voice.mjs'

export function professor(canvas){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),light=document.getElementById('light')
 const room=document.querySelector('.room'),aim=document.getElementById('aim'),beam=document.getElementById('beam'),dot=document.getElementById('dot'),label=document.querySelector('.name')
 const classroom=document.getElementById('classroom'),market=document.body.classList.contains('market')
 let current='rest',raf=0,frames=0,tip,show=false,version=0,busy=false,visible=false,startedAt=0,last=0,maxCost=0,worker=null,frame=null,loading=false,failed=false,quality=0,slow=0,fast=0
 let raster,wake=0,deadline=0,active=null,speechStart=0,wordTime=0,shape=[0,0],lastWord=-1,source=null,job=null
 const buffers={}
 light.checked=true
 canvas.width=320;canvas.height=Math.round(320*506/350)
 canvas.dataset.state='waiting';label.textContent='Professor 3D'
 function onScreen(){return visible&&!document.hidden&&!classroom.hidden}
 function hideAim(){if(aim.style.display!=='none'){aim.hidden=true;aim.style.display='none'}}
 function target(){
  if(!onScreen()||!tip||!show){hideAim();return}
  const r=room.getBoundingClientRect(),c=canvas.getBoundingClientRect(),eq=(market&&document.querySelector('#chart .cue'))||document.getElementById('equation'),f=eq.getBoundingClientRect(),front=Number(eq.dataset.front)||0
  const x=c.left-r.left+(tip[0]+.332)*c.width/.991,y=c.top-r.top+(1.89-tip[1])*c.width/.991
  const tx=f.left-r.left-7+f.width*front,ty=f.top-r.top+f.height*(front?1:.56)
  aim.style.display='block';aim.hidden=false;aim.setAttribute('viewBox','0 0 '+r.width+' '+r.height)
  beam.setAttribute('d','M'+x+' '+y+(r.width<500?' L'+x+' '+ty:'')+' L'+(f.left-r.left-7)+' '+ty+' L'+tx+' '+ty)
  dot.setAttribute('cx',tx);dot.setAttribute('cy',ty)
 }
 function suspend(){clearTimeout(wake);wake=0;cancelAnimationFrame(raf);raf=0;hideAim()}
 function fail(message){
  if(failed)return
  clearTimeout(deadline);failed=true;busy=false;suspend();worker?.terminate();worker=null;active=null
  canvas.dataset.state='fallback';canvas.dataset.gesture='offline';canvas.dataset.reason=String(message).slice(0,120)
  canvas.setAttribute('aria-label','Imagem estática do professor; explicação em texto no quadro')
  label.textContent='Modo de leitura'
  canvas.hidden=true
  if(!room.querySelector('.still')){
   const cover=document.createElement('img')
   cover.src='./avatar-preview.webp';cover.className='still';cover.alt='Retrato do professor'
   canvas.after(cover)
  }
 }
 function schedule(){
  if(raf||busy||!onScreen()||failed)return
  raf=requestAnimationFrame(tick)
 }
 function init(){
  if(loading||worker||frame||failed||!onScreen())return
  loading=true;deadline=setTimeout(()=>fail('Tempo de preparação excedido'),15000);canvas.dataset.state='loading';label.textContent='A preparar o professor 3D'
  if(typeof Worker==='function'&&typeof canvas.transferControlToOffscreen==='function'){
   try{
    worker=new Worker(new URL('./raster.mjs',import.meta.url),{type:'module'})
    worker.onerror=()=>fail('Renderizador 3D indisponível')
    worker.onmessage=({data})=>{
     if(data.type==='error'){fail(data.message);return}
     if(data.type==='ready'){clearTimeout(deadline);loading=false;canvas.dataset.renderer='worker';schedule();return}
     if(data.type==='frame'){busy=false;receive(data);schedule()}
    }
    const offscreen=canvas.transferControlToOffscreen();worker.postMessage({type:'init',canvas:offscreen,market},[offscreen])
    return
   }catch(e){if(worker){fail(e.message);return}}
  }
  // Browser antigo sem OffscreenCanvas transferível: poses reais, limitadas para não ocupar cada frame da interface.
  canvas.dataset.renderer='limited'
  Promise.all([import("./human.mjs"),import("./raster.mjs")]).then(([human,draw])=>{raster=draw.raster;return human.load({market})}).then(f=>{clearTimeout(deadline);frame=f;loading=false;quality=2;schedule()}).catch(e=>fail(e.message))
 }
 function receive(m){
  clearTimeout(deadline)
  if(!job)return
  maxCost=maxCost?maxCost*.75+m.cost*.25:m.cost
  if(maxCost>58){slow++;fast=0;if(slow>=2){quality=Math.min(2,quality+1);slow=0}}
  else if(maxCost<26){fast++;slow=0;if(fast>=8){quality=Math.max(0,quality-1);fast=0}}
  else{fast=slow=0}
  if(m.id!==version||!onScreen())return
  if(canvas.dataset.state!=='ready'){canvas.dataset.state='ready';label.textContent='Professor 3D'}tip=m.tip;show=current==='point'&&job.t>.6
  Object.assign(canvas.dataset,{frames:++frames,cost:m.cost.toFixed(1),mouth:m.mouth,clip:m.clip,profile:quality+'',gesture:(job.t>=1&&!active)?current:'moving'})
  if(m.blink>.3)canvas.dataset.blink='true'
  target()
  if(job.t>=1&&!active)startedAt=-1
 }
 function tick(now){
  raf=0;if(!onScreen()||failed||busy||loading||startedAt===-1)return
  if(!worker&&!frame){init();return}
  if(!startedAt)startedAt=now
  const t=reduce.matches||(!worker)?1:Math.min(1,(now-startedAt)/1000)
  const interval=Math.max(light.checked?80:65,Math.min(280,maxCost*1.3),quality===2?180:quality===1?120:0)
  if((t<1||active)&&now-last<interval){
   if(!wake)wake=setTimeout(()=>{wake=0;schedule()},Math.max(1,interval-(now-last)-2))
   return
  }
  last=now
  const speech=active&&!reduce.matches&&worker?{narrated:active===true,time:(now-speechStart)/1000,values:shape.map(v=>v*Math.max(0,1-(now-wordTime)/270))}:null
  const width=worker?([light.checked?260:420,light.checked?222:350,light.checked?186:275][quality]):250
  job={type:'frame',id:version,width,name:current,t,speech};busy=true
  if(worker){deadline=setTimeout(()=>fail('Imagem indisponível'),4000);worker.postMessage(job);return}
  try{
   const a=performance.now();if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*506/350)}
   const m=frame(current,t,speech);raster(canvas,m,buffers);busy=false;receive({id:version,tip:m.tip,clip:m.clip,blink:m.blink,cost:performance.now()-a,mouth:0})
   startedAt=-1
  }catch(e){fail(e.message)}
 }
 function gesture(name){
  clearTimeout(wake);wake=0;current=name;version++;startedAt=last=0;show=false;hideAim();canvas.dataset.gesture='moving'
  init();schedule()
 }
 light.onchange=()=>{quality=slow=fast=0;gesture(current)}
 const observe=()=>{if(onScreen()){if(startedAt===-1&&active)startedAt=0;init();schedule();target()}else{suspend()}}
 if(typeof IntersectionObserver==='function')new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);observe()},{threshold:.01}).observe(room)
 else{visible=true}
 document.addEventListener('visibilitychange',observe)
 new ResizeObserver(()=>{if(onScreen())target()}).observe(room)
 gesture.narrating=on=>{
  if(on){
   if(reduce.matches||failed)return
   active=true;speechStart=performance.now();shape=[0,0]
   if(startedAt===-1)startedAt=0
   schedule()
  }else if(active===true){active=null;startedAt=-1;suspend()}
 }
 gesture.speech=u=>{
  source=u
  u.onstart=()=>{if(source!==u||reduce.matches)return;active=u;speechStart=performance.now();lastWord=-1;if(startedAt===-1)startedAt=0;schedule()}
  u.onboundary=e=>{
   if(active!==u||!Number.isInteger(e.charIndex)||e.charIndex===lastWord)return
   lastWord=e.charIndex;wordTime=performance.now();shape=lips(u.text.slice(lastWord).split(/\s/)[0]);canvas.dataset.words=String(1+Number(canvas.dataset.words||0))
  }
 }
 gesture.silence=()=>{source=null;if(!active)return;active=null;shape=[0,0];canvas.dataset.mouth='0';gesture(current==='point'?'point':'rest')}
 
 gesture.target=target;gesture.suspend=suspend
 gesture.resume=()=>{if(!classroom.hidden){visible=true;observe()}}
 return gesture
}
