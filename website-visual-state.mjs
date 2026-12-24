import {themes} from './website-generator.mjs';
import {validateDraft} from './studio-draft.mjs';
const MAX_IMAGE=350000, MAX_JSON=1800000;
const text=(v,n)=>{if(typeof v!=='string'||v.length>n)throw Error('Texto inválido ou demasiado longo.');return v};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function imageData(v){
 if(v==='')return '';
 if(typeof v!=='string'||v.length>MAX_IMAGE)throw Error('Imagem demasiado grande (máximo 250 KB).');
 const match=v.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/);if(!match)throw Error('Usa uma imagem PNG, JPG ou WebP local.');
 let bytes;try{bytes=atob(match[2])}catch{throw Error('Imagem inválida.')}
 const mime=match[1],ok=mime==='png'?bytes.startsWith('\x89PNG\r\n\x1a\n'):mime==='jpeg'?bytes.startsWith('\xff\xd8\xff'):bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP';
 if(!ok)throw Error('Formato de imagem inválido.');
 return v;
}
export const makeProject=(d)=>{const b=validateDraft('website',d), names={negocio:'Serviços',portfolio:'Projectos',educacao:'Recursos'};return {
 brand:b.name, theme:b.theme, type:b.type, logo:'', sections:[
 {id:'inicio',kind:'hero',title:b.name,body:b.summary,image:'',alt:'',cta:'Saber mais',target:'sobre'},
 {id:'sobre',kind:'text',title:'Sobre',body:b.summary,image:'',alt:'',cta:'',target:''},
 ...((b.offer.trim())?[{id:'oferta',kind:'cards',title:names[b.type],body:b.offer,image:'',alt:'',cta:'',target:''}]:[])
 ]};};
export function validateProject(p){
 if(!p||typeof p!=='object'||!Object.hasOwn(themes,p.theme)||!['negocio','portfolio','educacao'].includes(p.type)||!Array.isArray(p.sections)||p.sections.length<1||p.sections.length>12)throw Error('Projecto visual inválido.');
 const brand=text(p.brand,100);if(!brand.trim())throw Error('Indica a marca.');
 const ids=new Set();const sections=p.sections.map(s=>{if(!s||!/^[a-z][a-z0-9-]{0,39}$/.test(s.id)||ids.has(s.id)||!['hero','text','cards'].includes(s.kind))throw Error('Secção inválida.');ids.add(s.id);return{id:s.id,kind:s.kind,title:text(s.title,120),body:text(s.body,1500),image:imageData(s.image),alt:text(s.alt,150),cta:text(s.cta,60),target:text(s.target,40)}});
 if(sections.some(s=>s.target&&!ids.has(s.target)))throw Error('O destino do botão deve ser uma secção deste website.');
 if(sections.some(s=>s.cta.trim()&&!s.target))throw Error('Selecciona o destino do botão.');
 const logo=imageData(p.logo);if(logo.length+sections.reduce((sum,s)=>sum+s.image.length,0)>1500000)throw Error('Limite total de imagens atingido. Remove uma imagem antes de acrescentar outra.');return{brand,theme:p.theme,type:p.type,logo,sections};
}
export function encodeVisual(p){return JSON.stringify({format:'lampmind-studio-project',version:2,kind:'website',data:validateProject(p)},null,2)}
export function decodeVisual(raw){if(typeof raw!=='string'||raw.length>MAX_JSON)throw Error('Ficheiro demasiado grande.');let doc;try{doc=JSON.parse(raw)}catch{throw Error('Ficheiro JSON inválido.')};if(doc?.format!=='lampmind-studio-project'||doc.kind!=='website')throw Error('Ficheiro incompatível.');if(doc.version===1)return makeProject(doc.data);if(doc.version!==2)throw Error('Versão incompatível.');return validateProject(doc.data)}
export function editProject(p,id,field,value){const q=structuredClone(p);if(id==='brand'&&['brand','logo','theme'].includes(field))q[field]=value;else{const s=q.sections.find(x=>x.id===id);if(!s||!['title','body','image','alt','cta','target'].includes(field))throw Error('Edição não permitida.');s[field]=value;if(field==='target'&&!value)s.cta='';if(field==='cta'&&value&&!s.target)s.target=q.sections.find(x=>x.id!==id)?.id||id;}return validateProject(q)}
export function moveSection(p,id,delta){const q=structuredClone(p),i=q.sections.findIndex(s=>s.id===id),j=i+delta;if(i<0||![-1,1].includes(delta)||j<0||j>=q.sections.length)return p;[q.sections[i],q.sections[j]]=[q.sections[j],q.sections[i]];return validateProject(q)}
export function addSection(p,kind='text'){const q=structuredClone(p);let i=1;while(q.sections.some(s=>s.id==='sec-'+i))i++;q.sections.push({id:'sec-'+i,kind,title:kind==='cards'?'Novos serviços':'Nova secção',body:'',image:'',alt:'',cta:'',target:''});return validateProject(q)}
export function removeSection(p,id){const q=structuredClone(p);if(q.sections.length===1)throw Error('Mantém pelo menos uma secção.');q.sections=q.sections.filter(s=>s.id!==id).map(s=>s.target===id?{...s,target:'',cta:''}:s);return validateProject(q)}
export function selectionMetadata(p,id){const q=validateProject(p);const s=q.sections.find(x=>x.id===id);return Object.freeze({contractVersion:1,selectedId:s?.id||'brand',allowedFields:s?['title','body','alt','cta','target']:['brand','theme'],backendEnabled:false})}
export function visualHTML(p){
 const q=validateProject(p),{accent,ink,bg}=themes[q.theme];const img=(data,alt)=>data?'<img src="'+data+'" alt="'+escape(alt)+'">':'';
 const sections=q.sections.map(s=>'<section id="'+s.id+'" class="'+(s.kind==='hero'?'hero':'section')+'"><div class="wrap"><'+(s.kind==='hero'?'h1':'h2')+'>'+escape(s.title)+'</'+(s.kind==='hero'?'h1':'h2')+'>'+img(s.image,s.alt)+(s.kind==='cards'?'<div class="grid">'+s.body.split(/\r?\n/).filter(x=>x.trim()).map(x=>'<article class="card">'+escape(x)+'</article>').join('')+'</div>':'<p>'+escape(s.body)+'</p>')+(s.cta?'<a class="cta" href="#'+s.target+'">'+escape(s.cta)+'</a>':'')+'</div></section>').join('');
 return '<!doctype html><html lang="pt-MZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'"><title>'+escape(q.brand)+'</title><style>:root{--accent:'+accent+';--ink:'+ink+';--bg:'+bg+'}*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,sans-serif;color:var(--ink);background:var(--bg);overflow-wrap:anywhere}.wrap{width:min(100% - 2rem,960px);margin:auto}header,footer{background:white;padding:1rem 0}header .wrap{display:flex;align-items:center;gap:12px;flex-wrap:wrap}header img{width:48px;height:48px;object-fit:contain}nav{display:flex;gap:12px;flex-wrap:wrap}nav a{color:var(--ink)}.hero{background:var(--accent);color:white;padding:clamp(2rem,7vw,5rem) 0}.section{padding:2.5rem 0}section img{max-width:100%;height:auto;max-height:420px;object-fit:contain}h1{font-size:clamp(2rem,5vw,4rem);line-height:1.12}p{white-space:pre-wrap}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:12px}.card{padding:1rem;background:#fff;border-radius:12px}.cta{display:inline-block;background:#fff;color:var(--accent);padding:10px 18px;border-radius:8px;font-weight:700}.section .cta{background:var(--accent);color:white}a:focus-visible{outline:3px solid #b07500;outline-offset:3px}</style></head><body><header><div class="wrap">'+img(q.logo,q.brand)+'<strong>'+escape(q.brand)+'</strong><nav aria-label="Navegação">'+q.sections.map(s=>'<a href="#'+s.id+'">'+escape(s.title)+'</a>').join('')+'</nav></div></header><main>'+sections+'</main><footer><div class="wrap">'+escape(q.brand)+'</div></footer></body></html>';
}
