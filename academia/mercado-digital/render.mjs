import {lips} from './voice.mjs'
import {load} from './human.mjs'
// Rasterização ortográfica com profundidade por pixel. Não requer GPU dedicada.
function render(canvas,m){
 const {meshes}=m,ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const img=ctx.createImageData(w,h),out=img.data,z=new Float32Array(w*h).fill(-Infinity)
 for(const {p,idx:tri,tex:{size,pixels},uv,light} of meshes){
 for(let i=0;i<p.length;i+=3){p[i]=(p[i]+.332)*w/.991;p[i+1]=(1.89-p[i+1])*w/.991}
 for(let t=0;t<tri.length;t+=3){
  const a=tri[t]*3,b=tri[t+1]*3,d=tri[t+2]*3
  const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],dx=p[d],dy=p[d+1]
  const det=(by-dy)*(ax-dx)+(dx-bx)*(ay-dy)
  if(Math.abs(det)<.005)continue
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,dx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,dx)))
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,dy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,dy)))
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=((by-dy)*(x-dx)+(dx-bx)*(y-dy))/det
   const v=((dy-ay)*(x-dx)+(ax-dx)*(y-dy))/det,s=1-u-v
   if(u<-.00001||v<-.00001||s<-.00001)continue
   const dep=u*p[a+2]+v*p[b+2]+s*p[d+2],o=y*w+x
   if(dep<z[o])continue
   z[o]=dep
   const A=tri[t],B=tri[t+1],C=tri[t+2],L=u*light[A]+v*light[B]+s*light[C]
   const X=(size*(u*uv[2*A]+v*uv[2*B]+s*uv[2*C]))&(size-1),Y=(size*(u*uv[2*A+1]+v*uv[2*B+1]+s*uv[2*C+1]))&(size-1)
   for(let k=0;k<3;k++)out[o*4+k]=pixels[(Y*size+X)*4+k]*L
   out[o*4+3]=255
  }
 }
 }
 ctx.putImageData(img,0,0)
}

export function professor(canvas){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),light=document.getElementById('light')
 const room=document.querySelector('.room'),aim=document.getElementById('aim'),beam=document.getElementById('beam'),dot=document.getElementById('dot')
 let current,raf,frames=0,tip,show=false,version=0
 light.checked=matchMedia('(max-width:640px)').matches||navigator.hardwareConcurrency<=4
 function target(){
  if(!tip||!show){aim.hidden=true;aim.style.display='none';return}
  const r=room.getBoundingClientRect(),c=canvas.getBoundingClientRect(),f=document.getElementById('equation').getBoundingClientRect()
  const x=c.left-r.left+(tip[0]+.332)*c.width/.991,y=c.top-r.top+(1.89-tip[1])*c.width/.991
  const tx=f.left-r.left-7+f.width*(Number(document.getElementById("equation").dataset.front)||0),ty=f.top-r.top+f.height*(Number(document.getElementById("equation").dataset.front)?1:.56)
  aim.style.display='block';aim.setAttribute('viewBox','0 0 '+r.width+' '+r.height)
  beam.setAttribute('d','M'+x+' '+y+(r.width<500?' L'+x+' '+ty:'')+' L'+(f.left-r.left-7)+' '+ty+' L'+tx+' '+ty)
  dot.setAttribute('cx',tx);dot.setAttribute('cy',ty)
 }

 let active=null,started=0,wordTime=0,shape=[0,0],lastWord=-1,source=null
 const ready=load().catch(()=>null)
 function gesture(name){
  current=name
  const token=++version
  cancelAnimationFrame(raf);show=false;target();canvas.dataset.gesture='moving'
  canvas.width=light.checked?320:490;canvas.height=Math.round(canvas.width*506/350)
  ready.then(frame=>{
   if(token!==version)return
   let start,last=-200
   function tick(now){
    if(token!==version)return
    start??=now
    const t=reduce.matches?1:Math.min(1,(now-start)/1000)
    if((active||t<1)&&now-last<(light.checked?95:54)){raf=requestAnimationFrame(tick);return}
    last=now
    try{
     const a=performance.now(),speech=active&&!reduce.matches?{time:(now-started)/1000,values:shape.map(v=>v*Math.max(0,1-(now-wordTime)/270))}:null
     const m=frame(name,t,speech)
     render(canvas,m);tip=m.tip;show=name==='point'&&t>.6;target()
     Object.assign(canvas.dataset,{frames:++frames,cost:(performance.now()-a).toFixed(1),mouth:speech?.values[0]||0,clip:m.clip})
     if(m.blink>.3)canvas.dataset.blink='true'
     if(t<1||speech)raf=requestAnimationFrame(tick)
     else canvas.dataset.gesture=name
    }catch(e){
     canvas.dataset.gesture='offline';canvas.dataset.reason=e.message
     canvas.style.visibility='hidden';document.querySelector('.name').textContent='Aula em texto'
    }
   }
   raf=requestAnimationFrame(tick)
  })
 }
 light.onchange=()=>gesture(current||'rest')
 new ResizeObserver(target).observe(room)
 gesture.speech=u=>{
  source=u
  u.onstart=()=>{
   if(source!==u||reduce.matches)return
   active=u;started=performance.now();lastWord=-1;gesture(current||'explain')
  }
  u.onboundary=e=>{
   if(active!==u||!Number.isInteger(e.charIndex)||e.charIndex===lastWord)return
   lastWord=e.charIndex;wordTime=performance.now()
   shape=lips(u.text.slice(lastWord).split(/\s/)[0])
   canvas.dataset.words=String(1+Number(canvas.dataset.words||0))
  }
 }
 gesture.silence=()=>{
  source=null
  if(!active)return
  active=null;shape=[0,0];canvas.dataset.mouth='0';gesture(current==='point'?'point':'rest')
 };gesture.target=target
 return gesture
}
