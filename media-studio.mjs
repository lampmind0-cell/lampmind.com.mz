import {bindModelExit} from './model-exit.mjs';
import{SIZES,CATEGORIES,newDesign,validate,resizeDesign,addLayer,svgMarkup,esc,exportWarnings,color}from './media-model.mjs';
const $=id=>document.getElementById(id);let d=newDesign('social'),selected=d.layers.find(l=>l.type==='text')?.id||d.layers[0].id,dirty=false;
let current=JSON.stringify(d),undo=[],redo=[],timer=null,drag=null;
const note=t=>{$('notice').textContent=t};
function stateButtons(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function record(){clearTimeout(timer);timer=null;const s=JSON.stringify(d);if(s!==current){undo.push(current);redo=[];current=s;dirty=true;let size=undo.reduce((a,b)=>a+b.length,0);while(undo.length>18||size>12e6)size-=undo.shift().length}stateButtons()}
function schedule(){clearTimeout(timer);timer=setTimeout(record,380)}
function reset(){clearTimeout(timer);timer=null;undo=[];redo=[];current=JSON.stringify(d);dirty=false;stateButtons()}
function restore(which){record();const a=which==='undo'?undo:redo,b=which==='undo'?redo:undo;if(!a.length)return;b.push(JSON.stringify(d));d=validate(JSON.parse(a.pop()));current=JSON.stringify(d);if(!d.layers.some(l=>l.id===selected))selected=d.layers[0]?.id;dirty=true;render();note(which==='undo'?'Alteração desfeita.':'Alteração refeita.')}
const sel=()=>d.layers.find(l=>l.id===selected);
function stage(){const svg=svgMarkup(d,selected,true);$('stage').innerHTML=svg;$('dimension').textContent=d.w+' × '+d.h+' px';$('warnings').textContent=exportWarnings(d).join('\n')}
const typ=l=>l.type==='text'?'Texto':l.type==='shape'?'Forma':'Imagem';
function layers(){ $('layers').innerHTML=[...d.layers].reverse().map(l=>'<button type="button" class="layer" data-select="'+esc(l.id)+'" aria-pressed="'+(selected===l.id)+'"><span>'+esc(l.name)+'</span><small>'+typ(l)+'</small></button>').join('')}
function field(k,label,value,kind='number',extra=''){return '<div><label for="prop-'+k+'">'+esc(label)+'</label><input id="prop-'+k+'" data-prop="'+k+'" type="'+kind+'" value="'+esc(value)+'" '+extra+'></div>'}
function options(k,label,values,v){return '<div><label for="prop-'+k+'">'+esc(label)+'</label><select id="prop-'+k+'" data-prop="'+k+'">'+values.map(([a,b])=>'<option value="'+esc(a)+'" '+(String(a)===String(v)?'selected':'')+'>'+esc(b)+'</option>').join('')+'</select></div>'}
function props(){
 const l=sel();if(!l){$('properties').innerHTML='';return}
 let h='<section class="props"><h2>'+esc(typ(l))+' seleccionado</h2>'+field('name','Nome da camada',l.name,'text','maxlength="80"');
 h+='<div class="grid2">'+field('x','Posição X',Math.round(l.x),'number','step="1"')+field('y','Posição Y',Math.round(l.y),'number','step="1"')+field('w','Largura',Math.round(l.w),'number','min="20" step="1"')+field('h','Altura',Math.round(l.h),'number','min="20" step="1"')+'</div>';
 if(l.type==='text')h+='<label for="prop-text">Texto</label><textarea id="prop-text" data-prop="text" maxlength="1200">'+esc(l.text)+'</textarea><div class="grid2">'+field('size','Tamanho',Math.round(l.size),'number','min="12"')+field('fill','Cor do texto',l.fill,'color')+'</div>'+options('align','Alinhamento',[['start','Esquerda'],['middle','Centro'],['end','Direita']],l.align)+options('weight','Peso',[['400','Normal'],['600','Seminegrito'],['700','Negrito'],['800','Muito negrito']],l.weight);
 if(l.type==='shape')h+=field('fill','Cor da forma',l.fill,'color')+options('kind','Forma',[['rect','Rectângulo'],['ellipse','Elipse']],l.kind)+field('radius','Cantos arredondados',Math.round(l.radius),'number','min="0"');
 if(l.type==='image')h+='<label for="imageFile">Imagem própria (PNG, JPEG ou WebP, até 5 MB)</label><input type="file" id="imageFile" accept="image/png,image/jpeg,image/webp">'+options('fit','Enquadramento',[['cover','Preencher'],['contain','Ajustar sem cortar']],l.fit)+options('mask','Moldura',[['rect','Rectangular'],['circle','Circular']],l.mask)+(l.data?'<button type="button" data-remove-image class="secondary">Retirar imagem</button>':'<p>O espaço vazio não é incluído no PNG final.</p>');
 h+='<div class="row-actions"><button type="button" data-order="up" class="secondary">Trazer à frente</button><button type="button" data-order="down" class="secondary">Enviar atrás</button><button type="button" data-duplicate class="secondary">Duplicar</button><button type="button" data-remove class="secondary">Eliminar</button></div></section>';$('properties').innerHTML=h;
}
function render(){ $('templates').innerHTML=Object.entries(CATEGORIES).map(([k,v])=>'<button type="button" class="template" data-template="'+k+'" aria-pressed="'+(d.kind===k)+'"><strong>'+esc(v.label)+'</strong><small>'+esc(v.desc)+'</small></button>').join('');$('format').innerHTML=Object.entries(SIZES).map(([k,v])=>'<option value="'+k+'" '+(k===d.preset?'selected':'')+'>'+esc(v.label)+'</option>').join('');$('background').value=d.bg;layers();props();stage();stateButtons();}
function choose(id,redraw=true){if(!d.layers.some(l=>l.id===id))return;selected=id;if(redraw){layers();props();stage()}}
$('templates').addEventListener('click',e=>{const b=e.target.closest('[data-template]');if(!b||b.dataset.template===d.kind)return;record();if(dirty&&!confirm('Mudar o modelo substitui a composição actual. Guardaste o projecto?'))return;d=newDesign(b.dataset.template);selected=d.layers.find(l=>l.type==='text')?.id||d.layers[0].id;reset();render()});
$('format').onchange=e=>{record();d=resizeDesign(d,e.target.value);record();render()};
$('background').oninput=e=>{d.bg=color(e.target.value);schedule();stage()};
document.querySelector('.left').addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;try{record();selected=addLayer(d,b.dataset.add);record();render()}catch(err){note(err.message)}});
$('layers').addEventListener('click',e=>{const b=e.target.closest('[data-select]');if(b)choose(b.dataset.select)});
$('properties').addEventListener('input',e=>{
 const t=e.target,k=t.dataset.prop,l=sel();if(!k||!l)return;
 if(['x','y','w','h','size','radius','weight'].includes(k)){const v=Number(t.value);if(!Number.isFinite(v))return;l[k]=v}
 else if(k==='fill')l[k]=color(t.value,l.fill);else if(['name','text'].includes(k))l[k]=t.value.slice(0,k==='name'?80:1200);else if(['kind','fit','mask','align'].includes(k))l[k]=t.value;
 d=validate(d);schedule();stage();if(k==='name')layers();
});
$('properties').addEventListener('change',async e=>{
 if(e.target.id!=='imageFile'){record();return}
 const l=sel(),file=e.target.files?.[0];if(!l||l.type!=='image'||!file)return;const id=l.id;
 try{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024||file.size===0)throw Error('Escolhe PNG, JPEG ou WebP até 5 MB.');
 const b=new Uint8Array(await file.slice(0,16).arrayBuffer()),ascii=(a,z)=>String.fromCharCode(...b.slice(a,z));
 if(!((file.type==='image/png'&&b[0]===137&&ascii(1,4)==='PNG')||(file.type==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255)||(file.type==='image/webp'&&ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')))throw Error('Formato de imagem inválido.');
 const bmp=await createImageBitmap(file);let data;
 try{if(!bmp.width||!bmp.height||bmp.width*bmp.height>16e6)throw Error('Dimensões de imagem demasiado grandes.');const scale=Math.min(1,1600/bmp.width,1600/bmp.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/png')}finally{bmp.close()}
 if(data.length>5e6||d.layers.reduce((n,x)=>n+(x.id!==id?x.data?.length||0:0),0)+data.length>8e6)throw Error('Limite de imagens do projecto excedido.');
 const target=d.layers.find(x=>x.id===id);if(!target||target.type!=='image')throw Error('O elemento mudou entretanto.');record();target.data=data;record();render();note('Imagem incorporada localmente. Ajusta o enquadramento.');
 }catch(err){note(err.message||'Imagem inválida.')}
});
$('properties').addEventListener('click',e=>{const b=e.target.closest('button'),l=sel();if(!b||!l)return;record();const i=d.layers.indexOf(l);
 if(b.dataset.order){const j=i+(b.dataset.order==='up'?1:-1);if(j>=0&&j<d.layers.length){[d.layers[i],d.layers[j]]=[d.layers[j],d.layers[i]]}}
 if(b.dataset.remove!==undefined&&d.layers.length>1){d.layers.splice(i,1);selected=d.layers[Math.min(i,d.layers.length-1)].id}
 if(b.dataset.duplicate!==undefined){if(d.layers.length>=32)return note('Limite de 32 elementos.');if(l.data&&d.layers.reduce((n,x)=>n+(x.data?.length||0),0)+l.data.length>8e6)return note('Limite de imagens atingido.');const clone={...l,id:crypto.randomUUID(),name:l.name+' (cópia)',x:l.x+20,y:l.y+20};d.layers.splice(i+1,0,clone);selected=clone.id}
 if(b.dataset.removeImage!==undefined)l.data='';
 d=validate(d);record();render();
});
function point(e){const svg=$('stage').querySelector('svg'),p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
$('stage').addEventListener('pointerdown',e=>{const layer=e.target.closest('[data-layer]');if(!layer)return;e.preventDefault();record();choose(layer.dataset.layer,false);const l=sel(),p=point(e);drag={id:l.id,ox:l.x,oy:l.y,x:p.x,y:p.y,pointer:e.pointerId};$('stage').setPointerCapture(e.pointerId);$('stage').focus();layers();props();stage()});
$('stage').addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;const p=point(e),l=d.layers.find(x=>x.id===drag.id);if(!l)return;l.x=Math.max(-d.w,Math.min(d.w,drag.ox+p.x-drag.x));l.y=Math.max(-d.h,Math.min(d.h,drag.oy+p.y-drag.y));stage();const x=$('prop-x'),y=$('prop-y');if(x)x.value=Math.round(l.x);if(y)y.value=Math.round(l.y)});
function stopDrag(){if(drag){drag=null;record();render()}}$('stage').addEventListener('pointerup',stopDrag);$('stage').addEventListener('pointercancel',stopDrag);$('stage').addEventListener('dblclick',e=>{const l=sel();if(l?.type==='text')$('prop-text')?.focus()});
$('stage').addEventListener('keydown',e=>{const l=sel();if(!l||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();record();const t=e.shiftKey?10:1;if(e.key==='ArrowLeft')l.x-=t;if(e.key==='ArrowRight')l.x+=t;if(e.key==='ArrowUp')l.y-=t;if(e.key==='ArrowDown')l.y+=t;d=validate(d);record();render()});
$('undo').onclick=()=>restore('undo');$('redo').onclick=()=>restore('redo');
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
$('save').onclick=()=>{record();download(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),'LampMind-'+d.kind+'.json');dirty=false;note('Projecto editável preparado.')}
$('import').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>9e6)throw Error('Projecto demasiado grande.');const next=validate(JSON.parse(await f.text()));record();if(dirty&&!confirm('Substituir a composição actual?'))return;d=next;selected=d.layers[0].id;reset();render();note('Projecto aberto localmente.')}catch(err){note(err.message)}finally{e.target.value=''}};
async function png(){
 record();const warnings=exportWarnings(d);if(warnings.length&&!confirm('Existem elementos por ajustar. Pretendes descarregar o PNG mesmo assim?\n'+warnings.join('\n')))return;
 let url;try{const svg=svgMarkup(d,null,false);url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=d.w;canvas.height=d.h;canvas.getContext('2d').drawImage(img,0,0,d.w,d.h);const b=await new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(Error('PNG indisponível.')),'image/png'));download(b,'LampMind-'+d.kind+'-'+d.w+'x'+d.h+'.png');note('PNG preparado nas dimensões seleccionadas.')}catch(err){note('Não foi possível preparar o PNG: '+err.message)}finally{if(url)URL.revokeObjectURL(url)}
}
$('export').onclick=png;$('print').onclick=()=>{const warnings=exportWarnings(d);if(warnings.length&&!confirm('Existem elementos por ajustar. Continuar para impressão?'))return;$('stage').innerHTML=svgMarkup(d,null,false);window.print();stage()};
render();

bindModelExit(()=>{record();return dirty},'Tens alterações no design que não foram guardadas em JSON. Voltar sem guardar?');
