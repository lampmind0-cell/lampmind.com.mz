window.LMControl=(root,client,valid)=>{
 const el=(tag,parent,text='')=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 let busy=false,data,selection='',dirty=false
 const btn=(p,label,fn)=>{const b=el('button',p,label);b.type='button';b.onclick=()=>{if(valid()&&!busy)fn()};return b}
 const act={save:'Rascunho guardado',publish:'Configuração interna guardada',discard:'Rascunho eliminado',restore:'Versão anterior em rascunho'}
 const validText=(v,max)=>typeof v==='string'&&v.length<=max
 const key=v=>typeof v==='string'&&/^[a-z][a-z0-9_-]{0,79}$/.test(v)
 const config=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')==='active,description,title'&&typeof v.active==='boolean'&&validText(v.title,100)&&validText(v.description,600)
 function validData(d){
  if(!Array.isArray(d?.items)||d.items.length<1||d.items.length>100||!Array.isArray(d.history)||d.history.length>20)return false
  const keys=new Set();for(const i of d.items){if(!key(i?.k)||keys.has(i.k)||!validText(i.label,140)||!Number.isSafeInteger(i.rev)||i.rev<0||typeof i.active!=='boolean'||!validText(i.title,100)||!validText(i.description,600)||i.parent!==null&&!key(i.parent)||i.draft!==null&&!config(i.draft)||i.previous!==null&&!config(i.previous))return false;keys.add(i.k)}
  if(!keys.has('platform')||d.items.some(i=>i.parent!==null&&!keys.has(i.parent)))return false
  return d.history.every(h=>keys.has(h.k)&&Object.hasOwn(act,h.op)&&Number.isSafeInteger(h.rev)&&h.rev>0&&Number.isFinite(Date.parse(h.at_time)))
 }
 const status=el('p',root,'A consultar…');status.role='status'
 const body=el('div',root)
 async function run(op='list',item,payload){
  if(!valid()||busy)return
  busy=true;body.inert=true;status.textContent='A consultar…'
  try{
   const r=await client.rpc('lm_platform_control',{op,target:item?.k??null,expected:item?.rev??null,payload:payload??null})
   if(!valid()||!root.isConnected)return
   if(r.error||!validData(r.data))throw Error()
   data=r.data;dirty=false;status.textContent=act[op]||'Configuração interna · Sem efeito no site, pagamentos ou serviços'
   draw(op==='publish'?null:item?.k)
  }catch{
   if(valid()){body.replaceChildren();status.textContent='Não foi possível confirmar o estado. Actualiza a consulta ou volta a entrar.';btn(body,'Actualizar consulta',()=>run())}
  }finally{busy=false;body.inert=false}
 }
 const group=i=>i.parent|| (i.k.startsWith('product-')?'products':'general')
 const label=(i,v)=>i.k==='platform'?(v?'Funcionamento normal':'Em manutenção'):(v?'Permitido':'Suspenso')
 function draw(key){
  body.replaceChildren()
  const items=data.items,find=k=>items.find(i=>i.k===k)
  const i=find(key)
  if(!i){
   const main=find('platform')
   el('h3',body,'Configuração registada: '+label(main,main.active))
   el('p',body,'As alterações ficam guardadas e auditadas nesta área. Nenhum controlo está ligado ao site ou ao checkout; não alteram a disponibilidade pública.')
   const filters=el('div',body);filters.className='ctrlBar'
   for(const [g,name] of Object.entries({general:'Áreas',website:'Websites',chatbot:'Chatbots',document:'Documentos',products:'Produtos'})){
    const b=btn(filters,name,()=>{selection=g;draw();body.querySelector('[aria-pressed=true]').focus()})
    b.setAttribute('aria-pressed',String(g===(selection||'general')))
   }
   const list=el('div',body);list.className='ctrlList'
   for(const o of items.filter(o=>group(o)===(selection||'general')).sort((a,b)=>Number(b.k==='platform')-Number(a.k==='platform'))){
    const b=btn(list,o.label,()=>draw(o.k));b.dataset.item=o.k
    const override=o.k!=='platform'&&(!main.active||(o.parent&&!find(o.parent).active))
    el('small',b,(override?'Suspenso pela área':label(o,o.active))+(o.draft?' · Rascunho':''))
   }
   const hist=el('details',body);el('summary',hist,'Últimas alterações')
   for(const h of data.history)el('p',hist,find(h.k).label+' · '+act[h.op]+' · '+new Date(h.at_time).toLocaleString('pt-MZ'))
   if(!data.history.length)el('p',hist,'Sem alterações registadas.')
   return
  }
  const back=()=>{if(!dirty||confirm('Sair sem guardar as alterações?')){dirty=false;draw();body.querySelector('[data-item="'+key+'"]')?.focus()}}
  btn(body,'Voltar à lista',back)
  const h=el('h3',body,i.label);h.tabIndex=-1;h.focus()
  el('p',body,'Estado interno guardado · '+label(i,i.active))
  const v=i.draft||i
  const l=el('label',body,i.k==='platform'?'Configuração pretendida: novas operações na plataforma':'Configuração pretendida: novas operações')
  const check=el('input',l);check.type='checkbox';check.checked=v.active
  const field=(name,tag,value,max)=>{const f=el(tag,el('label',body,name));f.value=value;f.maxLength=max;return f}
  const title=field('Título opcional','input',v.title,100),desc=field('Descrição opcional','textarea',v.description,600)
  const box=el('article',body);box.className='panel'
  const buttons=el('div',body);buttons.className='ctrlBar'
  const value=()=>({active:check.checked,title:title.value.trim(),description:desc.value.trim()})
  function preview(){
   const a=value();box.replaceChildren();el('small',box,'Prévia · '+label(i,a.active));el('h3',box,a.title||i.label);el('p',box,a.description)
   buttons.replaceChildren()
   btn(buttons,'Guardar rascunho',()=>run('save',i,a))
   if(!dirty&&i.draft){
    btn(buttons,'Guardar configuração interna',()=>{if(confirm(i.label+' · '+label(i,a.active)+' — confirmar o registo interno, sem efeito público?'))run('publish',i,i.draft)})
    btn(buttons,'Eliminar rascunho',()=>{if(confirm('Eliminar este rascunho?'))run('discard',i)})
   }
   if(!dirty&&!i.draft&&i.previous)btn(buttons,'Recuperar versão anterior',()=>run('restore',i))
   btn(buttons,'Cancelar',back)
  }
  for(const n of [check,title,desc])n.oninput=()=>{dirty=true;preview()}
  preview()
 }
 run()
}
