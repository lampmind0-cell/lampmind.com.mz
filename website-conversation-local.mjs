export const fieldNames={name:'nome',headline:'título',description:'descrição',contact:'contacto'};
const fields=Object.keys(fieldNames);
const clean=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n&&!/[<>\u0000-\u001f]/.test(s);
const limits={name:60,headline:100,description:350,contact:60};
const norm=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
export function validateAction(a){
 if(!a||Object.keys(a).sort().join('|')!=='field|type|value'||a.type!=='setField'||!fields.includes(a.field)||!clean(a.value,limits[a.field]))throw Error('Alteração inválida.');
 return {...a,value:a.value.trim()}
}
const initial={name:'',headline:'',description:'',contact:''};
export const defaultLimits=Object.freeze({initial:4,revisions:2,messages:8});
export function createConversation(adapter,{limits=defaultLimits}={}){
 if(!Number.isInteger(limits.initial)||limits.initial<1||limits.initial>4||!Number.isInteger(limits.revisions)||limits.revisions<0||limits.revisions>4||!Number.isInteger(limits.messages)||limits.messages<limits.initial||limits.messages>16)throw Error('Limite inválido.');
 const cap={...limits};let state={...initial,version:0},pending=null,initialUsed=0,revisionsUsed=0,messagesUsed=0,events=[],recovered=false,cursor=null;const skipped=new Set(),order=['name','description','headline','contact'];
 const remaining=()=>({initial:cap.initial-initialUsed,revisions:cap.revisions-revisionsUsed,messages:cap.messages-messagesUsed});
 const event=(label,field)=>{events.push({label,field,version:state.version});return events.at(-1)};
 const availableRevision=()=>revisionsUsed<cap.revisions;
 const limited=()=>({kind:'message',text:'Chegaste ao limite da prévia gratuita. Podes rever o resultado e pedir um orçamento. Nesta demonstração não há cobrança.'});
 const snapshot=()=>({...state}),nextField=()=>cursor!==null?order[cursor]:order.find(k=>!state[k]&&!skipped.has(k))||null;
 const prompt=()=>({name:'Como se chama o teu negócio?',description:'O que faz o teu negócio? Por exemplo, pizzas artesanais com entrega em Tete.',headline:'Que frase gostarias de destacar? Por exemplo, O sabor começa no forno.',contact:'Qual é o contacto público que queres mostrar?'}[nextField()]||'A prévia está pronta. Podes corrigir qualquer texto ou adicionar uma fotografia.');
 const propose=(action)=>{if(!availableRevision())return limited();pending={action:validateAction(action),version:state.version};return {kind:'confirm',text:'Queres alterar o '+fieldNames[pending.action.field]+' para «'+pending.action.value+'»?',action:{...pending.action}}};
 function applyAction(action,expectedVersion){const a=validateAction(action);if(expectedVersion!==state.version)throw Error('A prévia mudou. Confirma novamente.');if(adapter)adapter(a,expectedVersion);state={...state,[a.field]:a.value,version:state.version+1};event(({name:'Identidade actualizada',description:'Descrição apresentada',headline:'Título apresentado',contact:'Contacto apresentado'})[a.field],a.field);return snapshot()}
 function guidedField(){return recovered?null:nextField()}
 function finishField(k){skipped.delete(k);if(cursor!==null){cursor=cursor+1<order.length?cursor+1:null}}
 return {snapshot,prompt,remaining,guidedField,skipStage(){const k=guidedField();if(!k||k==='name')throw Error('Indica primeiro o nome do negócio.');const stage=k==='contact'?['contact']:['description','headline'];for(const f of stage)if(!state[f])skipped.add(f);cursor=null;return {kind:'message',text:prompt()}},back(){if(recovered)return false;const k=guidedField(),i=k?order.indexOf(k):order.length;if(i<=0)return false;cursor=i-1;return true},submitGuided(value){const k=guidedField();if(!k)throw Error('Revê esta resposta.');const v=validateAction({type:'setField',field:k,value}).value,prior=state[k];if(prior!==v){if(prior&&!availableRevision())return limited();if(!prior&&initialUsed>=cap.initial)return limited();applyAction({type:'setField',field:k,value:v},state.version);if(prior)revisionsUsed++;else initialUsed++;}finishField(k);return {kind:'message',text:prompt()}},hydrate(values={}){
  recovered=true;pending=null;cursor=null;skipped.clear();for(const k of fields)if(typeof values[k]==='string'&&values[k].trim())state[k]=values[k];else state[k]='';
  initialUsed=cap.initial;state.version++;return snapshot()
 },sync(values={}){pending=null;for(const k of fields)if(state[k]&&typeof values[k]==='string')state[k]=values[k];state.version++;return snapshot()},externalEdit(values={},label='Prévia editada'){
 if(!availableRevision())throw Error('Limite gratuito de alterações atingido.');revisionsUsed++;pending=null;for(const k of fields)if(state[k]&&typeof values[k]==='string')state[k]=values[k];state.version++;event(label,'external');return snapshot()
 },events:()=>events.map(e=>({...e})),consumeImage(){if(!availableRevision())return false;revisionsUsed++;pending=null;state.version++;event('Fotografia apresentada','image');return true},pending:()=>pending?{...pending,action:{...pending.action}}:null,propose,
  receive(raw,{correctionOnly=false}={}){
   if(messagesUsed>=cap.messages)return limited();messagesUsed++;if(!clean(raw,350))return {kind:'message',text:'Escreve uma mensagem curta, sem código.'};
   if(pending)return {kind:'confirm',text:'Confirma ou cancela a alteração pendente primeiro.',action:{...pending.action}};
   const s=raw.trim();const m=s.match(/^(?:(?:errei|enganei-me)(?:\s+no|\s+na)?\s+)?(?:o\s+|a\s+)?(nome|t[ií]tulo|descri[cç][aã]o|contacto)\s*[,.:]?\s*(?:(?:muda|altera|corrige|troca)(?:r)?\s+(?:o\s+|a\s+)?)?(?:para|por|é|e|:)\s+(.+)$/i)||s.match(/^(?:muda|altera|corrige|troca)(?:r)?\s+(?:o\s+|a\s+)?(nome|t[ií]tulo|descri[cç][aã]o|contacto)\s+(?:para|por)\s+(.+)$/i);
   if(m){const key={nome:'name',titulo:'headline',descricao:'description',contacto:'contact'}[norm(m[1])];try{return propose({type:'setField',field:key,value:m[2]})}catch{return {kind:'message',text:'Não consegui usar esse texto. Tenta uma alteração mais curta.'}}}
   if(/^(?:obrigad[oa]|ol[aá]|bom dia|boa tarde|boa noite|ok)[.!?]*$/i.test(s))return {kind:'message',text:correctionOnly?'Diz o texto que queres alterar ou edita directamente na prévia.':prompt()};
   if(/^(?:como|qual|porque|por que|posso|quero saber|quanto|ajuda|o que|gostaria|podes|pode)\b/i.test(s)||s.endsWith('?'))return {kind:'message',text:'Nesta prévia local não consigo interpretar essa pergunta. Podes editar os textos na prévia ou dizer, por exemplo, “muda o nome para Café Múcua”. '+prompt()};
   if(correctionOnly)return {kind:'message',text:'Indica directamente o campo e o novo texto. Exemplo: muda o título para Café Múcua. Também podes editar na prévia.'};const f=nextField();if(recovered)return {kind:'message',text:'O projecto foi recuperado sem alterar os dados. Para modificar, indica o campo, por exemplo “muda o nome para ...”, e confirma. Também podes editar na prévia.'};if(initialUsed>=cap.initial||!f)return {kind:'message',text:'Diz o que queres alterar, por exemplo “muda o título para Pizzas sempre frescas”.'};
   try{applyAction({type:'setField',field:f,value:s},state.version);initialUsed++;return {kind:'message',text:prompt()}}catch{return {kind:'message',text:'Revê o texto. '+prompt()}}
  },
  confirm({correctionOnly=false}={}){if(!pending)throw Error('Sem alteração pendente.');const p=pending;pending=null;if(!availableRevision())return limited();applyAction(p.action,p.version);revisionsUsed++;return {kind:'message',text:'Alteração aplicada. '+(correctionOnly?'Podes continuar a editar na prévia.':prompt())}},
  cancel({correctionOnly=false}={}){pending=null;return {kind:'message',text:'Alteração cancelada. '+(correctionOnly?'Podes continuar a editar na prévia.':prompt())}},
  requestPreview(){return state.name&&state.description?snapshot():null}
 }
}
export function checkImage(bytes,mime,size){
 if(!Number.isInteger(size)||size<12||size>4*1024*1024||bytes.length<12)throw Error('Escolhe uma imagem até 4 MB.');
 const b=bytes;const match=(mime==='image/png'&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))||(mime==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255)||(mime==='image/webp'&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP');
 if(!match)throw Error('Usa uma imagem JPG, PNG ou WebP válida.');
 return true
}
