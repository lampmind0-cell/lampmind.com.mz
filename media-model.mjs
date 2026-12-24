const COLORS=['#102A43','#155DA6','#EFF6FB','#FFFFFF','#F6A63A','#0F766E'];
export const SIZES={square:{label:'Post quadrado · 1080 × 1080',w:1080,h:1080},portrait:{label:'Post vertical · 1080 × 1350',w:1080,h:1350},story:{label:'Story · 1080 × 1920',w:1080,h:1920},banner:{label:'Banner · 1920 × 1080',w:1920,h:1080},flyer:{label:'Panfleto A5 · 1240 × 1748',w:1240,h:1748},cover:{label:'Capa · 1080 × 1620',w:1080,h:1620}};
export const CATEGORIES={invite:{label:'Convite',desc:'Evento, aniversário ou encontro',size:'square'},flyer:{label:'Panfleto',desc:'Serviços e contacto',size:'flyer'},poster:{label:'Cartaz',desc:'Divulgação de evento ou campanha',size:'portrait'},social:{label:'Publicação',desc:'Post para redes sociais',size:'square'},cover:{label:'Capa',desc:'E-book, catálogo ou trabalho',size:'cover'},banner:{label:'Banner',desc:'Destaque horizontal',size:'banner'},product:{label:'Produto',desc:'Apresentação de oferta ou artigo',size:'portrait'},company:{label:'Empresa',desc:'Apresentação institucional',size:'banner'}};
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export const color=(v,fallback='#FFFFFF')=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:fallback;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,Number.isFinite(n)?n:a));
const finite=(n,f=0)=>typeof n==='number'&&Number.isFinite(n)?n:f;
const text=(name,value,x,y,w,h,size,fill='#102A43',align='start',weight=700)=>({id:uid(),type:'text',name,text:value,x,y,w,h,size,fill,align,weight});
const shape=(name,x,y,w,h,fill,kind='rect',radius=0)=>({id:uid(),type:'shape',name,x,y,w,h,fill,kind,radius});
const image=(name,x,y,w,h)=>({id:uid(),type:'image',name,x,y,w,h,data:'',fit:'cover',mask:'rect'});
// Normalized coordinates in percent of whole artwork. Every layout uses only authored geometric
// components and editable placeholder copy. No third-party stock art, fake products or photos.
export function newDesign(kind){
 if(!Object.hasOwn(CATEGORIES,kind))throw Error('Modelo inválido.');
 const preset=CATEGORIES[kind].size,{w,h}=SIZES[preset],s=Math.min(w,h)/100;
 const T=(n,v,X,Y,W,H,F,c,a,wt)=>text(n,v,w*X/100,h*Y/100,w*W/100,h*H/100,s*F,c,a,wt);
 const R=(n,X,Y,W,H,c,k='rect',r=0)=>shape(n,w*X/100,h*Y/100,w*W/100,h*H/100,c,k,s*r);
 const I=(n,X,Y,W,H)=>image(n,w*X/100,h*Y/100,w*W/100,h*H/100);
 const blue='#155DA6',dark='#102A43',cream='#FFF6E8',teal='#0F766E',white='#FFFFFF';
 let bg=white,layers=[];
 switch(kind){
 case 'invite':bg=cream;layers=[R('Círculo decorativo',-7,-10,38,38,'#F6D59A','ellipse'),R('Faixa inferior',0,83,100,17,dark),R('Linha',12,22,76,1,'#D39E5A'),T('Anfitrião','CONVITE ESPECIAL',12,10,76,10,3.8,teal,'middle',700),T('Título','O seu evento',10,29,80,23,8.7,dark,'middle',800),T('Data','Data · Hora',12,57,76,8,4.2,teal,'middle',700),T('Local','Local do evento',12,68,76,10,3.6,dark,'middle',500),T('Contacto','Confirme a sua presença',10,87,80,8,3.7,white,'middle',700)];break;
 case 'flyer':bg='#F2F7FB';layers=[R('Cabeçalho',0,0,100,35,blue),R('Rodapé',0,89,100,11,dark),T('Marca','A SUA MARCA',8,5,84,5,3.4,white,'start',700),T('Título','Soluções para o seu negócio',8,13,84,18,7.5,white,'start',800),I('Fotografia',8,40,84,25),T('Benefícios','Apresente as suas principais vantagens.',8,69,84,13,4.6,dark,'start',600),T('Contacto','Contacto · Endereço',8,92,84,5,3.5,white,'start',700)];break;
 case 'poster':bg=dark;layers=[R('Destaque',0,0,100,11,'#1D6DB5'),R('Círculo',65,-8,45,36,'#1D6DB5','ellipse'),T('Categoria','UMA NOVA EXPERIÊNCIA',8,4,84,6,3.5,white,'start',800),T('Título','O seu evento',8,17,84,22,10,white,'start',800),I('Imagem do evento',8,43,84,30),R('Etiqueta',8,78,84,12,'#F6A63A','rect',1.4),T('Data','Data · Hora · Local',13,81,74,7,4.6,dark,'middle',800),T('Contacto','Informações e inscrições',8,92,84,5,3.4,white,'middle',500)];break;
 case 'social':bg='#E5F2F8';layers=[R('Área principal',0,0,100,66,teal),R('Círculo',73,48,45,45,'#9DD9CF','ellipse'),T('Marca','A SUA MARCA',8,7,84,7,3.5,white,'start',700),T('Título','Uma ideia para hoje',8,20,84,27,8.5,white,'start',800),R('Linha',8,57,25,1,white),T('Mensagem','Partilhe algo útil com o seu público.',8,73,78,15,4.5,dark,'start',600),T('CTA','Saiba mais',8,89,80,6,3.5,teal,'start',800)];break;
 case 'cover':bg='#F5EFE3';layers=[R('Bloco',0,0,100,44,dark),R('Coluna',0,44,6,56,'#C79342'),T('Categoria','GUIA PRÁTICO',10,7,80,5,3.7,'#E7C985','start',700),T('Título','Título da publicação',10,16,80,23,8.6,white,'start',800),I('Ilustração da capa',13,48,74,31),T('Subtítulo','Uma leitura para aprender e aplicar',11,82,78,9,4.1,dark,'middle',500),T('Autor','Nome do autor',11,93,78,5,3.4,dark,'middle',700)];break;
 case 'banner':bg=dark;layers=[R('Bloco direito',59,0,41,100,blue),R('Círculo decorativo',70,-28,53,100,'#2678C0','ellipse'),T('Marca','A SUA MARCA',5,10,50,8,3.6,'#9ED4FF','start',700),T('Título','Uma mensagem de destaque',5,23,49,40,8.4,white,'start',800),T('Subtítulo','Descreva o que pretende comunicar',5,66,49,13,4.0,white,'start',500),R('Botão',5,83,23,9,'#F6A63A','rect',1.0),T('Chamada','Saiba mais',6,84,21,7,3.4,dark,'middle',800),I('Imagem de destaque',63,15,32,70)];break;
 case 'product':bg='#F5F8FA';layers=[R('Faixa',0,0,100,22,blue),T('Marca','A SUA MARCA',7,4,86,5,3.4,white,'start',700),T('Título','Nome do produto',7,10,86,10,7.0,white,'start',800),I('Fotografia do produto',8,28,84,43),R('Etiqueta',8,76,84,10,dark,'rect',1.3),T('Preço','Preço a indicar',13,79,74,7,4.8,white,'middle',800),T('Descrição','Descreva as características do produto.',8,88,84,9,3.0,dark,'start',600)];break;
 case 'company':bg='#F0F5FA';layers=[R('Painel esquerdo',0,0,55,100,dark),R('Linha',5,19,15,1,'#59AFE6'),T('Marca','NOME DA EMPRESA',5,8,45,7,3.7,'#9ED4FF','start',800),T('Título','Conheça o nosso trabalho',5,29,45,37,8.0,white,'start',800),T('Mensagem','Missão · Serviços · Contacto',5,75,45,11,3.7,white,'start',600),I('Logótipo ou imagem',61,14,33,72)];break;
 }
 return {version:1,kind,preset,w,h,bg,layers};
}
export function validate(d){
 if(!d||d.version!==1||!Object.hasOwn(CATEGORIES,d.kind)||!Object.hasOwn(SIZES,d.preset)||!Array.isArray(d.layers)||!d.layers.length||d.layers.length>32)throw Error('Projecto inválido.');
 const {w,h}=SIZES[d.preset],ids=new Set();let imageTotal=0;
 const layers=d.layers.map(l=>{
  if(!l||!['text','shape','image'].includes(l.type))throw Error('Camada inválida.');
  let id=typeof l.id==='string'&&/^[a-zA-Z0-9-]{8,64}$/.test(l.id)&&!ids.has(l.id)?l.id:uid();ids.add(id);
  const b={id,type:l.type,name:String(l.name||'Elemento').slice(0,80),x:clamp(finite(l.x),-w,w),y:clamp(finite(l.y),-h,h),w:clamp(finite(l.w,100),20,w*2),h:clamp(finite(l.h,100),20,h*2)};
  if(l.type==='text')return {...b,text:String(l.text??'').slice(0,1200),size:clamp(finite(l.size,48),12,Math.min(w,h)*.24),fill:color(l.fill,'#102A43'),align:['start','middle','end'].includes(l.align)?l.align:'start',weight:[400,500,600,700,800].includes(l.weight)?l.weight:700};
  if(l.type==='shape')return {...b,fill:color(l.fill),kind:l.kind==='ellipse'?'ellipse':'rect',radius:clamp(finite(l.radius),0,Math.min(b.w,b.h)/2)};
  let data=typeof l.data==='string'&&/^(data:image\/png;base64,)[A-Za-z0-9+/]+={0,2}$/.test(l.data)&&l.data.length<=5e6?l.data:'';
  imageTotal+=data.length;if(imageTotal>8e6)throw Error('Imagens demasiado grandes no projecto.');
  return {...b,data,fit:l.fit==='contain'?'contain':'cover',mask:l.mask==='circle'?'circle':'rect'};
 });
 return {version:1,kind:d.kind,preset:d.preset,w,h,bg:color(d.bg),layers};
}
export function resizeDesign(d,preset){
 if(!Object.hasOwn(SIZES,preset))throw Error('Formato inválido.');const {w,h}=SIZES[preset],sx=w/d.w,sy=h/d.h,s=Math.min(sx,sy);
 return validate({...d,preset,w,h,layers:d.layers.map(l=>({...l,x:l.x*sx,y:l.y*sy,w:l.w*sx,h:l.h*sy,...(l.type==='text'?{size:l.size*s}:l.type==='shape'?{radius:l.radius*s}:{})}))});
}
export function addLayer(d,type){
 if(d.layers.length>=32)throw Error('Limite de 32 elementos.');
 const {w,h}=d,s=Math.min(w,h);const l=type==='text'?text('Novo texto','Escreve aqui',w*.14,h*.4,w*.72,h*.2,s*.05):type==='shape'?shape('Nova forma',w*.24,h*.36,w*.52,h*.28,'#155DA6','rect',s*.02):type==='image'?image('Imagem própria',w*.2,h*.25,w*.6,h*.5):null;
 if(!l)throw Error('Elemento inválido.');d.layers.push(l);return l.id;
}
// conservative width estimate keeps text within layer; real font metrics differ slightly.
function wrapText(value,maxChars,maxLines){
 const rows=[];for(const p of value.replace(/\r\n?/g,'\n').split('\n')){const words=p.split(/\s+/),line=[];let len=0;for(let word of words){
  while(word.length>maxChars){if(line.length){rows.push(line.join(' '));line.length=0;len=0}rows.push(word.slice(0,maxChars));word=word.slice(maxChars)}
  if(len+word.length+(line.length?1:0)>maxChars&&line.length){rows.push(line.join(' '));line.length=0;len=0}
  if(word){line.push(word);len+=word.length+(line.length>1?1:0)}
 }rows.push(line.join(' '))}
 const overflow=rows.length>maxLines;const lines=rows.slice(0,maxLines);if(overflow&&lines.length)lines[lines.length-1]=lines[lines.length-1].slice(0,Math.max(1,maxChars-1))+'…';return {lines,overflow};
}
export function textLayout(l){return wrapText(l.text,Math.max(1,Math.floor(l.w/(l.size*.60))),Math.max(1,Math.floor(l.h/(l.size*1.2))))}
const round=n=>Math.round(n*100)/100;
export function svgMarkup(d,selected=null,preview=false){
 const e=esc;let defs='',art='<rect width="'+d.w+'" height="'+d.h+'" fill="'+color(d.bg)+'"/>';
 d.layers.forEach((l,i)=>{
 const x=round(l.x),y=round(l.y),w=round(l.w),h=round(l.h),cid='clip-'+i;
 let frag='';
 if(l.type==='shape')frag=l.kind==='ellipse'?'<ellipse cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" rx="'+w/2+'" ry="'+h/2+'" fill="'+color(l.fill)+'"/>':'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+round(l.radius)+'" fill="'+color(l.fill)+'"/>';
 if(l.type==='image'){
  if(l.data){defs+='<clipPath id="'+cid+'">'+(l.mask==='circle'?'<ellipse cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" rx="'+Math.min(w,h)/2+'" ry="'+Math.min(w,h)/2+'"/>':'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>')+'</clipPath>';frag='<image x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" href="'+l.data+'" preserveAspectRatio="'+(l.fit==='contain'?'xMidYMid meet':'xMidYMid slice')+'" clip-path="url(#'+cid+')"/>'}
  else if(preview)frag='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="#D9E7F0" stroke="#7899B3" stroke-dasharray="12 9"/><text x="'+(x+w/2)+'" y="'+(y+h/2)+'" dominant-baseline="middle" text-anchor="middle" fill="#416580" font-size="'+Math.min(w,h)*.07+'" font-family="Arial, sans-serif">Adicionar imagem</text>';
 }
 if(l.type==='text'){
  const layout=textLayout(l),tx=l.align==='middle'?x+w/2:l.align==='end'?x+w:x,ty=y+l.size*.87;
  defs+='<clipPath id="'+cid+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath>';
  frag='<text x="'+tx+'" y="'+ty+'" fill="'+color(l.fill)+'" font-family="Arial, sans-serif" font-size="'+round(l.size)+'" font-weight="'+l.weight+'" text-anchor="'+l.align+'" clip-path="url(#'+cid+')">'+layout.lines.map((line,j)=>'<tspan x="'+tx+'" dy="'+(j===0?0:round(l.size*1.2))+'">'+e(line)+'</tspan>').join('')+'</text>';
 }
 if(preview){art+='<g data-layer="'+e(l.id)+'" style="cursor:move"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="transparent" pointer-events="all"/>'+frag+'</g>';if(l.id===selected)art+='<rect pointer-events="none" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="#2DB5FF" stroke-width="'+Math.max(3,d.w/300)+'" stroke-dasharray="12 8"/>'}else art+=frag;
 });
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+d.w+' '+d.h+'" width="'+d.w+'" height="'+d.h+'" role="img" aria-label="Composição gráfica"><defs>'+defs+'</defs>'+art+'</svg>';
}
export function exportWarnings(d){return d.layers.filter(l=>l.type==='image'&&!l.data).map(l=>l.name+': imagem por inserir').concat(d.layers.filter(l=>l.type==='text'&&textLayout(l).overflow).map(l=>l.name+': texto excede o espaço. Ajusta tamanho, conteúdo ou posição.'))}
