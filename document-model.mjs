const TYPES={
 report:{label:'Relatório académico',family:'Académico',desc:'Estrutura académica com revisão, metodologia, resultados e referências.',sections:['Resumo','Introdução','Revisão bibliográfica','Fundamentação teórica','Metodologia','Resultados e discussão','Conclusão','Referências bibliográficas','Anexos']},
 monograph:{label:'Monografia',family:'Académico',desc:'Investigação organizada em capítulos.',sections:['Resumo','Abstract','Introdução','Problema e objectivos','Revisão bibliográfica','Fundamentação teórica','Metodologia','Resultados e discussão','Conclusões e recomendações','Referências bibliográficas','Apêndices']},
 proposal:{label:'Proposta comercial',family:'Empresarial',desc:'Oferta, âmbito, condições e enquadramento financeiro.',sections:['Contexto do cliente','Objectivo da proposta','Solução e entregáveis','Prazo e etapas','Investimento e condições','Exclusões e responsabilidades','Validade e próximos passos']},
 cv:{label:'Currículo profissional',family:'Profissional',desc:'Perfil, experiência, competências e formação.',sections:['Perfil profissional','Experiência profissional','Formação académica','Competências','Projectos e certificações','Idiomas','Contactos profissionais']},
 ebook:{label:'E-book',family:'Editorial',desc:'Capa, índice editorial, capítulos e conclusão.',sections:['Introdução','Capítulo 1','Capítulo 2','Capítulo 3','Conclusão','Recursos e referências']},
 slides:{label:'Apresentação em slides',family:'Visual',desc:'Diapositivos 16:9 para leitura e impressão.',sections:['Enquadramento','Objectivos','Conceitos principais','Desenvolvimento','Resultados','Conclusão','Perguntas']},
 sheet:{label:'Folha de cálculo',family:'Empresarial',desc:'Tabela de quantidades, valores unitários e total em MZN.',sections:[]},
 technical:{label:'Documento técnico',family:'Engenharia',desc:'Requisitos, premissas, cálculos e validação técnica.',sections:['Objectivo e âmbito','Referências e normas consultadas','Requisitos e dados de entrada','Premissas e limitações','Desenvolvimento técnico','Cálculos e resultados','Verificação e testes','Conclusão e recomendações','Anexos']}
};
export {TYPES};
export function sectionId(){return "s-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));}
export function makeDraft(type){
 if(!Object.hasOwn(TYPES,type))throw Error('Tipo inválido');
 return {version:1,type,title:'',author:'',audience:'',objective:'',constraints:'',sections:TYPES[type].sections.map(title=>({id:sectionId(),title,body:'',figure:null})),rows:type==='sheet'?[{item:'',quantity:'',price:''}]:[],review:{facts:false,refs:false,privacy:false}};
}
const cap=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const figureOK=f=>f&&typeof f==='object'&&/^(data:image\/(png|jpeg|webp);base64,)[A-Za-z0-9+/]+={0,2}$/.test(f.data)&&f.data.length<2700000&&typeof f.caption==='string';
export function validateDraft(input){
 if(!input||input.version!==1||!Object.hasOwn(TYPES,input.type))throw Error('Ficheiro de projecto inválido.');
 const d=makeDraft(input.type);
 for(const [k,n] of Object.entries({title:180,author:150,audience:300,objective:1500,constraints:2000}))d[k]=cap(input[k],n);
 if(!Array.isArray(input.sections)||input.sections.length>35||!Array.isArray(input.rows)||input.rows.length>100)throw Error('Limite de secções ou linhas excedido.');
 const ids=new Set();d.sections=input.type==='sheet'?[]:input.sections.map(s=>{let id=typeof s?.id==='string'&&/^s-[a-zA-Z0-9-]{8,64}$/.test(s.id)&&!ids.has(s.id)?s.id:sectionId();ids.add(id);return {id,title:cap(s?.title,120),body:cap(s?.body,10000),figure:figureOK(s?.figure)?{data:s.figure.data,caption:cap(s.figure.caption,400)}:null}});
 if(d.sections.reduce((a,s)=>a+(s.figure?.data.length||0),0)>5000000)throw Error('Limite total de imagens excedido.');
 d.rows=input.type==='sheet'?input.rows.map(r=>({item:cap(r?.item,140),quantity:cap(r?.quantity,24),price:cap(r?.price,24)})):[];
 if(input.type!=='sheet'&&d.sections.length===0)throw Error('O documento precisa de uma secção.');
 if(input.type==='sheet'&&d.rows.length===0)d.rows=[{item:'',quantity:'',price:''}];
 for(const k of Object.keys(d.review))d.review[k]=input.review?.[k]===true;
 return d;
}
export const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function amount(s,max){
 if(typeof s!=='string'||!/^\d{1,9}(?:[.,]\d{1,2})?$/.test(s.trim()))return null;
 const v=Number(s.trim().replace(',','.'));if(!Number.isFinite(v)||v<0||v>max)return null;
 return Math.round(v*100);
}
export function computeRows(rows){
 let total=0,invalid=0;
 const values=rows.map(r=>{
  if(!r.item.trim()&&!r.quantity.trim()&&!r.price.trim())return {...r,total:null,error:false};
  const q=amount(r.quantity,1000000),p=amount(r.price,100000000);
  // guard exact integer multiplication before converting hundredths to centavos
  if(!r.item.trim()||q===null||p===null||!Number.isSafeInteger(q*p)){invalid++;return {...r,total:null,error:true}}
  const subtotal=Math.round(q*p/100);if(!Number.isSafeInteger(subtotal+total)){invalid++;return {...r,total:null,error:true}}
  total+=subtotal;return {...r,total:subtotal,error:false};
 });return {values,total,invalid};
}
const fmt=c=>c===null?'—':new Intl.NumberFormat('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:2}).format(c/100);
export function csvExport(d){
 const calc=computeRows(d.rows);if(calc.invalid)throw Error('Corrige as linhas inválidas antes de exportar.');
 const quote=s=>'"'+String(s??'').replace(/^[\s]*[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
 return '\uFEFF'+[['Descrição','Quantidade','Preço unitário (MZN)','Subtotal (MZN)'],...calc.values.filter(r=>r.total!==null).map(r=>[r.item,r.quantity.replace(',','.'),r.price.replace(',','.'),(r.total/100).toFixed(2)]),['TOTAL','','',(calc.total/100).toFixed(2)]].map(r=>r.map(quote).join(';')).join('\r\n');
}
export function progress(d){
 const validTitle=!!d.title.trim(),complete=d.type==='sheet'?computeRows(d.rows).values.filter(r=>r.total!==null).length:d.sections.filter(s=>s.body.trim()).length;
 return {validTitle,complete,total:d.type==='sheet'?d.rows.length:d.sections.length,reviewed:Object.values(d.review).every(Boolean)};
}
export function textExport(d){
 const p=progress(d),tag=p.reviewed&&p.complete===p.total&&p.validTitle?'DOCUMENTO REVISTO PELO AUTOR':'RASCUNHO';
 const head=[d.title||TYPES[d.type].label,d.author,tag].filter(Boolean);
 if(d.type==='sheet')return head.join('\n')+'\n\n'+csvExport(d);
 return head.join('\n')+'\n\n'+d.sections.map(s=>s.title+'\n'+(s.body||'[Por preencher]')+(s.figure?'\nFigura: '+(s.figure.caption||'[Legenda por preencher]'):'')).join('\n\n');
}
export function docMarkup(d){
 const e=escapeHtml,p=progress(d);
 const reviewed=p.reviewed&&p.complete===p.total&&p.validTitle;
 const header='<header class="document-cover"><span class="doc-label">'+e(TYPES[d.type].label)+'</span><h1>'+e(d.title||'Sem título')+'</h1>'+(d.author?'<p>'+e(d.author)+'</p>':'')+(reviewed?'':'<p class="draft-tag">Rascunho • por completar ou rever</p>')+'</header>';
 if(d.type==='sheet'){
  const c=computeRows(d.rows);
  return header+'<section><table><thead><tr><th>Descrição</th><th>Quantidade</th><th>Preço unitário (MZN)</th><th>Subtotal (MZN)</th></tr></thead><tbody>'+c.values.map(r=>'<tr'+(r.error?' class="invalid"':'')+'><td>'+e(r.item||'—')+'</td><td>'+e(r.quantity||'—')+'</td><td>'+e(r.price||'—')+'</td><td>'+e(fmt(r.total))+'</td></tr>').join('')+'</tbody><tfoot><tr><th colspan="3">Total MZN'+(c.invalid?' (parcial)':'')+'</th><th>'+e(fmt(c.total))+'</th></tr></tfoot></table>'+(c.invalid?'<p>Existem linhas inválidas.</p>':'')+'</section>';
 }
 return header+(d.type==='ebook'||d.type==='monograph'?'<nav class="doc-toc"><h2>Índice</h2><ol>'+d.sections.map((s,i)=>'<li><a href="#section-'+i+'">'+e(s.title||'Secção')+'</a></li>').join('')+'</ol></nav>':'')+d.sections.map((s,i)=>'<section id="section-'+i+'" class="'+(d.type==='slides'?'slide':'doc-section')+'"><h2>'+e(s.title||'Secção sem título')+'</h2><div class="body">'+(s.body.trim()?e(s.body):'<span class="pending">[Por preencher]</span>')+'</div>'+(figureOK(s.figure)?'<figure><img alt="'+e(s.figure.caption||'Figura do autor')+'" src="'+s.figure.data+'"><figcaption>'+e(s.figure.caption||'[Legenda por preencher]')+'</figcaption></figure>':'')+'</section>').join('');
}
export const docCSS='*{box-sizing:border-box}body{margin:0;background:#eef4fa;color:#16304c;font:16px/1.65 system-ui,sans-serif}article.document{max-width:850px;margin:32px auto;background:#fff;padding:48px;box-shadow:0 10px 35px #16304c12;overflow-wrap:anywhere}.document-cover{border-bottom:4px solid #1465ba;padding-bottom:20px;margin-bottom:32px}.document-cover h1{font-size:2rem;line-height:1.2;color:#12395c}.doc-label,.draft-tag{font-size:.85rem;color:#24639c}.doc-section{margin:26px 0}.document h2{color:#164875;font-size:1.35rem}.body{white-space:pre-wrap}.document figure{margin:16px 0;text-align:center}.document img{max-width:100%;max-height:420px;object-fit:contain}.document figcaption,.pending{color:#64748b;font-size:.9rem}.doc-toc a{color:#164875}.document table{width:100%;border-collapse:collapse;font-size:.83rem;table-layout:fixed}.document td,.document th{padding:9px;border:1px solid #c6d7ea;text-align:left;overflow-wrap:anywhere}.document th{background:#e9f4ff}.invalid td{background:#fff0e6}.slide{aspect-ratio:16/9;border:1px solid #c6d7ea;padding:24px;margin:20px 0;overflow-wrap:anywhere;min-height:240px}.slide h2{font-size:1.6rem;border-bottom:2px solid #1465ba;padding-bottom:10px}.slide .body{font-size:1rem}.slide img{max-height:180px}@media(max-width:640px){article.document{margin:0;padding:20px}.document-cover h1{font-size:1.5rem}.slide{padding:12px}.document td,.document th{padding:4px;font-size:.72rem}}@media print{body{background:white}article.document{max-width:none;margin:0;padding:0;box-shadow:none}.doc-section{break-inside:auto}.document figure{break-inside:avoid}.slide{break-after:page;min-height:0;aspect-ratio:auto}.document-cover{break-inside:avoid}}';
export function htmlExport(d){return '<!doctype html><html lang="pt-MZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+escapeHtml(d.title||TYPES[d.type].label)+'</title><style>'+docCSS+'</style></head><body><article class="document">'+docMarkup(d)+'</article></body></html>'}
export function briefExport(d,lane){
 const instruction={structure:'Propõe apenas uma estrutura para o documento. Não inventes resultados ou fontes.',review:'Revê coerência, clareza, termos e lacunas. Não inventes citações, factos ou credenciais.',visual:'Sugere figuras e respectivos propósitos. Não cries evidência, dados ou imagens de resultados que não existam.'}[lane];
 if(!instruction)throw Error('Tarefa inválida.');
 return ['BRIEFING PARA COLABORAÇÃO EXTERNA (revê antes de partilhar)',instruction,'Tipo: '+TYPES[d.type].label,'Título: '+d.title,'Público: '+d.audience,'Objectivo: '+d.objective,'Requisitos: '+d.constraints,'Estrutura proposta: '+d.sections.map(s=>s.title).join('; '),'Não incluir informação pessoal ou confidencial. Solicitar identificação de suposições e fontes verificáveis.'].join('\n');
}
