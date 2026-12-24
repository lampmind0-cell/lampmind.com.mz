import {themes} from './website-generator.mjs';
import {validateProject,imageData} from './website-visual-state.mjs';
const source='./assets/website-gallery/';
export const gallery=Object.freeze([
 {id:'retalho',sector:'Retalho',brand:'Ateliê Forma',theme:'terracota',type:'negocio',title:'Peças com identidade',intro:'Explora uma colecção pensada para o quotidiano.',offer:'Vestuário\nAcessórios\nNovidades',cta:'Explorar colecção',contact:'Explora estilos e considera as peças que combinam contigo.',alt:'Cabides com casacos numa colecção de vestuário'},
 {id:'restaurante',sector:'Restaurante',brand:'Mesa & Brasa',theme:'bordeaux',type:'negocio',title:'À mesa, sem pressa.',intro:'Descobre uma cozinha inspirada em sabores e encontros.',offer:'Entradas\nPratos principais\nSobremesas',cta:'Ver ementa',contact:'Descobre combinações de sabores para cada ocasião.',alt:'Prato de comida apresentado numa mesa de madeira'},
 {id:'portfolio',sector:'Portefólio',brand:'Estúdio Linha',theme:'editorial',type:'portfolio',title:'Espaços que contam histórias.',intro:'Um portefólio de design e ideias com carácter.',offer:'Interiores\nConceitos\nProjectos de espaço',cta:'Explorar projectos',contact:'Explora as possibilidades de design para diferentes espaços.',alt:'Interior minimalista com mesa e decoração'},
 {id:'empresa',sector:'Empresa',brand:'Horizonte Consultoria',theme:'corporativo',type:'negocio',title:'Clareza para novas decisões.',intro:'Apresenta a tua empresa e os seus serviços com confiança.',offer:'Consultoria\nPlaneamento\nAcompanhamento',cta:'Conhecer serviços',contact:'Reflecte sobre os desafios e prioridades do teu negócio.',alt:'Espaço de trabalho claro com mesa e sofá'},
 {id:'formacao',sector:'Formação',brand:'Academia Raiz',theme:'salvia',type:'educacao',title:'Aprender, um passo de cada vez.',intro:'Um espaço para conhecer conteúdos e desenvolver competências.',offer:'Conteúdos de estudo\nActividades práticas\nRecursos de aprendizagem',cta:'Ver conteúdos',contact:'Escolhe o tema que pretendes aprofundar.',alt:'Caderno e caneta sobre uma superfície'},
 {id:'engenharia',sector:'Engenharia',brand:'Núcleo Técnico',theme:'industrial',type:'portfolio',title:'Da ideia à solução.',intro:'Apresenta estudos, projectos e soluções técnicas.',offer:'Máquinas eléctricas\nEstudos técnicos\nAutomação',cta:'Ver soluções',contact:'Conhece abordagens de estudo e desenvolvimento técnico.',alt:'Dois motores eléctricos montados em suportes de laboratório'}
]);
export const imageURL=id=>{if(!gallery.some(x=>x.id===id))throw Error('Modelo inválido.');return source+id+'.webp'};
export async function templateProject(id,fetcher=fetch){
 const t=gallery.find(x=>x.id===id);if(!t)throw Error('Modelo inválido.');
 const r=await fetcher(imageURL(id));if(!r.ok)throw Error('Não foi possível carregar a fotografia do modelo.');
 const blob=await r.blob();if(blob.type!=='image/webp'||blob.size>250000)throw Error('Fotografia inválida.');
 const data=await new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(blob)});
 imageData(data);
 return validateProject({brand:t.brand,theme:t.theme,type:t.type,logo:'',sections:[
 {id:'inicio',kind:'hero',title:t.title,body:t.intro,image:data,alt:t.alt,cta:t.cta,target:'oferta'},
 {id:'oferta',kind:'cards',title:t.sector==='Restaurante'?'Ementa':t.sector==='Retalho'?'Colecção':t.sector==='Formação'?'Conteúdos':'Projectos e serviços',body:t.offer,image:'',alt:'',cta:'',target:''},
 {id:'contacto',kind:'text',title:'Próximos passos',body:t.contact,image:'',alt:'',cta:'',target:''}
 ]});
}
export function renderGallery(root,onSelect){
 for(const t of gallery){const a=document.createElement('article');a.className='gallery-card';a.dataset.template=t.id;const theme=themes[t.theme];a.style.setProperty('--g-accent',theme.accent);a.style.setProperty('--g-ink',theme.ink);a.style.setProperty('--g-bg',theme.bg);
 const mini=document.createElement('div');mini.className='gallery-mini';const nav=document.createElement('div');nav.className='gallery-mini-nav';nav.textContent=t.brand;const body=document.createElement('div');body.className='gallery-mini-body';const image=document.createElement('img');image.src=imageURL(t.id);image.alt=t.alt;image.loading='lazy';image.width=1200;image.height=800;const info=document.createElement('div');const title=document.createElement('strong');title.textContent=t.title;const desc=document.createElement('span');desc.textContent=t.intro;info.append(title,desc);body.append(image,info);mini.append(nav,body);
 const label=document.createElement('h2');label.textContent=t.sector;const button=document.createElement('button');button.type='button';button.textContent='Usar como ponto de partida';button.setAttribute('aria-label','Usar '+t.sector+' como ponto de partida');button.addEventListener('click',()=>onSelect(t.id,button));const details=document.createElement('div');details.className='gallery-card-info';details.append(label,button);a.append(mini,details);root.append(a)
 }
}
