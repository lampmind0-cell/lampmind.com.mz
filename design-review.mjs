// LampMind local design rules, adapted from the audited Unslop methodology.
// No provider, network, arbitrary script or claims of visual AI.
import {validateProject,editProject,editorialReview} from './website-visual-state.mjs';
export function reviewDesign(p){
 const q=validateProject(p),visible=q.sections.filter(x=>x.visible),hero=visible.find(x=>x.kind==='hero'),fixes=[],notes=[];
 const add=(code,title,detail,change)=>fixes.push({code,title,detail,change});
 const direction=q.type==='portfolio'?'Editorial: deixa o trabalho visual falar.':q.type==='educacao'?'Didáctica: conduz a leitura por etapas e acções claras.':'Comercial: proposta clara, prova relevante e próximo passo explícito.';
 if(hero){
  if(!hero.image&&q.layout==='split')add('hero-center','Centralizar o destaque sem fotografia','Adopta uma composição central explícita para um destaque sem fotografia; preserva títulos e texto.',{id:'brand',field:'layout',value:'centered'});
  if(hero.title.length>65)notes.push('Título principal extenso. Experimenta uma frase mais curta sem perder o significado.');
  if(!hero.body.trim())notes.push('Acrescenta uma frase que explique o benefício para o visitante.');
  if(!hero.cta.trim())notes.push('Pensa num próximo passo pertinente, se o website tiver um destino útil.');
  if(hero.image&&!hero.alt.trim())notes.push('Descreve a fotografia principal para quem não a consegue ver.');
 }else notes.push('Avalia se o website precisa de uma abertura que explique imediatamente o objectivo.');
 for(const s of visible){
  if(s.kind==='cards'){
   const allText=s.cards.length>=3&&s.cards.every(c=>!c.image&&c.body.trim()),allPhoto=s.cards.length>=3&&s.cards.every(c=>c.image&&c.alt.trim());
   if(s.variant==='default'&&allText)add('list:'+s.id,'Organizar '+s.title+' em lista editorial','Leitura contínua para conteúdos textuais, em vez de cartões repetidos.',{id:s.id,field:'variant',value:'list'});
   if(s.variant==='default'&&allPhoto&&q.type==='portfolio')add('gallery:'+s.id,'Dar mais espaço às imagens em '+s.title,'Uma galeria é adequada quando todos os trabalhos têm fotografias descritivas.',{id:s.id,field:'variant',value:'gallery'});
   if(s.cards.some(c=>!c.body.trim()))notes.push('Em '+s.title+', verifica se cada item tem informação suficiente.');
   if(s.cards.some(c=>c.image&&!c.alt.trim()))notes.push('Em '+s.title+', há fotografias sem descrição de acessibilidade.');
  }
  if(s.image&&!s.alt.trim()&&s!==hero)notes.push('Descreve a fotografia de '+(s.title||s.id)+'.');
  if(s.navLabel.length>20)notes.push('Encurta o rótulo de navegação «'+s.navLabel+'» e confirma no telefone.');
  if(s.body.length>400)notes.push('Revê a densidade de texto em '+(s.title||s.id)+': pode beneficiar de parágrafos mais curtos.');
 }
 if(visible.filter(s=>s.navLabel.trim()).length>5)notes.push('Confirma a navegação em telefone: há mais de cinco destinos.');
 if(q.brand.length>35)notes.push('Confirma o encaixe do nome da marca em ecrãs estreitos.');
 for(const x of editorialReview(q).issues){const msg=x.message;if(!notes.includes(msg))notes.push(msg)}
 return {direction,fixes,notes:[...new Set(notes)],checks:['Confirma a composição em computador, tablet e telefone.','Confirma direitos sobre imagens, exactidão das informações e acesso por teclado.']};
}
export function applyDesignFix(p,code){const q=validateProject(p),r=reviewDesign(q).fixes.find(x=>x.code===code);if(!r)throw Error('Esta melhoria já não se aplica ao projecto.');return editProject(q,r.change.id,r.change.field,r.change.value)}
