import {themes} from './website-generator.mjs';
import {validateDraft} from './studio-draft.mjs';
const MAX_IMAGE=350000, MAX_JSON=1800000;
export const layouts=Object.freeze({split:'Imagem e texto lado a lado',editorial:'Editorial · imagem em destaque',centered:'Mensagem central · composição em lista'});
const text=(v,n)=>{if(typeof v!=='string'||v.length>n)throw Error('Texto inválido ou demasiado longo.');return v};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const strict=(obj,keys)=>{if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.keys(obj).some(k=>!keys.includes(k)))throw Error('Campo não permitido no projecto.');return obj};
export function imageData(v){
 if(v==='')return '';
 if(typeof v!=='string'||v.length>MAX_IMAGE)throw Error('Imagem demasiado grande (máximo 250 KB).');
 const match=v.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);if(!match)throw Error('Usa uma imagem PNG, JPG ou WebP local.');
 let bytes;try{bytes=atob(match[2])}catch{throw Error('Imagem inválida.')}
 const mime=match[1],ok=mime==='png'?bytes.startsWith('\x89PNG\r\n\x1a\n'):mime==='jpeg'?bytes.startsWith('\xff\xd8\xff'):bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP';
 if(!ok||bytes.length>250000)throw Error('Formato ou tamanho de imagem inválido.');return v;
}
function short(v,max){return Array.from(String(v??'').trim()).slice(0,max).join('')}
export const variants=Object.freeze({default:'Automático',steps:'Etapas numeradas',list:'Lista editorial',gallery:'Galeria de imagens',band:'Faixa de destaque'});
export const surfaces=Object.freeze({default:'Automático',paper:'Branco',soft:'Suave',dark:'Escuro'});
const names={negocio:'Serviços',portfolio:'Projectos',educacao:'Recursos'};
export function parseCards(body){const all=String(body??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),extra=all.slice(12);const cards=all.slice(0,12).map(line=>{const chunks=line.match(/^([^|:]+)\s*(?:\||:)\s*(.*)$/);const title=chunks?chunks[1].trim():line;const details=chunks?chunks[2].trim():'';return {title:short(title,160),body:(title.length>160?title.slice(160)+(details?' '+details:''):details).slice(0,1500),image:'',alt:''}});if(extra.length)cards[11].body=[cards[11].body,...extra].filter(Boolean).join('\n');return cards}
export const cardCurrencies=Object.freeze({MZN:'MT',USD:'USD',EUR:'EUR',ZAR:'ZAR',GBP:'GBP',AOA:'AOA',BRL:'BRL',INR:'INR'});
// Optional, exact decimal content. This never creates a checkout price or payment.
export function normalizeCardPrice(amount,currency='MZN'){
 if(typeof amount!=='string')throw Error('Indica um preço válido.');
 const value=amount.trim().replace(',','.');
 if(value==='')return undefined;
 if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(value)||!Object.hasOwn(cardCurrencies,currency))throw Error('Indica um preço de 0 a 999 999 999,99 e escolhe a moeda.');
 const [whole,fraction='']=value.split('.');
 return {amount:String(Number(whole))+'.'+fraction.padEnd(2,'0'),currency};
}
export function formatCardPrice(price){
 if(!price)return '';
 const val=normalizeCardPrice(price.amount,price.currency);
 if(!val)return '';
 const whole=val.amount.split('.')[0].replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f');
 const fraction=val.amount.split('.')[1];
 return whole+(fraction==='00'?'':','+fraction)+' '+cardCurrencies[val.currency];
}
export function cardLines(cards){return (cards||[]).map(c=>c.title+(c.body?' | '+c.body.replace(/\r?\n/g,' '):'')).join('\n')}
function defaultNav(s){return s.kind==='hero'?'Início':s.kind==='cards'?'Explorar':short(s.title||'Secção',26)}
// v1/v2 imports keep text and images, migrating old newline-list cards into structured entries.
export const makeProject=d=>{const b=validateDraft('website',d), headline=typeof d.headline==='string'?text(d.headline,120).trim():'',modern=Object.hasOwn(d,'layout'),about=modern?text(d.about??'',1500):b.summary,cards=parseCards(b.offer),target=about.trim()?'sobre':cards.length?'oferta':'';return validateProject({
 brand:b.name,theme:b.theme,type:b.type,layout:Object.hasOwn(layouts,d.layout)?d.layout:'split',logo:'',sections:[
 {id:'inicio',kind:'hero',title:headline||b.name,navLabel:'Início',body:b.summary,image:'',alt:'',cta:target?'Saber mais':'',target,cards:[]},
 ...(about.trim()?[{id:'sobre',kind:'text',title:'Sobre',navLabel:'Sobre',body:about,image:'',alt:'',cta:'',target:'',cards:[]}]:[]),
 ...(cards.length?[{id:'oferta',kind:'cards',title:names[b.type],navLabel:names[b.type],body:'',image:'',alt:'',cta:'',target:'',cards}]:[])
 ]})};
function migrateV2(p){if(!p||!Array.isArray(p.sections))throw Error('Projecto visual inválido.');return validateProject({brand:p.brand,theme:p.theme,type:p.type,layout:['editorial','bordeaux'].includes(p.theme)?'editorial':'split',logo:p.logo,sections:p.sections.map(s=>({id:s.id,kind:s.kind,title:s.title,navLabel:defaultNav(s),body:s.kind==='cards'?'':s.body,image:s.image,alt:s.alt,cta:s.cta,target:s.target,cards:s.kind==='cards'?parseCards(s.body):[]}))})}
export function validateProject(p){
 // Existing gallery modules and v2 clients may pass the original shape; explicit v3 import is strict.
 if(p&&typeof p==='object'&&!Object.hasOwn(p,'layout'))return migrateV2(p);
 strict(p,['brand','theme','type','layout','logo','sections']);
 if(!Object.hasOwn(themes,p.theme)||!Object.hasOwn(layouts,p.layout)||!Object.hasOwn(names,p.type)||!Array.isArray(p.sections)||p.sections.length<1||p.sections.length>12)throw Error('Projecto visual inválido.');
 const brand=text(p.brand,100);if(!brand.trim())throw Error('Indica a marca.');
 const ids=new Set();const sections=p.sections.map(s=>{
 strict(s,['id','kind','title','navLabel','body','image','alt','cta','target','cards','variant','surface','visible']);
 if(typeof s.id!=='string'||!/^[a-z][a-z0-9-]{0,39}$/.test(s.id)||ids.has(s.id)||!['hero','text','cards'].includes(s.kind)||!Array.isArray(s.cards)||s.cards.length>12||(s.kind!=='cards'&&s.cards.length))throw Error('Secção inválida.');
 const variant=s.variant??'default',surface=s.surface??'default',visible=s.visible??true;if(!Object.hasOwn(variants,variant)||!Object.hasOwn(surfaces,surface)||typeof visible!=='boolean'||(s.kind==='hero'&&variant!=='default')||(s.kind==='text'&&!['default','band'].includes(variant))||(s.kind==='cards'&&variant==='band'))throw Error('Estilo ou visibilidade inválidos.');
 ids.add(s.id);
 const cards=s.cards.map(c=>{strict(c,['title','body','image','alt','price']);const title=text(c.title,160);if(!title.trim())throw Error('Indica um título em cada cartão.');let price;if(Object.hasOwn(c,'price')){strict(c.price,['amount','currency']);if(typeof c.price.currency!=='string'||!Object.hasOwn(c.price,'amount'))throw Error('Preço inválido.');price=normalizeCardPrice(c.price.amount,c.price.currency);if(!price)throw Error('Preço inválido.')}return{title,body:text(c.body,1500),image:imageData(c.image),alt:text(c.alt,150),...(price?{price}:{})}});
 return {id:s.id,kind:s.kind,title:text(s.title,120),navLabel:text(s.navLabel,30),body:text(s.body,1500),image:imageData(s.image),alt:text(s.alt,150),cta:text(s.cta,60),target:text(s.target,40),cards,variant,surface,visible}
 });
 if(!sections.some(s=>s.visible))throw Error('Mantém pelo menos uma secção visível.');
 if(sections.some(s=>s.target&&!ids.has(s.target)))throw Error('O destino do botão deve ser uma secção deste website.');
 if(sections.some(s=>s.cta.trim()&&!s.target))throw Error('Selecciona o destino do botão.');
 const logo=imageData(p.logo);if(logo.length+sections.reduce((sum,s)=>sum+s.image.length+s.cards.reduce((i,c)=>i+c.image.length,0),0)>1500000)throw Error('Limite total de imagens atingido. Remove uma imagem antes de acrescentar outra.');
 const q={brand,theme:p.theme,type:p.type,layout:p.layout,logo,sections};if(JSON.stringify(q).length>MAX_JSON-1000)throw Error('Projecto demasiado grande.');return q;
}
export function encodeVisual(p){const raw=JSON.stringify({format:'lampmind-studio-project',version:4,kind:'website',data:validateProject(p)},null,2);if(raw.length>MAX_JSON)throw Error('Projecto demasiado grande.');return raw}
export function decodeVisual(raw){if(typeof raw!=='string'||raw.length>MAX_JSON)throw Error('Ficheiro demasiado grande.');let doc;try{doc=JSON.parse(raw)}catch{throw Error('Ficheiro JSON inválido.')};if(doc?.format!=='lampmind-studio-project'||doc.kind!=='website')throw Error('Ficheiro incompatível.');if(doc.version===1)return makeProject(doc.data);if(doc.version===2)return migrateV2(doc.data);if(![3,4].includes(doc.version))throw Error('Versão incompatível.');strict(doc,['format','version','kind','data']);if(!doc.data||!Object.hasOwn(doc.data,'layout'))throw Error('Composição em falta.');if(doc.version===3&&doc.data.sections?.some(x=>['variant','surface','visible'].some(k=>Object.hasOwn(x,k))))throw Error('Campos de versão incompatíveis.');if(doc.version===4&&(!Array.isArray(doc.data.sections)||doc.data.sections.some(x=>['variant','surface','visible'].some(k=>!Object.hasOwn(x,k)))))throw Error('Campos de estilo em falta.');return validateProject(doc.data)}
export function editProject(p,id,field,value){const q=structuredClone(validateProject(p));if(id==='brand'&&['brand','logo','theme','layout'].includes(field))q[field]=value;else{const s=q.sections.find(x=>x.id===id);if(!s||!['title','navLabel','body','image','alt','cta','target','cards','variant','surface','visible'].includes(field))throw Error('Edição não permitida.');s[field]=value;if(field==='target'&&!value)s.cta='';if(field==='cta'&&value&&!s.target)s.target=q.sections.find(x=>x.id!==id)?.id||id;}return validateProject(q)}
export function editCard(p,id,index,field,value){const q=structuredClone(validateProject(p)),s=q.sections.find(x=>x.id===id);if(!s||s.kind!=='cards'||!Number.isInteger(index)||!s.cards[index]||!['title','body','image','alt'].includes(field))throw Error('Cartão inválido.');s.cards[index][field]=value;return validateProject(q)}
// A contextual card form commits its content as one reversible edit.
export function saveCardDetails(p,id,index,details){
 const q=structuredClone(validateProject(p)),s=q.sections.find(x=>x.id===id);
 if(!s||s.kind!=='cards'||(index!==null&&(!Number.isInteger(index)||!s.cards[index])))throw Error('Item inválido.');
 strict(details,['title','body','amount','currency']);const title=text(details.title,160),body=text(details.body,1500);
 if(!title.trim())throw Error('Indica o nome do produto ou serviço.');
 const price=normalizeCardPrice(details.amount,details.currency);
 const card=index===null?{title,body,image:'',alt:''}:{...s.cards[index],title,body};
 if(price)card.price=price;else delete card.price;
 if(index===null){if(s.cards.length>=12)throw Error('Máximo de 12 itens por secção.');s.cards.push(card)}else s.cards[index]=card;
 return validateProject(q);
}
export function createCardCollection(p,details){
 let q=addSection(p,'cards');const id=q.sections.at(-1).id;
 q=editProject(q,id,'title','Produtos e serviços');q=editProject(q,id,'navLabel','Produtos e serviços');
 return saveCardDetails(q,id,0,details);
}
export function appendCard(p,id){const q=structuredClone(validateProject(p)),s=q.sections.find(x=>x.id===id);if(!s||s.kind!=='cards')throw Error('Secção de cartões inválida.');s.cards.push({title:'Novo cartão',body:'',image:'',alt:''});return validateProject(q)}
export function removeCard(p,id,index){const q=structuredClone(validateProject(p)),s=q.sections.find(x=>x.id===id);if(!s||s.kind!=='cards'||!s.cards[index])throw Error('Cartão inválido.');s.cards.splice(index,1);return validateProject(q)}
export function moveSection(p,id,delta){const q=structuredClone(validateProject(p)),i=q.sections.findIndex(s=>s.id===id),j=i+delta;if(i<0||![-1,1].includes(delta)||j<0||j>=q.sections.length)return p;[q.sections[i],q.sections[j]]=[q.sections[j],q.sections[i]];return validateProject(q)}
export function addSection(p,kind='text'){const q=structuredClone(validateProject(p));let i=1;while(q.sections.some(s=>s.id==='sec-'+i))i++;q.sections.push({id:'sec-'+i,kind,title:kind==='cards'?'Novos serviços':'Nova secção',navLabel:kind==='cards'?'Serviços':'Secção '+i,body:'',image:'',alt:'',cta:'',target:'',cards:kind==='cards'?[{title:'Novo cartão',body:'',image:'',alt:''}]:[]});return validateProject(q)}
export function removeSection(p,id){const q=structuredClone(validateProject(p));if(q.sections.length===1)throw Error('Mantém pelo menos uma secção.');q.sections=q.sections.filter(s=>s.id!==id).map(s=>s.target===id?{...s,target:'',cta:''}:s);return validateProject(q)}
export function selectionMetadata(p,id){const q=validateProject(p);const s=q.sections.find(x=>x.id===id);return Object.freeze({contractVersion:2,selectedId:s?.id||'brand',allowedFields:s?['title','navLabel','body','alt','cta','target',...(s.kind==='cards'?['cards']:[])]:['brand','theme','layout'],backendEnabled:false})}
// Advisory editorial guard: flags patterns for human review; cannot establish factual truth.
export function editorialReview(p){
 const q=validateProject(p),entries=[];
 for(const s of q.sections){for(const [field,value] of [['title',s.title],['body',s.body],['navLabel',s.navLabel],['cta',s.cta]])entries.push({id:s.id,field,value});for(const [index,c] of s.cards.entries())for(const [field,value] of [['title',c.title],['body',c.body]])entries.push({id:s.id,field:'cards.'+index+'.'+field,value});}
 const issues=[],seen=new Set(),flag=(x,code,message)=>{const key=x.id+'|'+x.field+'|'+code;if(!seen.has(key)){seen.add(key);issues.push({id:x.id,field:x.field,code,message})}};
 for(const x of entries){
  const value=x.value.trim();if(!value)continue;
  if(/\b(?:actua como|atua como|cria (?:um|uma) website|gere um site|faz um site|devolve apenas json|modelo de linguagem|sem markdown|campos obrigatórios|secção de contacto interno|secção orienta o pedido de contacto dentro da própria página)\b|\bprompt\s*:/i.test(value))flag(x,'meta_brief','Revê texto que parece instrução interna ou descrição da estrutura, não conteúdo para visitantes.');
  if(/\b(?:de|do|da|dos|das|para|com|e|ou|em|ao|à|aos|às|que|por|sem)\s*[.,;:!?…]*$/iu.test(value)&&(/body$/.test(x.field)||x.field==='title'))flag(x,'incomplete_phrase','Revê frases que podem estar incompletas.');
  if(/\b(?:garant\w*|assegur\w*|100\s*%|sem risco|resultados certos|totalmente seguro|sempre seguro|mais (?:fluido e )?segur[oa]s?)\b/iu.test(value))flag(x,'guarantee_claim','Confirma legalmente e tecnicamente qualquer garantia ou afirmação de segurança; evita promessas não comprovadas.');
  if(/(?:\b\d+[.,]?\d*\s*(?:MT|MZN|USD|EUR|anos de experiência|clientes|avaliações)\b|\b\d+[.,]?\d*\s*%|\b(?:certificad[oa]s?|licenciad[oa]s?|premiad[oa]s?|qualificaç(?:ão|ões)|testemunhos verificados|resultados comprovados)\b|\b(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,})|\+\d[\d\s-]{7,})/iu.test(value))flag(x,'factual_unknown','Confirma preços, contactos, estatísticas, credenciais e provas com a pessoa responsável antes de publicar.');
 }
 return Object.freeze({issues,requiresHumanReview:true});
}
export function reviewIssues(p){const q=validateProject(p),issues=[];if(/^nome (do|da) projecto$/i.test(q.brand.trim()))issues.push('Substitui o nome provisório pela marca real.');if(q.sections.some(s=>s.kind==='cards'&&s.cards.some(c=>!c.body.trim())))issues.push('Acrescenta descrições úteis aos cartões; não inventes informação.');for(const x of editorialReview(q).issues)if(!issues.includes(x.message))issues.push(x.message);return issues}
export function visualHTML(p){
 const q=validateProject(p),{accent,ink,bg}=themes[q.theme],e=escape,shown=q.sections.filter(s=>s.visible);
 const img=(data,alt,cls='')=>data?'<img class="'+cls+'" src="'+data+'" alt="'+e(alt)+'" decoding="async">':'';
 const button=s=>s.cta&&s.target&&shown.some(x=>x.id===s.target)?'<a class="cta" href="#'+s.target+'">'+e(s.cta)+' <span aria-hidden="true">→</span></a>':'';
 let heroSeen=false;
 const sectionMarkup=shown.map((s,i)=>{const isHero=s.kind==='hero',heading=(isHero&&!heroSeen)||(!shown.some(x=>x.kind==='hero')&&i===0)?'h1':'h2';if(isHero)heroSeen=true;const lead='<'+heading+'>'+e(s.title)+'</'+heading+'>'+(s.body?'<p class="section-copy">'+e(s.body)+'</p>':'')+button(s);
 const style=' variant-'+s.variant+' surface-'+s.surface;
 if(isHero)return '<section id="'+s.id+'" class="hero'+style+' '+(s.image?'has-image':'')+'"><div class="wrap hero-inner"><div class="hero-copy">'+lead+'</div>'+ (s.image?'<figure>'+img(s.image,s.alt,'hero-image')+'</figure>':'')+'</div></section>';
 if(s.kind==='cards')return '<section id="'+s.id+'" class="section cards-section'+style+'"><div class="wrap"><div class="section-head">'+lead+'</div>'+img(s.image,s.alt,'section-image')+'<div class="card-grid">'+s.cards.map((c,j)=>'<article class="feature-card">'+img(c.image,c.alt,'card-image')+'<div class="card-inner"><span class="card-number" aria-hidden="true">'+String(j+1).padStart(2,'0')+'</span><h3>'+e(c.title)+'</h3>'+(c.body?'<p>'+e(c.body)+'</p>':'')+(c.price?'<strong class="card-price">'+e(formatCardPrice(c.price))+'</strong>':'')+'</div></article>').join('')+'</div></div></section>';
 return '<section id="'+s.id+'" class="section text-section'+style+' '+(s.image?'has-image':'')+'"><div class="wrap text-inner"><div class="text-copy">'+lead+'</div>'+ (s.image?'<figure>'+img(s.image,s.alt,'section-image')+'</figure>':'')+'</div></section>'}).join('');
 const nav=shown.filter(s=>s.navLabel.trim()).map(s=>'<a href="#'+s.id+'">'+e(s.navLabel)+'</a>').join('');
 const css=`:root{--accent:${accent};--ink:${ink};--bg:${bg};--white:#fff;--line:color-mix(in srgb,var(--ink) 15%,white)}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 system-ui,-apple-system,sans-serif;overflow-wrap:anywhere}img{max-width:100%;display:block}figure{margin:0}a{color:inherit;text-decoration:none}a:focus-visible{outline:3px solid #d88c00;outline-offset:4px}h1,h2,h3,p{margin-top:0}h1,h2,h3{line-height:1.13;letter-spacing:-.034em}h1{font-size:clamp(2.4rem,5.2vw,4.6rem);font-weight:650;max-width:17ch;margin-bottom:1.2rem}h2{font-size:clamp(1.7rem,3.2vw,2.65rem);font-weight:650;margin-bottom:1rem;max-width:27ch}h3{font-size:1.25rem;letter-spacing:-.02em;margin-bottom:.7rem;font-weight:650}p{max-width:65ch;white-space:pre-wrap;margin-bottom:1.4rem}.wrap{width:min(100% - 3rem,1120px);margin:auto}.site-header{background:#fff;border-bottom:1px solid var(--line)}.header-inner{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:13px 0;flex-wrap:wrap}.brand{display:flex;align-items:center;gap:10px;font-weight:750;font-size:1.18rem;letter-spacing:-.035em;max-width:min(100%,36ch)}.brand-mark{width:10px;height:24px;background:var(--accent);border-radius:1px 10px 10px 1px;flex:none}.brand img{width:42px;height:42px;object-fit:contain;flex:none}nav{display:flex;gap:4px;flex-wrap:wrap;align-items:center}nav a{display:inline-flex;min-height:44px;align-items:center;padding:8px 12px;border-radius:6px;font-size:.93rem;font-weight:550}nav a:hover{background:var(--bg)}.hero{background:var(--accent);color:#fff;padding:clamp(2.6rem,6.2vw,5.5rem) 0}.hero-inner{display:grid;gap:clamp(1.6rem,5vw,4.8rem);align-items:center}.hero-copy{min-width:0}.hero .section-copy{font-size:clamp(1.04rem,1.8vw,1.23rem);max-width:47ch}.hero.has-image .hero-inner{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.hero-image{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;box-shadow:0 18px 45px #0002}.cta{display:inline-flex;align-items:center;gap:14px;min-height:48px;padding:12px 19px;border-radius:7px;line-height:1.2;background:var(--accent);color:#fff;font-weight:650;max-width:100%}.hero .cta{background:white;color:var(--accent)}.hero a:focus-visible{outline-color:#fff}.section{padding:clamp(2.8rem,6vw,5rem) 0}.section-head{margin-bottom:24px}.cards-section{background:#fff}.card-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:16px}.feature-card{border:1px solid var(--line);border-radius:10px;overflow:hidden;min-width:0;background:var(--bg)}.card-inner{padding:clamp(1rem,2vw,1.6rem)}.card-number{display:block;font-weight:650;letter-spacing:.09em;color:var(--accent);margin-bottom:14px;font-size:.8rem;border-left:3px solid var(--accent);padding-left:9px}.card-inner p{font-size:.98rem;margin-bottom:0}.card-image{width:100%;aspect-ratio:16/10;object-fit:cover}.text-inner{display:grid;gap:32px;align-items:center}.text-section.has-image .text-inner{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}.text-section.has-image:nth-child(even) figure{order:-1}.section-image{width:100%;max-height:400px;object-fit:cover;border-radius:10px;margin-bottom:1rem}.text-section .section-copy{margin-bottom:1.4rem}.site-footer{background:var(--ink);color:#fff;padding:2rem 0}.site-footer .wrap{display:flex;justify-content:space-between;flex-wrap:wrap;gap:16px}.site-footer a{min-height:44px;display:inline-flex;align-items:center;font-size:.9rem}.layout-editorial .hero{background:var(--bg);color:var(--ink)}.layout-editorial .hero.has-image .hero-inner{grid-template-columns:minmax(0,.86fr) minmax(0,1.14fr)}.layout-editorial .hero.has-image figure{order:-1}.layout-editorial h1,.layout-editorial h2{font-family:Georgia,serif;font-weight:500;letter-spacing:-.045em}.layout-editorial .hero .cta{background:var(--accent);color:#fff}.layout-editorial .hero a:focus-visible{outline-color:var(--accent)}.layout-editorial .hero-image{aspect-ratio:5/4;border-radius:3px;box-shadow:none}.layout-editorial .feature-card{border-radius:2px;background:#fff;border-top:3px solid var(--accent)}.layout-editorial .section-image{border-radius:3px}.layout-centered .hero{text-align:center}.layout-centered .hero.has-image .hero-inner{grid-template-columns:minmax(0,1fr);gap:2rem}.layout-centered .hero h1,.layout-centered .hero p{margin-left:auto;margin-right:auto}.layout-centered .hero-image{aspect-ratio:21/9;max-height:380px}.layout-centered .card-grid{grid-template-columns:minmax(0,1fr)}.layout-centered .feature-card{display:grid;grid-template-columns:1fr}.layout-centered .feature-card:has(.card-image){grid-template-columns:minmax(0,.55fr) minmax(0,1fr);align-items:center}.layout-centered .feature-card .card-image{height:100%;object-fit:cover}.layout-centered .text-inner{grid-template-columns:1fr!important}@media(max-width:720px){.wrap{width:min(100% - 2rem,1120px)}.header-inner{align-items:flex-start;gap:7px}.header-inner nav{width:100%}nav a{font-size:.86rem;padding:7px 8px}.hero.has-image .hero-inner,.layout-editorial .hero.has-image .hero-inner,.text-section.has-image .text-inner{grid-template-columns:1fr}.layout-editorial .hero.has-image figure,.text-section.has-image:nth-child(even) figure{order:0}h1{font-size:clamp(2.15rem,8.8vw,3.4rem)}.hero-image,.layout-editorial .hero-image{aspect-ratio:4/3;max-height:360px}.card-grid{grid-template-columns:minmax(0,1fr)}.layout-centered .feature-card:has(.card-image){grid-template-columns:1fr}.layout-centered .hero-image{aspect-ratio:4/3}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}/* V4 art direction; section composition is independently selectable. */
.wrap{width:min(100% - 4rem,1200px)}
.header-inner{padding:16px 0}.brand{font-size:1.26rem}.brand-mark{width:20px;height:20px;transform:rotate(-12deg);border-radius:50% 50% 2px 50%}
.hero{padding:clamp(2.75rem,5vw,4.3rem) 0}.hero.has-image .hero-inner{grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr)}
.hero h1{font-weight:690;letter-spacing:-.055em;font-size:clamp(2.55rem,4.8vw,4.25rem);max-width:15ch}
.hero-image{border-radius:44% 44% 12px 12px;aspect-ratio:5/4;max-height:435px;box-shadow:none}
.hero figure{position:relative}.layout-split .hero figure:before{content:"";position:absolute;width:20%;height:20%;right:-12px;bottom:-12px;background:color-mix(in srgb,var(--accent) 30%,white);border-radius:100%;z-index:0}.hero figure img{position:relative;z-index:1}
.section{padding:clamp(3.5rem,7vw,6.2rem) 0}.section-head{margin-bottom:2rem}.section-head h2{font-size:clamp(1.8rem,3.5vw,3rem)}
.variant-steps .card-grid{gap:0;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line)}
.variant-steps .feature-card{background:transparent;border:none;border-bottom:1px solid var(--line);border-radius:0}
.variant-steps .card-inner{padding:1.8rem 1.6rem 1.8rem 0}.variant-steps .card-number{display:grid;place-items:center;width:50px;height:50px;border:1px solid var(--accent);border-radius:50%;padding:0;font-size:1rem;margin-bottom:1.25rem}
.variant-list .card-grid{display:block;border-top:1px solid var(--line)}.variant-list .feature-card{display:grid;grid-template-columns:minmax(0,1fr);border:0;border-bottom:1px solid var(--line);background:transparent;border-radius:0}.variant-list .card-inner{display:grid;grid-template-columns:70px minmax(0,.8fr) minmax(0,1.25fr);align-items:start;gap:1.5rem;padding:1.5rem 0}.variant-list .card-number{border:0;padding:0;margin:0;font:500 1.65rem Georgia,serif}.variant-list .card-inner h3{margin:0}.variant-gallery .card-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1.5rem}.variant-gallery .feature-card{border:0;border-radius:0;background:transparent}.variant-gallery .card-inner{padding:1rem 0}.variant-gallery .card-image{aspect-ratio:4/3}.variant-gallery .card-number{display:none}
.variant-band .text-inner{border-top:1px solid currentColor;padding-top:2rem;grid-template-columns:minmax(0,1fr);text-align:center}.variant-band h2,.variant-band p{margin-left:auto;margin-right:auto}.variant-band h2{max-width:24ch}
.surface-paper{background:#fff;color:var(--ink)}.surface-soft{background:var(--bg);color:var(--ink)}.surface-dark{background:var(--ink);color:#fff;--line:#ffffff45}.hero.surface-paper .cta,.hero.surface-soft .cta{background:var(--accent);color:#fff}.hero.surface-paper,.hero.surface-soft{color:var(--ink)}.hero.surface-paper a:focus-visible,.hero.surface-soft a:focus-visible{outline-color:var(--accent)}.surface-dark .cta{background:#fff;color:var(--ink)}.surface-dark .feature-card{background:transparent;color:#fff}.surface-dark .card-number{color:#fff;border-color:#fff}
.layout-editorial .hero{padding-top:3rem}.layout-editorial .hero.has-image .hero-inner{grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr)}.layout-editorial .hero-image{border-radius:0;aspect-ratio:5/4}.layout-editorial .hero h1{font-weight:500}.layout-editorial .brand-mark{width:23px;height:2px;transform:none;border-radius:0}.layout-editorial .cta{border-radius:2px}.layout-editorial .text-section:nth-child(even) figure{order:0}
@media(max-width:720px){.wrap{width:min(100% - 2rem,1200px)}.hero.has-image .hero-inner,.layout-editorial .hero.has-image .hero-inner{grid-template-columns:1fr}.hero h1{font-size:clamp(2.25rem,9vw,3.3rem)}.hero-image{border-radius:32% 32% 8px 8px;aspect-ratio:5/4}.layout-split .hero figure:before{right:-5px;bottom:-6px}.variant-steps .card-grid{grid-template-columns:1fr}.variant-steps .card-inner{padding:1.1rem 0;display:grid;grid-template-columns:48px 1fr;gap:.7rem 1rem}.variant-steps .card-number{grid-row:span 2;margin:0;width:44px;height:44px}.variant-steps .card-inner h3{margin:0}.variant-list .card-inner{grid-template-columns:36px 1fr;gap:.5rem 1rem}.variant-list .card-number{grid-row:span 2}.variant-list .card-inner p{grid-column:2}.section{padding:2.8rem 0}.layout-editorial .hero{padding-top:2.5rem}}
.layout-centered .hero.has-image .hero-inner{grid-template-columns:1fr}.layout-centered .hero-image{border-radius:12px}.layout-centered .hero h1{max-width:20ch}

.card-price{display:block;margin-top:.8rem;font-size:1.14rem;font-weight:750;color:var(--accent);overflow-wrap:anywhere}.surface-dark .card-price{color:#fff}.variant-list .card-price{grid-column:3;margin-top:0}.variant-steps .card-price{margin-top:.6rem}@media(max-width:720px){.variant-list .card-price,.variant-steps .card-price{grid-column:2;margin-top:0}}
/* Purposeful, image-free hero: visual hierarchy without inventing a photograph. */
.hero:not(.has-image) .hero-inner{display:flex;justify-content:center;text-align:center}
.hero:not(.has-image) .hero-copy{display:flex;flex-direction:column;align-items:center;width:min(100%,900px)}
.hero:not(.has-image) .hero-copy:before{content:"";display:block;width:68px;height:3px;background:currentColor;opacity:.7;margin-bottom:1.75rem;border-radius:2px}
.hero:not(.has-image) h1{max-width:22ch;text-wrap:balance;margin-inline:auto}
.hero:not(.has-image) .section-copy{max-width:63ch;text-wrap:pretty;margin-inline:auto}
.hero:not(.has-image) .cta{align-self:center}
@media(max-width:720px){
 .header-inner nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,66px),1fr));gap:4px;align-items:stretch}
 .header-inner nav a{min-height:44px;justify-content:center;text-align:center;line-height:1.2;padding:6px 5px;overflow-wrap:anywhere}
 .hero:not(.has-image) h1{font-size:clamp(2.05rem,8.2vw,3.3rem);max-width:22ch}
 .hero:not(.has-image) .hero-copy:before{width:48px;margin-bottom:1.1rem}
}

@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;animation:none!important;transition:none!important}}
`;
 return '<!doctype html><html lang="pt-MZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="'+e(shown.find(s=>s.kind==='hero')?.body||shown[0].body)+'"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\';img-src data:;base-uri \'none\';form-action \'none\'"><title>'+e(q.brand)+'</title><style>'+css+'</style></head><body class="layout-'+q.layout+'"><header class="site-header"><div class="wrap header-inner"><a class="brand" href="#'+shown[0].id+'">'+(q.logo?img(q.logo,q.brand):'<span class="brand-mark" aria-hidden="true"></span>')+'<span>'+e(q.brand)+'</span></a><nav aria-label="Navegação">'+nav+'</nav></div></header><main>'+sectionMarkup+'</main><footer class="site-footer"><div class="wrap"><strong>'+e(q.brand)+'</strong><a href="#'+shown[0].id+'">Voltar ao início ↑</a></div></footer></body></html>';
}
