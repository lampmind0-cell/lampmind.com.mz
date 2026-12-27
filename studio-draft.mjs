// Local, explicit draft persistence. No account, APIs, provider calls or secrets.
const prefix='lampmind:studio:draft:v1:';
const schemas={
 website:{name:100,summary:600,type:20,offer:1500,theme:20},
 chatbot:{name:80,greeting:400,knowledge:8000,instructions:6000}
};
const labels={name:"nome",summary:"descrição",type:"tipo",offer:"serviços ou recursos",theme:"paleta",greeting:"saudação",knowledge:"perguntas e respostas",instructions:"instruções"};
export function validateDraft(kind,data){
 const schema=Object.hasOwn(schemas,kind)&&schemas[kind];
 if(!schema||!data||typeof data!=='object'||Array.isArray(data))throw Error('Formato de projecto inválido.');
 const clean={};
 for(const [key,max] of Object.entries(schema)){
   if(typeof data[key]!=='string'||data[key].length>max)throw Error('O campo '+labels[key]+' é inválido ou demasiado longo.');
   clean[key]=data[key];
 }
 if(kind==='chatbot'){for(const [k,max] of Object.entries({language:8,greeting_en:400,greeting_fr:400,greeting_es:400})){if(!Object.hasOwn(data,k))continue;if(typeof data[k]!=='string'||data[k].length>max)throw Error('Campo de idioma ou saudação inválido.');if(k==='language'&&!['auto','pt','en','fr','es'].includes(data[k]))throw Error('Idioma inválido.');clean[k]=data[k];}}
 if(!clean.name.trim()||(kind==='website'&&!clean.summary.trim())||(kind==='chatbot'&&(clean.name.trim().length<2||!clean.greeting.trim())))throw Error('Preenche os campos obrigatórios.');
 if(kind==='website'&&(!['negocio','portfolio','educacao'].includes(clean.type)||!['azul','verde','violeta','terracota','bordeaux','editorial','corporativo','salvia','industrial'].includes(clean.theme)))throw Error('Tipo de website ou paleta inválidos.');
 return clean;
}
export function encodeDraft(kind,data){return JSON.stringify({format:'lampmind-studio-project',version:1,kind,data:validateDraft(kind,data)},null,2)}
export function decodeDraft(raw,kind){
 if(typeof raw!=='string'||raw.length>50000)throw Error('Ficheiro de projecto demasiado grande.');
 let doc;try{doc=JSON.parse(raw)}catch{throw Error('O ficheiro não contém JSON válido.')}
 if(!doc||doc.format!=='lampmind-studio-project'||doc.version!==1||doc.kind!==kind)throw Error('Este ficheiro não é compatível com este editor.');
 return validateDraft(kind,doc.data);
}
export function downloadDraft(kind,data){
 const url=URL.createObjectURL(new Blob([encodeDraft(kind,data)],{type:'application/json;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='lampmind-'+kind+'-projecto.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function bindDraft({kind,getData,apply,status,validate,allowExport=true}){
 const key=prefix+kind;
 const $=id=>document.getElementById(id);
 const report=(message)=>{status.textContent=message};
 let baseline=JSON.stringify(getData());const markBaseline=()=>{baseline=JSON.stringify(getData())};const isDirty=()=>baseline===null||JSON.stringify(getData())!==baseline;
 const verified=data=>{const d=validateDraft(kind,data);validate(d);return d;};
 const guard=fn=>async()=>{try{await fn()}catch(err){report(err.message||'Não foi possível concluir a operação.')}};
 const read=()=>{try{return localStorage.getItem(key)}catch{throw Error(allowExport?'O navegador não permite guardar projectos. Usa o ficheiro JSON.':'O navegador não permite guardar projectos. Prepara o pedido antes de sair.')}};
 const refresh=()=>{try{$('draft-load').disabled=$('draft-delete').disabled=!read()}catch{$('draft-load').disabled=$('draft-delete').disabled=true}};
 $('draft-save').addEventListener('click',guard(()=>{
  const d=verified(getData());
  if(read()&&!window.confirm('Substituir o projecto guardado neste navegador?'))return;
  try{localStorage.setItem(key,encodeDraft(kind,d))}catch{throw Error(allowExport?'Não foi possível guardar no navegador. Descarrega o JSON.':'Não foi possível guardar a prévia neste navegador. Prepara o pedido antes de sair.')}
  markBaseline();refresh();report('Projecto guardado apenas neste navegador.');
 }));
 $('draft-load').addEventListener('click',guard(()=>{
  const raw=read();if(!raw){refresh();throw Error('Não existe projecto guardado.')}
  const d=verified(decodeDraft(raw,kind));
  if(!window.confirm('Abrir o projecto guardado e substituir os campos actuais?'))return;
  apply(d);markBaseline();report('Projecto guardado restaurado.');
 }));
 $('draft-delete').addEventListener('click',guard(()=>{
  if(!window.confirm('Eliminar apenas a cópia guardada neste navegador? Os campos actuais ficam intactos.'))return;
  try{localStorage.removeItem(key)}catch{throw Error('Não foi possível eliminar a cópia.')}
  baseline=null;refresh();report('Cópia local eliminada. Os campos actuais não foram alterados.');
 }));
 if(allowExport)$('draft-export').addEventListener('click',guard(()=>{downloadDraft(kind,verified(getData()));report('Ficheiro de projecto preparado para descarga.');}));
 $('draft-import').addEventListener('change',guard(async()=>{
   const el=$('draft-import'),file=el.files[0];el.value='';if(!file)return;
   if(file.size>100000)throw Error('Ficheiro de projecto demasiado grande.');
   let raw;try{raw=await file.text()}catch{throw Error('Não foi possível abrir o ficheiro de projecto.')}
   const d=verified(decodeDraft(raw,kind));
   if(!window.confirm('Importar este projecto e substituir os campos actuais?'))return;
   apply(d);markBaseline();report('Projecto importado. Guarda-o no navegador se quiseres conservá-lo aqui.');
 }));
 refresh();return {markBaseline,isDirty};
}
