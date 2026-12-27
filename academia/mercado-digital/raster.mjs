import {load} from './human.mjs'
export function raster(canvas,m,buffers={}){
 const {meshes}=m,ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const img=buffers.img?.width===w&&buffers.img?.height===h?buffers.img:(buffers.img=ctx.createImageData(w,h)),out=img.data,z=buffers.z?.length===w*h?buffers.z:(buffers.z=new Float32Array(w*h));out.fill(0);z.fill(-Infinity)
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
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 let canvas,frame,buffers={},init
 self.onmessage=async({data})=>{
  try{
   if(data.type==='init'){
    canvas=data.canvas;init=load({market:data.market});frame=await init;self.postMessage({type:'ready'});return
   }
   if(data.type!=='frame')return
   if(!frame)frame=await init
   const {width,name,t,speech,id}=data,start=performance.now()
   if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*506/350)}
   const m=frame(name,t,speech);raster(canvas,m,buffers)
   self.postMessage({type:'frame',id,tip:m.tip,clip:m.clip,blink:m.blink,cost:performance.now()-start,mouth:speech?.values[0]||0})
  }catch(e){self.postMessage({type:'error',message:String(e?.message||e).slice(0,120)})}
 }
}
