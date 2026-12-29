// Exclusive manual Website quote preparation. No preview, model, AI, storage,
// remote request, payment, automatic email, customer receipt or uploaded data.
const emailTo='lampmind0@gmail.com';
const TYPES=['Institucional','Loja online','Restaurante','Reservas ou marcações','Portefólio','Outro','Ainda não sei'];
const STEPS=Object.freeze([
 {title:'Que tipo de website precisas?',fields:[{key:'type',label:'Tipo de website',kind:'select',options:TYPES,required:true},{key:'other',label:'Outro tipo (opcional)',kind:'text',max:100,placeholder:'Ex.: portal para uma associação',show:d=>d.type==='Outro'}]},
 {title:'Conta-nos sobre o teu negócio',fields:[{key:'business',label:'Que actividade desenvolves?',kind:'text',max:150,required:true,placeholder:'Ex.: venda de produtos, serviços ou formação'},{key:'company',label:'Nome do negócio (opcional)',kind:'text',max:100,placeholder:'Ex.: Loja Zambeze'}]},
 {title:'O que queres que o website faça?',fields:[{key:'goal',label:'Qual é o principal objectivo?',kind:'textarea',max:700,required:true,placeholder:'Ex.: apresentar o negócio, conseguir clientes ou receber pedidos'},{key:'features',label:'Que funções são necessárias?',kind:'textarea',max:700,required:true,placeholder:'Ex.: catálogo, formulário de contacto, reservas ou área de gestão'},{key:'pages',label:'Que páginas desejas? (opcional)',kind:'text',max:150,placeholder:'Ex.: início, serviços e contactos'}]},
 {title:'Preferências, prazo e orçamento',fields:[{key:'style',label:'Estilo ou referências públicas (opcional)',kind:'textarea',max:500,placeholder:'Ex.: cores da empresa, ligação pública de um website que gostas'},{key:'deadline',label:'Quando gostarias de ter o website? (opcional)',kind:'text',max:100,placeholder:'Ex.: dentro de três semanas'},{key:'budget',label:'Orçamento aproximado (opcional)',kind:'text',max:100,placeholder:'Ex.: 5 000 MT ou por definir'}]},
 {title:'Como podemos contactar-te?',fields:[{key:'name',label:'O teu nome',kind:'text',max:100,required:true,placeholder:'Nome'},{key:'email',label:'E-mail para contacto',kind:'email',max:254,required:true,placeholder:'Ex.: nome@empresa.com'},{key:'phone',label:'Telefone ou WhatsApp (opcional)',kind:'tel',max:40,placeholder:'Ex.: +258 8…'}]}
]);
const cleaned=v=>typeof v==='string'?v.trim():'';
const fields=(step,d)=>step.fields.filter(x=>!x.show||x.show(d));
function valid(field,d){const value=cleaned(d[field.key]);if(!value)return !field.required;if(value.length>(field.max||150)||/[\x00-\x08\x0b-\x1f\x7f]/.test(value))return false;if(field.kind==='select')return field.options.includes(value);if(field.kind==='email')return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);if(field.kind==='tel')return /^[+]?[0-9 ()-]+$/.test(value)&&value.replace(/[^0-9]/g,'').length>=7&&value.replace(/[^0-9]/g,'').length<=15;return true}
export function createManualBrief(){
 let d={},step=0,editing=false;
 return {
  step:()=>step,total:()=>STEPS.length+1,values:()=>({...d}),definition:()=>STEPS[step]||null,fields:()=>STEPS[step]?fields(STEPS[step],d):[],
  set(key,value){const field=STEPS.flatMap(x=>x.fields).find(x=>x.key===key);if(!field||typeof value!=='string')return false;d[key]=value;if(key==='type'&&value!=='Outro')delete d.other;return true},
  next(){if(step>=STEPS.length)return false;const invalid=fields(STEPS[step],d).find(f=>!valid(f,d));if(invalid)return invalid.key;if(editing){editing=false;step=STEPS.length}else step++;return true},
  back(){if(!step)return false;if(editing){editing=false;step=STEPS.length}else step--;return true},
  edit(index){if(step!==STEPS.length||!Number.isInteger(index)||index<0||index>=STEPS.length)return false;step=index;editing=true;return true},
  editing:()=>editing,review(){return STEPS.map((s,i)=>({title:s.title,index:i,fields:fields(s,d).map(f=>({label:f.label,value:cleaned(d[f.key])||'Não indicado'}))}))},
  ready:()=>step===STEPS.length&&STEPS.every(s=>fields(s,d).every(f=>valid(f,d))),
  reset(){d={};step=0;editing=false}
 }
}
export function summaryText(state){
 if(!state.ready())throw Error('Revê os dados obrigatórios.');
 const lines=['LampMind · Pedido de orçamento de website à medida','Projecto por encomenda. Não constitui uma encomenda confirmada; preço e prazo individuais. Nenhum pagamento efectuado. O trabalho começa após aceitação da proposta e confirmação do pagamento integral ou de uma entrada de 50%, conforme acordado.',''];
 for(const s of state.review()){lines.push(s.title);for(const f of s.fields)lines.push(f.label+': '+f.value);lines.push('')}
 return lines.join('\n')
}
const el=(p,tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;p.append(n);return n};
const button=(p,label,run,primary=false)=>{const b=el(p,'button',label,primary?'primary':'');b.type='button';b.onclick=run;return b};
function download(text){const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));try{const a=document.createElement('a');a.href=url;a.download='pedido-website-a-medida.txt';a.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}}
export function mountManualBrief(app,{save=download}={}){
 const state=createManualBrief();
 function draw(){
  app.replaceChildren();const index=state.step(),total=state.total();el(app,'p','Etapa '+(index+1)+' de '+total,'step-count');const progress=el(app,'progress');progress.max=total;progress.value=index+1;progress.setAttribute('aria-label','Progresso do pedido');
  const def=state.definition();const heading=el(app,'h2',def?def.title:'Revê o teu pedido','question-title');heading.tabIndex=-1;
  if(def){
   const form=el(app,'form');form.autocomplete='off';const nodes=new Map();
   for(const field of state.fields()){
    const label=el(form,'label',field.label,'field');let control;
    if(field.kind==='select'){control=el(label,'select');const empty=el(control,'option','Selecciona uma opção');empty.value='';for(const v of field.options){const option=el(control,'option',v);option.value=v}}
    else{control=el(label,field.kind==='textarea'?'textarea':'input');if(field.kind!=='textarea')control.type=field.kind;control.maxLength=field.max;control.placeholder=field.placeholder||''}
    control.id='manual-'+field.key;control.value=state.values()[field.key]||'';control.required=!!field.required;nodes.set(field.key,control);
    control.addEventListener('input',()=>{state.set(field.key,control.value);control.setCustomValidity('')});
    if(field.key==='type')control.addEventListener('change',()=>{state.set(field.key,control.value);draw();document.getElementById('manual-type')?.focus()});
   }
   if(index===4)el(form,'p','O contacto só segue para a LampMind se enviares pessoalmente o resumo por e-mail.','quiet');
   const error=el(form,'p','','error');error.setAttribute('role','alert');const bar=el(form,'div','','controls');if(index)button(bar,'← Voltar',()=>{state.back();draw()});else el(bar,'span');
   const next=button(bar,state.editing()?'Guardar correcção':'Seguinte →',()=>{},true);next.type='submit';
   form.addEventListener('submit',e=>{e.preventDefault();const step=state.next();if(step===true){draw();return}error.textContent='Revê o campo indicado antes de continuar.';const input=nodes.get(step);if(input){input.setCustomValidity('Preenche este campo correctamente.');input.reportValidity();input.focus()}});
  }else{
   el(app,'p','Confirma as informações. Podes corrigir qualquer etapa antes de descarregar o resumo.','quiet');
   for(const group of state.review()){const box=el(app,'section','','review-block'),top=el(box,'div','','review-title');el(top,'h3',group.title);button(top,'Corrigir',()=>{state.edit(group.index);draw()});const list=el(box,'dl');for(const f of group.fields){el(list,'dt',f.label);el(list,'dd',f.value)}}
   const box=el(app,'section','','contact-box');el(box,'strong','Enviar manualmente à LampMind');el(box,'p','Descarrega o resumo e anexa-o ao teu e-mail para '+emailTo+'. O pedido não é enviado nem recebido por esta página. A LampMind confirma o contacto e analisa a proposta individual.');
   const status=el(box,'p','','status');status.setAttribute('role','status');
   const b=button(box,'Descarregar resumo',()=>{try{save(summaryText(state));status.textContent='Resumo preparado. Anexa-o ao e-mail para enviar o pedido. Ainda não foi enviado.'}catch{status.textContent='Não foi possível descarregar o resumo. Tenta de novo ou escreve o pedido no e-mail.'}},true);b.disabled=!state.ready();
   const link=el(box,'a','Abrir e-mail profissional','mail-link');link.href='mailto:'+emailTo+'?subject=Pedido%20de%20or%C3%A7amento%20website%20%C3%A0%20medida';
   const bar=el(app,'div','','controls');button(bar,'← Voltar',()=>{state.back();draw()});button(bar,'Limpar pedido',()=>{if(window.confirm('Limpar as informações deste pedido local?')){state.reset();draw()}});
  }
  heading.focus()
 }
 draw();
 return {state,redraw:draw,clear(){state.reset();draw()}}
}
if(typeof document!=='undefined'){
 const app=document.getElementById('manual-app');if(app){const mounted=mountManualBrief(app);window.addEventListener('pageshow',e=>{if(e.persisted)mounted.clear()})}
}
