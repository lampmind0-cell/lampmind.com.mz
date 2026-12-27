const rad=180/Math.PI
function local(n){
 const [x,y,z,w]=n.rotation||[0,0,0,1]
 return new DOMMatrix().translate(...(n.translation||[0,0,0])).rotateAxisAngle(x,y,z,2*rad*Math.acos(Math.max(-1,Math.min(1,w)))).scale(...(n.scale||[1,1,1]))
}
function align(m,end,v,t){
 const u=[end.m41-m.m41,end.m42-m.m42,end.m43-m.m43],a=u[1]*v[2]-u[2]*v[1],b=u[2]*v[0]-u[0]*v[2],c=u[0]*v[1]-u[1]*v[0]
 return new DOMMatrix().translate(m.m41,m.m42,m.m43).rotateAxisAngle(a,b,c,t*rad*Math.atan2(Math.hypot(a,b,c),u.reduce((r,x,i)=>r+x*v[i],0))).translate(-m.m41,-m.m42,-m.m43).multiply(m)
}
export async function load({market=false}={}){
 const b=await (await fetch('./Professor-Realista-MIT-Movel.glb')).arrayBuffer()
 if(b.byteLength!==4748248)throw Error('GLB')
 const len=new DataView(b).getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,len))),offset=len+28
 const view=i=>offset+(g.bufferViews[i].byteOffset||0)
 function data(i){
  const a=g.accessors[i],Type=({5126:Float32Array,5123:Uint16Array,5121:Uint8Array,5125:Uint32Array})[a.componentType]
  return new Type(b,view(a.bufferView)+(a.byteOffset||0),a.count*({VEC3:3,VEC4:4,VEC2:2,MAT4:16,SCALAR:1})[a.type])
 }
 const skin=g.skins[0],ib=data(skin.inverseBindMatrices),inv=skin.joints.map((n,i)=>new DOMMatrix(ib.slice(i*16,i*16+16)))
 const clips={}
 for(const a of g.animations)clips[a.name]=a.channels.map(({target,sampler})=>{
  const s=a.samplers[sampler],times=data(s.input),values=data(s.output),size=values.length/times.length
  return (nodes,t)=>{
   let j=Math.min(times.length-1,Math.round(t*30))
   while(j>0&&times[j]>t)j--
   while(j+1<times.length&&times[j+1]<=t)j++
   nodes[target.node][target.path]=values.subarray(size*j,size*(j+1))
  }
 })
 const textures=[]
 for(const m of g.materials){
  const im=g.images[g.textures[m.pbrMetallicRoughness.baseColorTexture.index].source],i=im.bufferView
  const img=await createImageBitmap(new Blob([new Uint8Array(b,view(i),g.bufferViews[i].byteLength)],{type:im.mimeType}))
  const size=textures.length?512:1024,textureCanvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):Object.assign(document.createElement('canvas'),{width:size,height:size}),ctx=textureCanvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,0,0,size,size);img.close()
  // The original LampMind mark is composited into the shirt texture at a verified upper-left-chest UV island.
  // It travels with the weighted clothing vertices and never floats on the screen.
  if(textures.length===1){
   try{
    const response=await fetch(new URL('./marca.png',import.meta.url));if(!response.ok)throw Error('logo')
    const badge=await createImageBitmap(await response.blob()),cx=.585*size,cy=.519*size,rx=.023*size,ry=.022*size
    ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.clip();ctx.drawImage(badge,cx-rx,cy-ry,rx*2,ry*2);ctx.restore();badge.close()
   }catch{/* Preserve the coat and lesson if the mark fails to decode. */}
  }
  const pixels=ctx.getImageData(0,0,size,size).data
  const factor=m.pbrMetallicRoughness.baseColorFactor
  if(factor)for(let k=0;k<3;k++){
   const lut=Uint8ClampedArray.from({length:256},(_,v)=>{
    const x=v/255,f=(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)*factor[k]
    return 255*(f<=.0031308?12.92*f:1.055*f**(1/2.4)-.055)
   })
   for(let j=k;j<pixels.length;j+=4)pixels[j]=lut[pixels[j]]
  }
  textures.push({size,pixels})
 }
 const meshes=g.meshes.map((m,i)=>{
  const p=m.primitives[0],a=p.attributes
  return {base:data(a.POSITION),norm:data(a.NORMAL),uv:data(a.TEXCOORD_0),idx:data(p.indices),joints:data(a.JOINTS_0),weights:data(a.WEIGHTS_0),tex:textures[p.material],lips:i?null:[24,31].map(k=>data(p.targets[k].POSITION)),eyes:i?null:[8,9].map(k=>data(p.targets[k].POSITION))}
 })
 let prev=null,origin=null
 return function frame(name,time,speech=null){
  const clip=speech&&!speech.narrated?'Talk':({welcome:market?'Idle':'Wave',ask:'Think',explain:'Talk',point:'Idle',rest:'Idle'})[name]
  const nodes=g.nodes.map(n=>({...n})),world=[]
  for(const sample of clips[clip])sample(nodes,speech?speech.time%35:time*(name==='ask'?2.5:1.45))
  if(time===0)origin=prev
  const t=Math.min(1,time*2.4),mix=t*t*(3-2*t)
  if(origin&&mix<1)for(let i=0;i<80;i++)for(const k of ['translation','rotation','scale']){
   const a=origin[i][k],v=nodes[i][k],sign=k==='rotation'&&a.reduce((r,x,j)=>r+x*v[j],0)<0?-1:1
   const q=Array.from(v,(x,j)=>a[j]*(1-mix)+x*mix*sign)
   nodes[i][k]=k==='rotation'?q.map(x=>x/Math.hypot(...q)):q
  }
  prev=nodes
  const point=name==='point'?mix*(speech?.narrated ? .92+.08*Math.cos(speech.time*1.8):1):0
  function walk(i,parent){
   let m=parent.multiply(local(nodes[i]))
   if(point){
    if(i===36)m=new DOMMatrix().translate(m.m41,m.m42,m.m43).rotate(0,point*37,0).translate(-m.m41,-m.m42,-m.m43).multiply(m)
    for(const [joint,child,direction] of [[54,53,[.36,-.34,.88]],[53,52,[.46,.74,.46]],[52,37,[1,.18,.2]]])if(i===joint)m=align(m,m.multiply(local(nodes[child])),direction,point)
   }
   world[i]=m
   for(const j of nodes[i].children||[])walk(j,m)
  }
  walk(89,new DOMMatrix())
  const mats=skin.joints.map((j,i)=>world[j].multiply(inv[i]).toFloat32Array())
  const blink=Math.max(0,1-Math.abs((speech?speech.time%3.9:time)-.55)*10)
  for(const m of meshes){
   const {base,norm,weights,joints,eyes}=m
   const p=m.p??=new Float32Array(base.length),light=m.light??=new Float32Array(base.length/3)
   p.fill(0);light.fill(0)
   for(let i=0,v=0;i<p.length;i+=3,v++){
    let x=base[i],y=base[i+1],z=base[i+2]
    if(m.lips&&speech)for(let j=0;j<2;j++){
     const e=m.lips[j],w=speech.values[j]
     x+=w*e[i];y+=w*e[i+1];z+=w*e[i+2]
    }
    if(eyes&&blink)for(const e of eyes){x+=blink*e[i];y+=blink*e[i+1];z+=blink*e[i+2]}
    const nx=norm[i],ny=norm[i+1],nz=norm[i+2]
    for(let j=v*4;j<v*4+4;j++){
     const w=weights[j];if(!w)continue
     const a=mats[joints[j]]
     for(let k=0;k<3;k++){
      p[i+k]+=w*(a[k]*x+a[4+k]*y+a[8+k]*z+a[12+k])
      light[v]+=w*(a[k]*nx+a[4+k]*ny+a[8+k]*nz)*(k===0?-.45:k===1?.57:.68)
     }
    }
    light[v]=.81+.38*Math.max(0,light[v])
   }
  }
  return {meshes,clip,blink,tip:[world[37].m41,world[37].m42]}
 }
}

