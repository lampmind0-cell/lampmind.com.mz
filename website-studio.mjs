import {installWebsiteConversation} from './website-conversation-ui.mjs';
import {installV7Flow} from './website-v7-flow.mjs';
import {createEditablePreview} from './website-preview-edit.mjs';
import {startGuide,labels,labelGallery} from './website-guide.mjs';
import {bindModelExit} from './model-exit.mjs';
import {reviewDesign,applyDesignFix} from './design-review.mjs';
import {gallery,renderGallery,templateProject} from './website-gallery.mjs';
import {themes} from './website-generator.mjs';
import {readLocalReference} from './reference-files.mjs';
import {decodeVisual,encodeVisual,makeProject,validateProject,editProject,moveSection,addSection,removeSection,selectionMetadata,visualHTML,imageData,editCard,appendCard,removeCard,cardLines,reviewIssues,saveCardDetails,createCardCollection,cardCurrencies,formatCardPrice} from './website-visual-state.mjs';
const $=id=>document.getElementById(id);const form=$('website-form'),data=()=>Object.fromEntries(new FormData(form));let conversationUI=null,chatInternal=false,v7Flow=null;let project=null,selected='brand',selectedCard=0,past=[],future=[],webRefs=[],refsGeneration=0,setupDirty=false;
const autoKey='lampmind:studio:visual:auto:v4',savedKey='lampmind:studio:visual:saved:v4',v3AutoKey='lampmind:studio:visual:auto:v3',v3SavedKey='lampmind:studio:visual:saved:v3',oldAutoKey='lampmind:studio:visual:auto:v2',oldSavedKey='lampmind:studio:visual:saved:v2',oldKey='lampmind:studio:draft:v1:website';
const report=(s)=>$('website-status').textContent=s,draftReport=s=>$('draft-status').textContent=s;
const guard=fn=>async(...args)=>{try{await fn(...args)}catch(e){report(e.message||'Não foi possível concluir.')}};
const refStatus=m=>$('webref-status').textContent=m;
let editMode=false,previewSelection=null,restorePreviewFocus=null;
// Only original images of the explicitly selected, confirmed model. The pool follows in-memory history, never draft storage.
const modelPhotoPools=new WeakMap();
const previewDialog=$('preview-edit-dialog'), previewInput=$('preview-edit-input');
const cardDialog=$('preview-card-dialog'),cardName=$('preview-card-name'),cardBody=$('preview-card-body'),cardAmount=$('preview-card-amount'),cardCurrency=$('preview-card-currency');let cardContext=null;
cardCurrency.replaceChildren(...Object.entries(cardCurrencies).map(([code,label])=>new Option(code==='MZN'?'Meticais (MT)':label,code)));
function openCardEditor(field,restore){
 const section=project.sections.find(s=>s.id===field.id),newCollection=field.field==='new-collection-item',adding=field.field==='add-item'||newCollection;
 if(!newCollection&&(!section||section.kind!=='cards'))return;
 const item=adding?null:section.cards[field.index];if(!adding&&!item)return;
 cardContext={id:field.id,index:adding?null:field.index,newCollection,restore,base:project};
 $('preview-card-title').textContent=adding?'Adicionar produto ou serviço':'Editar item';
 $('preview-card-save').textContent=adding?'Adicionar':'Guardar alterações';$('preview-card-remove').hidden=adding;
 $('preview-card-error').textContent='';cardName.value=item?.title||'';cardBody.value=item?.body||'';cardAmount.value=item?.price?.amount?.replace('.',',')||'';cardCurrency.value=item?.price?.currency||'MZN';
 cardDialog.showModal();cardName.focus();cardName.select();
}
function checkCardContext(){if(!cardContext||cardContext.base!==project)throw Error('A prévia mudou. Fecha e volta a seleccionar o item.');return cardContext}
$('preview-card-cancel').addEventListener('click',()=>cardDialog.close());
cardDialog.addEventListener('close',()=>{const saved=cardContext;cardContext=null;saved?.restore?.();if(document.activeElement===document.body)$('preview-edit-mode').focus({preventScroll:true})});
$('preview-card-form').addEventListener('submit',e=>{
 e.preventDefault();try{const ctx=checkCardContext(),details={title:cardName.value,body:cardBody.value,amount:cardAmount.value,currency:cardCurrency.value};const q=ctx.newCollection?createCardCollection(project,details):saveCardDetails(project,ctx.id,ctx.index,details);commit(q);syncForm();$('preview-edit-status').textContent='Item actualizado. Podes desfazer ou continuar a editar.';cardDialog.close()}catch(err){$('preview-card-error').textContent=err.message||'Não foi possível guardar.'}
});
$('preview-card-remove').addEventListener('click',()=>{
 try{const ctx=checkCardContext();if(ctx.index===null)throw Error('Selecciona um item existente.');commit(removeCard(project,ctx.id,ctx.index));syncForm();$('preview-edit-status').textContent='Item retirado. Podes desfazer a alteração.';cardDialog.close()}catch(err){$('preview-card-error').textContent=err.message||'Não foi possível retirar.'}
});
$('edit-card-details').addEventListener('click',()=>openCardEditor({id:selected,index:selectedCard,field:'item'},()=>$('edit-card-details').focus({preventScroll:true})));
const editSurface=createEditablePreview($('preview-edit-surface'),(field,restore)=>{
 if(field.index!==null||['add-item','new-collection-item'].includes(field.field)){openCardEditor(field,restore);return;}
 previewSelection=field;restorePreviewFocus=restore;
 $('preview-edit-title').textContent='Editar '+field.label;
 $('preview-edit-error').textContent='';
 previewInput.value=field.value;previewInput.maxLength=field.field==='body'?1500:field.index!==null?160:({brand:100,title:120,navLabel:30,cta:60}[field.field]);
 previewDialog.showModal();previewInput.focus();previewInput.select();
});
function previewWidth(width){$('website-preview').style.width=width;$('preview-edit-surface').style.width=width}
function togglePreviewEdit(){
 if(!project)return;
 editMode=!editMode;$('preview-edit-mode').setAttribute('aria-pressed',String(editMode));
 $('preview-edit-mode').textContent=editMode?'Ver sem destaques':'Editar na prévia';
 $('website-preview').hidden=editMode;$('preview-edit-surface').hidden=!editMode;
 $('preview-edit-undo').hidden=false;
 if(editMode){editSurface.render(project);$('preview-edit-status').textContent='Selecciona a marca, o texto, o botão ou um item destacado. Podes adicionar produtos e serviços directamente na prévia.'}
 else $('preview-edit-status').textContent='';
}
$('preview-edit-mode').addEventListener('click',togglePreviewEdit);
$('preview-edit-undo').addEventListener('click',()=>$('undo').click());
$('lm-preview-redo').addEventListener('click',()=>$('redo').click());
$('lm-preview-theme').replaceChildren(...Object.keys(themes).map(id=>new Option(id[0].toUpperCase()+id.slice(1),id)));
$('lm-preview-theme').addEventListener('change',guard(e=>{try{commit(editProject(project,'brand','theme',e.target.value));syncForm()}catch(err){render();throw err}}));
$('preview-edit-cancel').addEventListener('click',()=>previewDialog.close());
previewDialog.addEventListener('close',()=>{restorePreviewFocus?.();previewSelection=null;restorePreviewFocus=null});
$('preview-edit-form').addEventListener('submit',e=>{
 e.preventDefault();if(!project||!previewSelection)return;
 const f=previewSelection;
 try{
  const q=f.index===null?editProject(project,f.id,f.field,previewInput.value):editCard(project,f.id,f.index,f.field,previewInput.value);
  commit(q);$('preview-edit-status').textContent='Alteração aplicada. Podes desfazer ou continuar a editar.';previewDialog.close();
 }catch(err){$('preview-edit-error').textContent=err.message||'Não foi possível alterar.'}
});

function renderRefs(){const list=$('webref-list');list.replaceChildren();$('webref-count').textContent=$('webref-canvas-count').textContent=webRefs.length+'/5';$('webref-canvas-button').setAttribute('aria-label','Adicionar referências do editor, '+webRefs.length+' de 5 ficheiros');$('webref-toggle').setAttribute('aria-label','Adicionar referências, '+webRefs.length+' de 5 ficheiros');$('webref-input').disabled=webRefs.length>=5;$('webref-clear').disabled=!webRefs.length;webRefs.forEach((r,i)=>{const row=document.createElement('article');row.className='webref-row';const name=document.createElement('strong');name.textContent=r.name;const meta=document.createElement('small');meta.textContent=(r.kind==='image'?'Imagem':'Documento')+' · '+(r.size/1048576).toFixed(2)+' MB · material local';const label=document.createElement('label');label.textContent='Finalidade';const sel=document.createElement('select');sel.setAttribute('aria-label','Finalidade da referência '+(i+1));for(const role of ['Instrução','Estrutura','Logótipo / imagem']){const o=document.createElement('option');o.textContent=role;o.value=role;sel.append(o)}sel.value=r.role;sel.addEventListener('change',()=>r.role=sel.value);label.append(sel);const remove=document.createElement('button');remove.type='button';remove.textContent='Retirar';remove.setAttribute('aria-label','Retirar referência '+(i+1));remove.addEventListener('click',()=>{webRefs.splice(i,1);refsGeneration++;renderRefs();refStatus('Referência retirada.')});row.append(name,meta,label,remove);list.append(row)})}
function clearRefs(){webRefs=[];refsGeneration++;renderRefs()}
$('webref-toggle').addEventListener('click',()=>{const panel=$('webref-panel');panel.hidden=!panel.hidden;$('webref-toggle').setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden&&!$('webref-input').disabled)$('webref-input').focus()});
$('webref-canvas-button').addEventListener('click',()=>{const panel=$('webref-panel');panel.hidden=false;$('webref-toggle').setAttribute('aria-expanded','true');$('webref-toggle').scrollIntoView({block:'start'});($('webref-input').disabled?$('webref-toggle'):$('webref-input')).focus({preventScroll:true})});
$('webref-clear').addEventListener('click',()=>{clearRefs();refStatus('Referências retiradas. O website permanece intacto.')});
$('webref-input').addEventListener('change',async e=>{const files=Array.from(e.target.files||[]),gen=refsGeneration;e.target.value='';if(!files.length)return;if(webRefs.length+files.length>5)return refStatus('Máximo de cinco referências por projecto.');try{const accepted=[];for(const f of files)accepted.push(await readLocalReference(f));if(gen!==refsGeneration)throw Error('As referências foram alteradas entretanto.');if(webRefs.length+accepted.length>5)throw Error('Máximo de cinco referências.');webRefs.push(...accepted);renderRefs();refStatus('Referências registadas localmente; conteúdo não analisado.')}catch(err){refStatus(err.message||'Ficheiro não permitido.')}});
renderRefs();
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
function refreshSaved(){$('draft-load').disabled=!(read(savedKey)||read(v3SavedKey)||read(oldSavedKey)||read(oldKey));$('draft-delete').disabled=!read(savedKey)}
function persist(){let ok=false;try{const raw=encodeVisual(project);if(raw.length>1800000)throw Error();localStorage.setItem(autoKey,raw);ok=true;draftReport('Alterações guardadas automaticamente neste navegador.')}catch{draftReport('Não foi possível guardar neste navegador. Podes preparar o pedido antes de sair.')}refreshSaved();return ok}
function renderDesign(){const r=reviewDesign(project);$('design-direction').textContent=r.direction;const out=$('design-fixes');out.replaceChildren();for(const f of r.fixes){const row=document.createElement('div');row.className='design-fix';const info=document.createElement('div'),title=document.createElement('strong'),detail=document.createElement('small'),b=document.createElement('button');title.textContent=f.title;detail.textContent=f.detail;info.append(title,detail);b.textContent='Aplicar';b.type='button';b.setAttribute('aria-label','Aplicar: '+f.title);b.dataset.designFix=f.code;b.addEventListener('click',guard(()=>{commit(applyDesignFix(project,f.code));$('design-review').open=true;$('design-review').querySelector('summary').focus({preventScroll:true});report('Melhoria aplicada. Podes desfazer e comparar.')}));row.append(info,b);out.append(row)}if(!r.fixes.length){const t=document.createElement('p');t.textContent='Sem alterações automáticas sugeridas para esta composição.';out.append(t)}const notes=$('design-notes');notes.replaceChildren();for(const note of [...r.notes,...r.checks]){const li=document.createElement('li');li.textContent=note;notes.append(li)}}
for(const [id,width,label] of [['design-desktop','100%','Computador'],['design-tablet','768px','Tablet'],['design-mobile','360px','Telefone']])$(id).addEventListener('click',()=>{previewWidth(width);$('design-viewport').textContent=label+' seleccionado. Confirma visualmente o resultado.';$('studio-preview').scrollIntoView({block:'start'});});
function renderOwnerDemo(){
 if(!project)return;$('lm-owner-demo-brand').textContent=project.brand;
 const list=$('lm-owner-demo-sections'),rows=project.sections.filter(s=>s.visible).map(s=>{const item=document.createElement('li'),title=document.createElement('strong');title.textContent=s.title||s.navLabel;item.append(title);if(s.cards.length){const sub=document.createElement('ul');for(const c of s.cards){const line=document.createElement('li');line.textContent=c.title;sub.append(line)}item.append(sub)}return item});list.replaceChildren(...rows);
}
function render(){if(!project)return;renderOwnerDemo();v7Flow?.refresh();renderDesign();const c=$('visual-canvas'),{accent,ink,bg}=themes[project.theme];c.style.setProperty('--vaccent',accent);c.style.setProperty('--vink',ink);c.style.setProperty('--vbg',bg);c.dataset.layout=project.layout;const active=document.activeElement?.dataset?.selection; c.replaceChildren();
 function card(id,cls,title,body,src,alt,cta,kind,cards=[]){
 const block=document.createElement('article');block.className=cls;block.dataset.selection=id;block.dataset.kind=kind||'';block.classList.toggle('v-selected',selected===id);const section=project.sections.find(s=>s.id===id);if(section&&!section.visible){block.classList.add('v-hidden-section');const badge=document.createElement('small');badge.textContent='Secção oculta';block.append(badge)}
 const select=document.createElement('button');select.type='button';select.className='v-select';select.dataset.selection=id;select.setAttribute('aria-pressed',String(selected===id));select.setAttribute('aria-label','Editar '+(id==='brand'?'marca':title||id));select.textContent=selected===id?'Em edição':'Editar';select.addEventListener('click',()=>{selected=id;selectedCard=0;render();if(matchMedia('(max-width:680px)').matches){$('visual-inspector').scrollIntoView({block:'start'});$('selection-title').focus({preventScroll:true})}});block.append(select);
 const direct=(tag,field,value,label)=>{const el=document.createElement(tag);el.textContent=value;el.dataset.inline=field;if(selected===id){el.contentEditable='plaintext-only';el.setAttribute('role','textbox');el.setAttribute('aria-label',label);el.setAttribute('aria-multiline',String(field==='body'));el.tabIndex=0;el.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))});el.addEventListener('drop',e=>e.preventDefault());el.addEventListener('beforeinput',e=>{if(e.inputType?.startsWith('format')||e.inputType==='insertFromDrop')e.preventDefault();if(field!=='body'&&['insertParagraph','insertLineBreak'].includes(e.inputType)){e.preventDefault();el.blur()}});el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();el.textContent=value;el.blur()}if(e.key==='Enter'&&field!=='body'){e.preventDefault();el.blur()}});el.addEventListener('blur',()=>{const next=el.innerText;if(next===value)return;try{commit(editProject(project,id,field,next))}catch(err){el.textContent=value;report(err.message)}})}else el.addEventListener('click',()=>{selected=id;render();c.querySelector('article[data-selection="'+id+'"] [data-inline="'+field+'"]')?.focus()});return el};
 if(src){const img=document.createElement('img');img.src=src;img.alt=alt;block.append(img)}block.append(direct('strong',id==='brand'?'brand':'title',title,id==='brand'?'Nome da marca directamente no website':'Título directamente no website'));if(id!=='brand'){block.append(direct('span','body',body,'Texto directamente no website'));if(kind==='cards'&&cards.length){const group=document.createElement('div');group.className='v-card-grid';cards.forEach((item,index)=>{const itemEl=document.createElement('button');itemEl.type='button';itemEl.className='v-card-mini';itemEl.setAttribute('aria-label','Editar cartão '+(index+1)+': '+item.title);if(item.image){const im=document.createElement('img');im.alt=item.alt;im.src=item.image;itemEl.append(im)}const h=document.createElement('strong');h.textContent=item.title;const p=document.createElement('span');p.textContent=item.body;itemEl.append(h,p);if(item.price){const price=document.createElement('strong');price.textContent=formatCardPrice(item.price);itemEl.append(price)}itemEl.addEventListener('click',()=>{selected=id;selectedCard=index;render();$('edit-card-title').focus()});group.append(itemEl)});block.append(group)}if(cta)block.append(direct('small','cta',cta,'Texto do botão directamente no website'))}c.append(block)
 }
 card('brand','v-brand',project.brand,'',project.logo,project.brand,'','');project.sections.forEach(s=>card(s.id,'v-section',s.title,s.body,s.image,s.alt,s.cta,s.kind,s.cards));if(active)Array.from(c.querySelectorAll("button.v-select")).find(x=>x.dataset.selection===active)?.focus({preventScroll:true});
 const s=project.sections.find(x=>x.id===selected);if(!s)selected='brand';$('selection-title').textContent=s?'Editar secção: '+(s.title||s.id):'Editar identidade do website';$('brand-field').hidden=$('theme-field').hidden=$('layout-field').hidden=!!s;$('section-fields').hidden=!s;
 $('edit-brand').value=project.brand;$('edit-theme').value=project.theme;$('edit-layout').value=project.layout;if(s){$('edit-visible').value=String(s.visible);$('edit-surface').value=s.surface;const styles=s.kind==='cards'?[['default','Automático'],['steps','Etapas numeradas'],['list','Lista editorial'],['gallery','Galeria de imagens']]:s.kind==='text'?[['default','Automático'],['band','Faixa de destaque']]:[['default','Automático']];$('edit-variant').replaceChildren(...styles.map(([v,t])=>new Option(t,v)));$('edit-variant').value=s.variant;for(const k of ['title','navLabel','body','alt','cta'])$('edit-'+k).value=s[k];const target=$('edit-target');target.replaceChildren();for(const [v,t] of [['','Sem botão'],...project.sections.map(x=>[x.id,x.title||x.id])]){const o=document.createElement('option');o.value=v;o.textContent=t;target.append(o)}target.value=s.target;const i=project.sections.indexOf(s);$('move-up').disabled=i===0;$('move-down').disabled=i===project.sections.length-1;$('remove-section').disabled=project.sections.length===1}
 $('edit-cards-block').hidden=s?.kind!=='cards';if(s?.kind==='cards'){selectedCard=Math.max(0,Math.min(selectedCard,s.cards.length-1));const select=$('edit-card-index');select.replaceChildren();s.cards.forEach((item,i)=>{const option=document.createElement('option');option.value=i;option.textContent=(i+1)+' · '+item.title;select.append(option)});select.value=String(selectedCard);const item=s.cards[selectedCard];$('edit-card-content').hidden=!item;$('edit-card-add').disabled=s.cards.length>=12;if(item){$('edit-card-price-display').textContent=item.price?'Preço: '+formatCardPrice(item.price):'Preço: não apresentado';for(const field of ['title','body','alt'])$('edit-card-'+field).value=item[field];$('edit-card-remove-image').disabled=!item.image}}const issues=reviewIssues(project);$('visual-review').hidden=!issues.length;$('visual-review').textContent=issues.join(' ');
 $('clear-image').disabled=!(s?s.image:project.logo);$('visual-layout').hidden=false;$('studio-properties-link').hidden=false;$('studio-preview-link').hidden=false;$('website-preview').srcdoc=visualHTML(project);$('preview-edit-mode').disabled=false;$('preview-edit-undo').disabled=!past.length;$('lm-preview-redo').disabled=!future.length;$('lm-preview-theme').value=project.theme;if(editMode)editSurface.render(project);$('website-export').disabled=false;$('undo').disabled=!past.length;$('redo').disabled=!future.length;$('add-section').disabled=$('add-cards').disabled=project.sections.length>=12;selectionMetadata(project,selected);
}
function commit(q,sourcePool=undefined){q=validateProject(q);if(project&&encodeVisual(q)===encodeVisual(project)){if(sourcePool!==undefined)modelPhotoPools.set(project,sourcePool);return false;}if(conversationUI&&!chatInternal&&conversationUI.remaining().revisions<=0){$('lm-preview-cap').textContent='Limite gratuito atingido. Podes preparar o pedido de orçamento ou desfazer uma alteração.';document.querySelector('.lm-editor-limits').open=true;throw Error('Limite gratuito de alterações atingido. Podes preparar o pedido de orçamento.');}const inherited=sourcePool===undefined?(modelPhotoPools.get(project)||[]):sourcePool;if(project){past.push(project);if(past.length>20)past.shift()}project=q;modelPhotoPools.set(project,inherited);future=[];render();persist();if(conversationUI&&!chatInternal)conversationUI.externalEdit();report('Prévia actualizada. Podes continuar a editar ou preparar o pedido de orçamento. Nenhum site foi publicado.');return true}
let galleryBusy=false,allowReplaceOnce=false;
renderGallery($('template-gallery'),guard(async(id,button)=>{
 if(galleryBusy)return;
 galleryBusy=true;conversationUI?.setBusy(true);button.disabled=true;$('gallery-status').textContent=labels.loading;
 try{const template=await templateProject(id);$('gallery-status').textContent='';
 if(!allowReplaceOnce&&(project&&conversationUI?.remaining().initial<4||setupDirty||webRefs.length||raw)&&!confirm(labels.replace))return;allowReplaceOnce=false;
 chatInternal=true;try{selected='brand';const changed=commit(template,captureModelPhotos(template));if(changed&&webRefs.length)clearRefs();syncForm();$('gallery-status').textContent=labels.loaded;conversationUI?.reset();v7Flow?.reset(2);$('lm-conversation-event').textContent='Modelo seleccionado e apresentado.';window.scrollTo({top:0});}finally{chatInternal=false;}
 }catch(err){$('gallery-status').textContent=err.message;throw err}finally{allowReplaceOnce=false;galleryBusy=false;conversationUI?.setBusy(false);button.disabled=false}
}));
labelGallery();
function syncForm(){setupDirty=false;form.elements.name.value=project.brand;form.elements.theme.value=project.theme;form.elements.type.value=project.type;form.elements.summary.value=project.sections.find(s=>s.kind==='hero')?.body||project.sections[0].body;form.elements.offer.value=cardLines(project.sections.find(s=>s.kind==='cards')?.cards||[]);form.elements.layout.value=project.layout;form.elements.headline.value=project.sections.find(x=>x.kind==='hero')?.title||'';form.elements.about.value=project.sections.find(x=>x.id==='sobre')?.body||''}
function load(q){project=validateProject(q);clearRefs();selected='brand';selectedCard=0;past=[];future=[];syncForm();render();persist();conversationUI?.hydrate();v7Flow?.reset(2)}
form.addEventListener('submit',guard(e=>{e.preventDefault();if(project&&!confirm('Criar a partir dos campos iniciais substitui as secções actuais. Continuar?'))return;const q=makeProject(data()),hadProject=!!project;const changed=commit(q,[]);if(changed&&hadProject){clearRefs();refStatus('As referências do projecto anterior foram retiradas.')}setupDirty=false;selected='brand';render();$('studio-editor').scrollIntoView({block:'start'})}));
form.addEventListener('input',()=>{setupDirty=true;if(project)report('Campos iniciais alterados. Para manter as secções existentes, usa o editor visual. Criar website substitui o modelo.')});
for(const f of ['variant','surface','visible'])$('edit-'+f).addEventListener('change',guard(e=>{try{commit(editProject(project,selected,f,f==='visible'?e.target.value==='true':e.target.value))}catch(err){render();throw err}}));
for(const f of ['brand','theme','layout','title','navLabel','body','alt','cta','target'])$('edit-'+f).addEventListener('change',guard(e=>commit(editProject(project,selected,f,e.target.value))));
$('edit-image').addEventListener('change',guard(async e=>{const file=e.target.files[0],id=selected;e.target.value='';if(!file)return;if(file.size>250000)throw Error('Imagem demasiado grande (máximo 250 KB).');const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});imageData(src);const img=new Image();img.src=src;await img.decode();if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>16000000)throw Error('Dimensões da imagem demasiado grandes.');commit(editProject(project,id,id==='brand'?'logo':'image',src))}));
$('edit-card-index').addEventListener('change',e=>{selectedCard=Number(e.target.value);render()});
for(const field of ['title','body','alt'])$('edit-card-'+field).addEventListener('change',guard(e=>commit(editCard(project,selected,selectedCard,field,e.target.value))));
$('edit-card-add').addEventListener('click',guard(()=>{const s=project.sections.find(x=>x.id===selected);selectedCard=s.cards.length;commit(appendCard(project,selected))}));
$('edit-card-remove').addEventListener('click',guard(()=>{if(confirm('Retirar este cartão? Podes desfazer.'))commit(removeCard(project,selected,selectedCard))}));
$('edit-card-remove-image').addEventListener('click',guard(()=>commit(editCard(project,selected,selectedCard,'image',''))));
$('edit-card-image').addEventListener('change',guard(async e=>{const file=e.target.files[0],id=selected,index=selectedCard;e.target.value='';if(!file)return;if(file.size>250000)throw Error('Imagem demasiado grande (máximo 250 KB).');const src=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});imageData(src);const im=new Image();im.src=src;await im.decode();if(!im.naturalWidth||im.naturalWidth*im.naturalHeight>16000000)throw Error('Dimensões da imagem demasiado grandes.');commit(editCard(project,id,index,'image',src))}));
$('clear-image').addEventListener('click',guard(()=>commit(editProject(project,selected,selected==='brand'?'logo':'image',''))));
$('move-up').addEventListener('click',guard(()=>commit(moveSection(project,selected,-1))));
$('move-down').addEventListener('click',guard(()=>commit(moveSection(project,selected,1))));
$('remove-section').addEventListener('click',guard(()=>{if(confirm('Remover a secção seleccionada? Podes desfazer.'))commit(removeSection(project,selected))}));
for(const [id,kind] of [['add-section','text'],['add-cards','cards']])$(id).addEventListener('click',guard(()=>{const q=addSection(project,kind);selected=q.sections.at(-1).id;commit(q)}));
$('undo').addEventListener('click',()=>{if(!past.length)return;future.push(project);project=past.pop();syncForm();render();persist();conversationUI?.sync();report('Alteração desfeita.')});
$('redo').addEventListener('click',()=>{if(!future.length)return;past.push(project);project=future.pop();syncForm();render();persist();conversationUI?.sync();report('Alteração refeita.')});
for(const b of document.querySelectorAll('[data-width]'))b.addEventListener('click',()=>previewWidth(b.dataset.width));
function download(content,type,name){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
// Derive filenames only from the public project name; never from its content or local files.
function exportFileStem(name){
 const fallback='lampmind-website';
 if(typeof name!=='string')return fallback;
 const normalized=name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 if(/[\\/@]/.test(normalized)||/^[a-z]:/.test(normalized))return fallback;
 const stem=normalized.replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64).replace(/-+$/,'');
 return !stem||/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(stem)?fallback:stem;
}
$('website-export').addEventListener('click',guard(()=>{const q=validateProject(project);const lines=['LampMind · Pedido de orçamento de website','Marca: '+q.brand,'Tipo: '+q.type,'Cores: '+q.theme,'Composição: '+q.layout,'Assistente pretendido: '+(v7Flow?.assistantQuoteLabel()||'Sem assistente')+' — condições e valor a confirmar na proposta','Endereço pretendido: '+(document.querySelector('input[name=lm-domain]:checked')?.value==='custom'?'Domínio próprio — orçamento adicional, disponibilidade e renovação por confirmar':'Endereço LampMind — confirmar inclusão na proposta'),...q.sections.filter(s=>s.visible).map(s=>[s.title,s.navLabel,s.body,s.cta,cardLines(s.cards)].filter(Boolean).join('\n')),'Referências: '+webRefs.map(r=>r.name+' ('+r.role+')').join(', '),'Anexa imagens e referências separadamente, se pretenderes partilhá-las.'];download(lines.join('\n\n'),'text/plain;charset=utf-8',exportFileStem(q.brand)+'-pedido.txt');report('Pedido preparado. Anexa-o ao e-mail; nada foi enviado ou cobrado.')}));
const current=()=>project||makeProject(data());
$('draft-save').addEventListener('click',guard(()=>{if(read(savedKey)&&!confirm('Substituir a cópia guardada neste navegador?'))return;localStorage.setItem(savedKey,encodeVisual(current()));refreshSaved();draftReport('Cópia do projecto guardada.')}));$('draft-load').addEventListener('click',guard(()=>{const raw=read(savedKey)||read(v3SavedKey)||read(oldSavedKey)||read(oldKey);if(raw&&confirm('Substituir o projecto actual pela cópia guardada?'))load(decodeVisual(raw))}));
$('draft-delete').addEventListener('click',guard(()=>{if(confirm('Eliminar a cópia guardada? O projecto actual e a recuperação automática ficam intactos.')){localStorage.removeItem(savedKey);refreshSaved();draftReport('Cópia actual guardada eliminada. As cópias anteriores foram preservadas.')}}));
$('draft-import').addEventListener('change',guard(async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>1800000)throw Error('Ficheiro demasiado grande.');const q=decodeVisual(await f.text());if(confirm('Substituir o projecto actual pelo ficheiro importado?')){load(q);$('studio-editor').scrollIntoView({block:'start'})}}));
refreshSaved();const raw=read(autoKey)||read(v3AutoKey)||read(oldAutoKey);if(raw)try{load(decodeVisual(raw));report('Projecto recuperado automaticamente.')}catch{report('Não foi possível recuperar o projecto automático. Podes voltar a preparar a prévia.')}

const params=new URLSearchParams(location.search);
const customMode=params.getAll('modo').length===1&&params.get('modo')==='medida';
const makeNeutral=()=>makeProject({name:'O teu negócio',headline:'Apresenta o teu negócio',summary:'Escreve a descrição pública do teu negócio na conversa.',about:'',type:'negocio',offer:'',theme:'azul',layout:'split'});
if(!project){project=makeNeutral();selected='brand';syncForm();render();}
function chosenContact(q){return q.sections.find(x=>x.id==='contacto'||x.kind==='text'&&/contact/i.test(x.title))}
function heroSection(q){const h=q.sections.find(x=>x.kind==='hero');if(!h)throw Error('Este modelo não tem uma secção principal.');return h}
function readConversationProject(){const q=project,h=heroSection(q);return{name:q.brand,headline:h.title,description:h.body,contact:chosenContact(q)?.body||''}}
function internalChange(q){chatInternal=true;try{commit(q);syncForm()}finally{chatInternal=false}}
function conversationProject(p,a){let q=p;const h=heroSection(q);
 if(a.field==='name')q=editProject(q,'brand','brand',a.value);
 else if(a.field==='headline')q=editProject(q,h.id,'title',a.value);
 else if(a.field==='description')q=editProject(q,h.id,'body',a.value);
 else if(a.field==='contact'){let section=chosenContact(q);if(!section){q=addSection(q,'text');section=q.sections.at(-1);q=editProject(q,section.id,'title','Contactos');q=editProject(q,section.id,'navLabel','Contactos')}q=editProject(q,section.id,'body',a.value)}
 else throw Error('Campo não permitido.');return q;
}
function conversationAdapter(a){internalChange(conversationProject(project,a))}
function imageSlots(q){return [...q.sections.filter(s=>s.visible).flatMap(s=>[{id:'section:'+s.id,label:s.title,image:s.image,alt:s.alt},...s.cards.map((c,i)=>({id:'card:'+s.id+':'+i,label:s.title+' · '+c.title,image:c.image,alt:c.alt}))]),{id:'logo',label:'Logótipo',image:q.logo,alt:q.brand}]}
function captureModelPhotos(q){return imageSlots(q).filter(x=>x.image).map(x=>Object.freeze({...x}))}
function originalPhotoChoices(q,target){const active=imageSlots(q).find(x=>x.id===target);if(!active)return[];const pool=modelPhotoPools.get(q)||[],seen=new Set();return pool.filter(x=>(target==='logo')===(x.id==='logo')).filter(x=>{if(seen.has(x.image))return false;seen.add(x.image);return true}).map(x=>({...x,same:x.image===active.image,originalSlot:x.id===target}))}

function applySlotImage(src,target,alt='Fotografia do negócio'){const found=imageSlots(project).find(x=>x.id===target);if(!found)throw Error('Selecciona uma posição válida.');const v=imageData(src);let q=project;if(target==='logo')q=editProject(q,'brand','logo',v);else{const [kind,id,index]=target.split(':');if(kind==='section'){q=editProject(q,id,'image',v);q=editProject(q,id,'alt',alt)}else{q=editCard(q,id,Number(index),'image',v);q=editCard(q,id,Number(index),'alt',alt)}}internalChange(q)}
function temporaryPreview(field,value){if(!project)return;let q=project;try{if(field&&value.trim())q=conversationProject(project,{field,value})}catch{}$('website-preview').srcdoc=visualHTML(q);if(editMode)editSurface.render(q)}
conversationUI=installWebsiteConversation({adapter:conversationAdapter,readProject:readConversationProject,recovered:!!raw,previewDraft:temporaryPreview,readImageSlots:()=>imageSlots(project),readImageChoices:target=>originalPhotoChoices(project,target),applyImage:applySlotImage});
if(customMode){$('lm-conversation-title').textContent='Conta-nos a tua ideia de website à medida';$('lm-conversation-event').textContent=raw?'Prévia anterior recuperada. Escolhe novo modelo na secção avançada se pretenderes substituir.':'Modelo neutro de referência. A criação à medida exige proposta.';}
// Only a local illustration of a possible customer's management area.
const demoTabs=['content','team','orders'];
function showOwnerTab(active){for(const id of demoTabs){$('lm-owner-tab-'+id).setAttribute('aria-pressed',String(id===active));$('lm-owner-'+id).hidden=id!==active}}
for(const id of demoTabs)$('lm-owner-tab-'+id).addEventListener('click',()=>showOwnerTab(id));
const roleExamples=Object.freeze({owner:'Exemplo: gere conteúdo, equipa e configurações incluídas na proposta.',editor:'Exemplo: actualiza textos e imagens autorizados; não gere permissões nem pagamentos.',orders:'Exemplo: consulta e organiza encomendas quando essa função for contratada; não gere equipa nem pagamentos.'});
function showOwnerRole(){const id=$('lm-owner-role-example').value;$('lm-owner-role-help').textContent=Object.hasOwn(roleExamples,id)?roleExamples[id]:''}
$('lm-owner-role-example').addEventListener('change',showOwnerRole);showOwnerRole();
$('lm-owner-edit-preview').addEventListener('click',()=>{v7Flow?.go(5);if(!editMode)togglePreviewEdit();$('studio-preview').scrollIntoView({block:'start'})});
$('lm-owner-edit-sections').addEventListener('click',()=>{v7Flow?.go(5);$('lm-advanced').open=true;$('visual-inspector').scrollIntoView({block:'start'})});

const modelParams=new URLSearchParams(location.search).getAll('modelo');
const modelChoice=modelParams.length===1?gallery.find(g=>g.id===modelParams[0]):null;
v7Flow=installV7Flow({readProject:()=>project,readIdentity:()=>{const h=project.sections.find(x=>x.kind==='hero')||project.sections[0];return{name:project.brand,headline:h.title,description:h.body,contact:chosenContact(project)?.body||''}},setConversationView:view=>conversationUI.setView(view),clearTemporaryPreview:()=>temporaryPreview(null,''),onStudio:()=>{if(!editMode)togglePreviewEdit()},onAdmin:sample=>{showOwnerTab(sample?'orders':'content');renderOwnerDemo()},identityTitle:customMode?'Conta-nos a tua ideia de website à medida':'Conta-nos sobre o teu negócio',initialStage:customMode||modelChoice||raw?2:1});
$('lm-editor-see').addEventListener('click',()=>{if(v7Flow.stage()===1&&!v7Flow.go(2)){$('lm-v7-model-gallery').scrollIntoView({block:'start'});$('gallery-status').textContent='Escolhe primeiro um modelo.';return}if(v7Flow.stage()>5)v7Flow.go(5);if(editMode)togglePreviewEdit();$('studio-preview').scrollIntoView({block:'start'})});
document.querySelector('.gallery-blank')?.addEventListener('click',guard(e=>{e.preventDefault();if((raw||past.length||setupDirty||webRefs.length||conversationUI.remaining().initial<4)&&!confirm(labels.replace))return;chatInternal=true;try{selected='brand';const changed=commit(makeNeutral(),[]);if(changed&&webRefs.length)clearRefs();syncForm();conversationUI.reset();v7Flow.reset(2);$('lm-conversation-event').textContent='Modelo de referência preparado.'}finally{chatInternal=false}}));
if(modelChoice){
 const card=[...$('template-gallery').querySelectorAll('[data-template]')].find(c=>c.dataset.template===modelChoice.id),use=card?.querySelector('button');
 if(use){
  const clearModel=()=>{const u=new URL(location.href);u.searchParams.delete('modelo');history.replaceState(history.state,'',u.pathname+u.search+u.hash)};
  if(!raw){clearModel();use.click()}
  else{
   const panel=document.createElement('section');panel.className='panel';
   const p=document.createElement('p');p.textContent=labels.existing;
   const accept=document.createElement('button');accept.type='button';accept.textContent=labels.use;
   const keep=document.createElement('button');keep.type='button';keep.textContent=labels.keep;
   accept.onclick=()=>{clearModel();panel.remove();allowReplaceOnce=true;use.click()};keep.onclick=()=>{clearModel();panel.remove()};
   panel.append(p,accept,keep);document.querySelector('.lm-conversation-grid')?.before(panel);
  }
 }
}

document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{if(!a.classList.contains('gallery-blank')&&['#website-form','#visual-inspector','#visual-canvas'].includes(a.getAttribute('href')))$('lm-advanced').open=true}));
bindModelExit(()=>setupDirty||webRefs.length>0||galleryBusy||(project&&!persist()),'Existem campos, referências ou alterações que podem não estar guardados. Voltar sem guardar?');
