import {cvGuide} from './cv-guide.mjs'
import {guide,restart,t,typeName} from './document-guide.mjs'
let wizard=null
import {bindModelExit} from './model-exit.mjs';
import{pageOptions,paperClass,TYPES,makeDraft,sectionId,validateDraft,escapeHtml as esc,progress,docMarkup,htmlExport,textExport,csvExport,briefExport,computeRows,BRIEF_LIMITS,fillProposalFromBrief}from './document-model.mjs';
import{nativeExport}from './native-export.mjs';
import{readLocalReference}from './reference-files.mjs';
const el=id=>document.getElementById(id);let draft=makeDraft('report'),step=0,dirty=false,localRefs=[];
const notice=t=>{el('notice').textContent=t};
const RECOVERY_KEY='lampmind-documents-session-v2';
let lastSnapshot=JSON.stringify(draft),undoStack=[],redoStack=[],historyTimer=null,selected=null,composing=false,autoEnabled=false;
function resetHistory(){restart();reading=false;clearTimeout(historyTimer);historyTimer=null;undoStack=[];redoStack=[];lastSnapshot=JSON.stringify(draft);selected=null;el('correction').hidden=true;updateHistoryButtons();saveRecovery()}
function updateHistoryButtons(){el('undo').disabled=!undoStack.length;el('redo').disabled=!redoStack.length}
function commitHistory(){
 clearTimeout(historyTimer);historyTimer=null;const now=JSON.stringify(draft);
 if(now!==lastSnapshot){undoStack.push(lastSnapshot);lastSnapshot=now;redoStack=[];let size=undoStack.reduce((a,b)=>a+b.length,0);while(undoStack.length>20||size>12e6){size-=undoStack.shift().length}}
 updateHistoryButtons();saveRecovery();
}
function stageHistory(){clearTimeout(historyTimer);historyTimer=setTimeout(commitHistory,450)}
function saveRecovery(){if(!autoEnabled)return;try{const raw=JSON.stringify(draft);if(raw.length>3.5e6)throw Error('large');sessionStorage.setItem(RECOVERY_KEY,raw);return true}catch{notice('Não foi possível actualizar a cópia de sessão. Descarrega o documento antes de sair.');}}
function restoreHistory(which){commitHistory();const source=which==='undo'?undoStack:redoStack,target=which==='undo'?redoStack:undoStack;if(!source.length)return;target.push(JSON.stringify(draft));draft=validateDraft(JSON.parse(source.pop()));lastSnapshot=JSON.stringify(draft);selected=null;el('correction').hidden=true;dirty=true;render();updateHistoryButtons();saveRecovery();notice(which==='undo'?'Alteração desfeita.':'Alteração refeita.')}
el('undo').onclick=()=>restoreHistory('undo');el('redo').onclick=()=>restoreHistory('redo');
el('autosave').onchange=e=>{autoEnabled=e.target.checked;el('clearRecovery').hidden=!autoEnabled;if(autoEnabled){if(saveRecovery())notice('Cópia guardada nesta sessão do navegador. Não inclui os materiais de referência.')}else{try{sessionStorage.removeItem(RECOVERY_KEY)}catch{el('clearRecovery').hidden=false;notice('Não foi possível apagar a cópia da sessão.');return}notice('Cópia automática de sessão desactivada.')}};
el('clearRecovery').onclick=()=>{autoEnabled=false;el('autosave').checked=false;el('clearRecovery').hidden=true;try{sessionStorage.removeItem(RECOVERY_KEY)}catch{el('clearRecovery').hidden=false;notice('Não foi possível apagar a cópia da sessão.');return}notice('Cópia de sessão removida. O documento aberto permanece no editor.')};
let recoveredModel=false;try{const existing=sessionStorage.getItem(RECOVERY_KEY);recoveredModel=!!existing;if(existing){draft=validateDraft(JSON.parse(existing));lastSnapshot=JSON.stringify(draft);autoEnabled=true;el('autosave').checked=true;el('clearRecovery').hidden=false;dirty=true;notice('Cópia de sessão recuperada; revê o documento antes de exportar.')}}catch{el('clearRecovery').hidden=false;notice('Não foi possível recuperar a sessão. Podes remover a cópia ou abrir outro projecto.')}

function field(k,label,placeholder='',multi=false,value=draft[k]||''){return '<div class="field"><label for="f-'+k+'">'+esc(label)+'</label>'+(multi?'<textarea data-field="'+k+'" id="f-'+k+'" placeholder="'+esc(placeholder)+'" maxlength="10000">'+esc(value)+'</textarea>':'<input data-field="'+k+'" id="f-'+k+'" value="'+esc(value)+'" placeholder="'+esc(placeholder)+'" maxlength="180">')+'</div>'}
function sf(i,k,label,value,multi=false){const id='s-'+i+'-'+k;return '<div class="field"><label for="'+id+'">'+esc(label)+'</label>'+(multi?'<textarea data-section="'+i+'" data-prop="'+k+'" id="'+id+'" maxlength="10000">'+esc(value)+'</textarea>':'<input data-section="'+i+'" data-prop="'+k+'" id="'+id+'" value="'+esc(value)+'" maxlength="120">')+'</div>'}
function rf(i,k,label,value){const id='r-'+i+'-'+k;return '<div class="field"><label for="'+id+'">'+esc(label)+'</label><input '+(k!=='item'?'inputmode="decimal"':'')+' data-row="'+i+'" data-prop="'+k+'" id="'+id+'" value="'+esc(value)+'" maxlength="'+(k==='item'?'140':'24')+'"></div>'}
const next=(to,label='Continuar')=>'<button type="button" data-goto="'+to+'">'+label+'</button>';
function reviewStatus(p){return (!p.validTitle?'Falta título. ':'')+(p.complete<p.total?'Há elementos por preencher. ':'')+(!p.reviewed?'A revisão ainda não foi concluída.':'Revisão assinalada pelo autor.')+(draft.type==='sheet'&&computeRows(draft.rows).invalid?' Há linhas inválidas.':'')}
function updateProgress(){const p=progress(draft);el('progress').textContent=p.complete+' / '+p.total+' preenchidas'+(p.reviewed?' · revisão assinalada':'');const status=el('document-review-status');if(status){status.textContent=reviewStatus(p);for(const box of el('controls').querySelectorAll('[data-review]'))box.checked=!!draft.review[box.dataset.review]}}
function canEdit(){return !['sheet','slides'].includes(draft.type)}
function markEditable(node,k,id,value,max){if(!node)return;node.textContent=value;node.setAttribute('contenteditable','plaintext-only');node.setAttribute('role','textbox');node.setAttribute('aria-label',k==='body'?'Editar texto da secção':k==='title'?'Editar título':'Editar título da secção');node.setAttribute('aria-multiline',k==='body'?'true':'false');node.dataset.edit=k;node.dataset.editId=id||'';node.dataset.max=max;node.dataset.placeholder=k==='body'?'[Por preencher]':k==='title'?'Sem título':'Secção sem título';node.spellcheck=true}
const tools=document.createElement('div')
tools.className='lm-page-tools'
el('preview').before(tools)
let reading=false
function pageTools(){
 const enabled=canEdit()
 tools.hidden=!enabled
 const p=el('preview')
 for(const name of (p.dataset.paper||'').split(' '))if(name)p.classList.remove(name)
 p.dataset.paper=paperClass(draft)
 document.body.dataset.documentPrint=enabled?pageOptions(draft).margin:''
 if(!enabled){reading=false;tools.replaceChildren();return}
 p.classList.add(...p.dataset.paper.split(' '))
 const v=pageOptions(draft)
 const select=(key,label,options)=>'<label>'+label+'<select data-layout="'+key+'">'+Object.entries(options).map(([value,text])=>'<option value="'+value+'"'+(v[key]===value?' selected':'')+'>'+text+'</option>').join('')+'</select></label>'
 tools.innerHTML=select('margin','Margens A4',{normal:'20 mm',narrow:'12 mm',wide:'28 mm'})+
 select('font','Letra',{serif:'Com serifa',sans:'Sem serifa'})+
 select('spacing','Entrelinha',{regular:'1,55',compact:'1,25',double:'2'})+
 select('align','Parágrafos',{left:'À esquerda',justify:'Justificados'})+
 '<button type="button" data-reading aria-pressed="'+reading+'">'+(reading?'Voltar à edição':'Pré-visualizar')+'</button><small>As linhas tracejadas indicam quebras manuais. A paginação final depende da impressão. As opções também se aplicam ao DOCX; a paginação pode variar no Word.</small>'
}
tools.onchange=e=>{
 const key=e.target.dataset.layout
 if(!['margin','font','spacing','align'].includes(key))return
 commitHistory()
 draft.layout={...pageOptions(draft),[key]:e.target.value}
 change();commitHistory()
 tools.querySelector('[data-layout="'+key+'"]').focus()
}
tools.onclick=e=>{
 if(!e.target.hasAttribute('data-reading'))return
 reading=!reading
 preview()
 tools.querySelector('[data-reading]').focus()
}
function refreshPrint(){
 if(canEdit())el('preview').innerHTML=docMarkup(draft)
}
window.addEventListener('beforeprint',refreshPrint)
window.addEventListener('afterprint',preview)
window.addEventListener('pagehide',()=>{if(historyTimer)commitHistory()})
function preview(){
 pageTools();
 const p=el('preview');p.innerHTML=docMarkup(draft);const editable=canEdit()&&!reading;
 el('correct').hidden=!editable;el('edit-guidance').textContent=reading?'Pré-visualização de leitura. Volta à edição para escrever na página.':editable?'Clica directamente no título ou texto da página para editar. Selecciona uma passagem para corrigi-la manualmente.':'Edita os campos específicos na etapa Editor.';
 if(editable){markEditable(p.querySelector('.document-cover h1'),'title','',draft.title,180);draft.sections.forEach((s,i)=>{const node=p.querySelector('#section-'+i);markEditable(node?.querySelector('h2'),'sectionTitle',s.id,s.title,120);markEditable(node?.querySelector('.body'),'body',s.id,s.body,10000)})}
 updateProgress();
}
function change(){dirty=true;draft.review={facts:false,refs:false,privacy:false};stageHistory();preview()}
function editableTarget(node){return node?.closest?.('[data-edit]')}
function applyVisual(t){if(!t||composing)return;const k=t.dataset.edit,s=draft.sections.find(s=>s.id===t.dataset.editId);let val=(t.innerText||'').replace(/\r\n?/g,'\n');if(k!=='body')val=val.replace(/\n/g,' ');if(val.length>Number(t.dataset.max))notice('O limite de texto desta secção foi atingido.');val=val.slice(0,Number(t.dataset.max));
 const previous=k==='title'?draft.title:k==='sectionTitle'?s?.title:s?.body;if(previous===val)return;
 if(k==='title')draft.title=val;else if(s&&k==='sectionTitle')s.title=val;else if(s&&k==='body')s.body=val;else return;
 dirty=true;draft.review={facts:false,refs:false,privacy:false};updateProgress();stageHistory();
 const root=el('preview')
 if(k==='sectionTitle'&&s){
  const link=root.querySelector('.doc-toc a[href="#section-'+draft.sections.indexOf(s)+'"]')
  if(link)link.textContent=val||'Secção'
 }
 const cover=root.querySelector('.document-cover')
 if(cover&&!cover.querySelector('.draft-tag')){
  const tag=document.createElement('p')
  tag.className='draft-tag'
  tag.textContent='Rascunho • por completar ou rever'
  cover.append(tag)
 }
 const originalInput=k==='title'?el('f-title'):s&&el('s-'+draft.sections.indexOf(s)+'-'+(k==='body'?'body':'title'));if(originalInput)originalInput.value=val;
 if(k==='title'||draft.type==='cv')wizard?.refresh()
}
el('preview').addEventListener('compositionstart',e=>{if(editableTarget(e.target))composing=true});
el('preview').addEventListener('compositionend',e=>{composing=false;applyVisual(editableTarget(e.target))});
el('preview').addEventListener('input',e=>{if(!e.isComposing)applyVisual(editableTarget(e.target))});
el('preview').addEventListener('focusout',e=>{const t=editableTarget(e.target);if(!t)return;composing=false;applyVisual(t);const current=t.dataset.edit==='title'?draft.title:draft.sections.find(s=>s.id===t.dataset.editId)?.[t.dataset.edit==='body'?'body':'title'];if(typeof current==='string'&&(t.innerText||'')!==current)t.textContent=current;commitHistory();/* retain selection snapshot and DOM until next normal render */});
el('preview').addEventListener('keydown',e=>{const t=editableTarget(e.target);if(!t)return;if(e.key==='Enter'&&t.dataset.edit!=='body')e.preventDefault();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();restoreHistory(e.shiftKey?'redo':'undo')}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();restoreHistory('redo')}});
el('preview').addEventListener('paste',e=>{const t=editableTarget(e.target);if(!t)return;e.preventDefault();const sel=getSelection();if(!sel||!sel.rangeCount)return;const range=sel.getRangeAt(0);if(!t.contains(range.commonAncestorContainer))return;const val=(e.clipboardData?.getData('text/plain')||'').slice(0,Number(t.dataset.max));range.deleteContents();const node=document.createTextNode(val);range.insertNode(node);range.setStartAfter(node);range.collapse(true);sel.removeAllRanges();sel.addRange(range);applyVisual(t)});
document.addEventListener('selectionchange',()=>{const sel=getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return;const r=sel.getRangeAt(0),t=editableTarget(r.commonAncestorContainer.nodeType===1?r.commonAncestorContainer:r.commonAncestorContainer.parentElement);if(!t||t.dataset.edit!=='body'||!t.contains(r.startContainer)||!t.contains(r.endContainer))return;const s=draft.sections.find(s=>s.id===t.dataset.editId);if(!s)return;const before=r.cloneRange();before.selectNodeContents(t);before.setEnd(r.startContainer,r.startOffset);const start=before.toString().length,original=r.toString();if(!original||original.length>4000||s.body.slice(start,start+original.length)!==original)return;selected={id:s.id,start,original,body:s.body};});
el('correct').onclick=()=>{const panel=el('correction');if(!selected){notice('Selecciona uma passagem dentro de uma secção da página.');return}const s=draft.sections.find(x=>x.id===selected.id);if(!s||s.body!==selected.body){notice('O texto mudou. Selecciona novamente.');selected=null;return}panel.innerHTML='<h3>Corrigir passagem seleccionada</h3><p>Secção: '+esc(s.title)+' · apenas esta passagem será alterada. A correcção com IA ainda não está disponível.</p><label for="original-passage">Texto seleccionado</label><textarea id="original-passage" readonly>'+esc(selected.original)+'</textarea><label for="replacement-passage">Texto de substituição</label><textarea id="replacement-passage" maxlength="4000">'+esc(selected.original)+'</textarea><div class="actions"><button id="apply-correction" type="button">Aplicar alteração</button><button id="cancel-correction" class="secondary" type="button">Cancelar</button></div>';panel.hidden=false;const captured={...selected};el('cancel-correction').onclick=()=>{panel.hidden=true};el('apply-correction').onclick=()=>{const row=draft.sections.find(x=>x.id===captured.id);if(!row||row.body!==captured.body||row.body.slice(captured.start,captured.start+captured.original.length)!==captured.original){notice('O texto mudou. A alteração não foi aplicada.');panel.hidden=true;return}commitHistory();const newBody=row.body.slice(0,captured.start)+el('replacement-passage').value+row.body.slice(captured.start+captured.original.length);if(newBody.length>10000){notice('Limite da secção excedido.');return}row.body=newBody;selected=null;panel.hidden=true;change();commitHistory();render();notice('Passagem alterada; o restante documento foi preservado.')}};

function render(){
 document.querySelectorAll('[data-step]').forEach(b=>b.toggleAttribute('aria-current',false));document.querySelector('[data-step="'+step+'"]').setAttribute('aria-current','step');
 let body='';
 if(step===0)body='<h2>Escolher modelo</h2><p>O modelo estabelece a estrutura; não cria automaticamente factos, referências ou resultados.</p><div class="types">'+Object.entries(TYPES).map(([k,t])=>'<button type="button" class="type" data-kind="'+k+'" aria-pressed="'+(k===draft.type)+'"><span>'+esc(t.family)+'</span><strong>'+esc(t.label)+'</strong><small>'+esc(t.desc)+'</small></button>').join('')+'</div><div class="actions" style="margin-top:16px">'+next(1,'Definir briefing')+'</div>';
 if(step===1)body='<h2>Briefing do documento</h2><p>Regista o objectivo, os destinatários e os requisitos. Não introduzas informação confidencial.</p>'+field('title','Título','Título do documento')+field('author','Autor / organização (opcional)','Nome que pretendes apresentar')+field('audience','Público-alvo','Ex.: estudantes de Engenharia Eléctrica',true)+field('objective','Objectivo','O que o documento precisa de comunicar?',true)+field('constraints','Requisitos','Ex.: idioma, extensão, regras do docente, formato',true)+(draft.type==='proposal'?field('proposalDeliverables','Solução e entregáveis','O que será realmente entregue?',true)+field('proposalDeadline','Prazo e etapas','Prazo acordado ou por confirmar.',true)+field('proposalCommercial','Investimento e condições','Valor, moeda e condições reais.',true)+field('proposalNext','Validade e próximos passos','Indica apenas o que sabes.',true):'')+'<h2 id="reference-heading" tabindex="-1" style="margin-top:20px">Materiais de referência</h2><p>Até cinco ficheiros por projecto: PDF, DOCX ou TXT (10 MB por documento) e PNG, JPEG ou WebP (5 MB por imagem). Ficam apenas nesta sessão, não são analisados por IA nem enviados ao servidor. Não ficam guardados com o rascunho.</p><div class="field"><label for="local-reference">Adicionar materiais</label><input type="file" id="local-reference" multiple accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp" '+(localRefs.length>=5?'disabled':'')+'></div><p id="reference-feedback" role="status" aria-live="polite"></p><div class="sections">'+localRefs.map((r,i)=>'<article class="section-card"><strong>'+esc(r.name)+'</strong><p>'+esc(r.kind==='image'?'Imagem':'Documento')+' · '+(r.size/1048576).toFixed(2)+' MB · material local</p><label for="ref-type-'+i+'">Finalidade</label> <select id="ref-type-'+i+'" data-ref-role="'+i+'">'+['Instrução','Estrutura','Logótipo / imagem'].map(v=>'<option '+(v===r.role?'selected':'')+'>'+v+'</option>').join('')+'</select> <button type="button" class="secondary mini" data-ref-remove="'+i+'">Retirar</button></article>').join('')+'</div><div class="actions" style="margin-top:12px">'+next(2,'Editar documento')+'</div><h2 style="margin-top:24px">Colaboração com outras ferramentas</h2><p>Descarrega um briefing de tarefa específico. Podes avaliá-lo e partilhá-lo manualmente com a ferramenta que escolheres. A partilha é feita por ti; a LampMind não envia os ficheiros nem gera imagens automaticamente.</p><div class="actions"><button class="secondary" data-brief="structure" type="button">Briefing de estrutura</button><button class="secondary" data-brief="review" type="button">Briefing de revisão</button><button class="secondary" data-brief="visual" type="button">Briefing de figuras</button></div>';
 if(step===2){
  body='<h2>Editor · '+esc(TYPES[draft.type].label)+'</h2><p>Preenche ou ajusta cada secção. Os campos vazios ficam identificados no rascunho.</p>';if(draft.type==='proposal')body+='<p>O rascunho automático é construído apenas com as tuas respostas. Revê os dados e completa o que falta antes de enviar ao cliente.</p>';
  if(draft.type==='sheet')body+='<p>Valores em MZN, não negativos, até duas casas decimais; linhas incompletas não entram no total. A folha exporta CSV ou XLSX; o XLSX inclui fórmulas locais fixas de subtotal e soma, nunca fórmulas introduzidas como texto.</p><div class="sections">'+draft.rows.map((r,i)=>'<div class="table-row">'+rf(i,'item','Descrição',r.item)+rf(i,'quantity','Qtd.',r.quantity)+rf(i,'price','Preço MZN',r.price)+'<button class="secondary" data-remove-row="'+i+'" type="button" aria-label="Remover linha '+(i+1)+'">−</button></div>').join('')+'</div><button type="button" class="secondary" data-add-row>Adicionar linha</button>';
  else body+='<div class="sections">'+draft.sections.map((s,i)=>'<article class="section-card"><div class="section-head">'+sf(i,'title','Secção '+(i+1),s.title)+'<button type="button" class="secondary" data-remove-section="'+i+'">Remover</button></div>'+sf(i,'body','Conteúdo',s.body,true)+(canEdit()?'<label class="lm-break-option"><input type="checkbox" data-break="'+i+'" '+(pageOptions(draft).breaks.includes(s.id)?'checked':'')+'>Iniciar numa nova página</label>':'')+'<div class="image-control"><label for="img-'+i+'">Figura própria (PNG, JPEG ou WebP, até 2 MB)</label><input type="file" accept="image/png,image/jpeg,image/webp" id="img-'+i+'" data-image="'+i+'">'+(s.figure?sf(i,'caption','Legenda',s.figure.caption)+'<button type="button" class="secondary mini" data-remove-figure="'+i+'">Retirar figura</button>':'')+'</div></article>').join('')+'</div><button type="button" class="secondary" data-add-section>Adicionar secção</button>';
  body+='<div class="actions" style="margin-top:15px">'+next(3,'Rever documento')+'</div>';
 }
 if(step===3){const p=progress(draft);body='<h2>Revisão pelo autor</h2><p>Confirma cada ponto apenas quando o tiveres verificado. A revisão não constitui certificação académica, jurídica ou de engenharia.</p><div class="review">'+Object.entries({facts:'Verifiquei os factos, resultados e dados de entrada; não inventei informação.',refs:'Conferi referências, imagens, créditos e direitos de utilização. Quando não se aplicam, confirmei essa situação.',privacy:'Retirei informações pessoais ou confidenciais que não devem ser divulgadas.'}).map(([k,v])=>'<label><input type="checkbox" data-review="'+k+'" '+(draft.review[k]?'checked':'')+'><span>'+esc(v)+'</span></label>').join('')+'</div><p id="document-review-status" class="warn" aria-live="polite">'+esc(reviewStatus(p))+'</p><div class="actions">'+next(4,'Opções de exportação')+'</div>'}
 if(step===4)body='<h2>Exportar documento</h2><p>Descarrega o documento no formato adequado para continuar a editar, partilhar ou imprimir. Podes também guardar uma cópia em PDF através da impressão do navegador.</p><div class="stack"><button data-export="native" type="button">Descarregar '+(draft.type==='sheet'?'Excel XLSX':draft.type==='slides'?'PowerPoint PPTX':'Word DOCX')+'</button><button data-export="print" class="secondary" type="button">Imprimir / guardar PDF</button>'+(draft.type==='sheet'?'<button data-export="csv" class="secondary" type="button">Descarregar CSV</button>':'<button data-export="txt" class="secondary" type="button">Descarregar texto TXT</button>')+'</div><p>'+(draft.type==='slides'?'A apresentação PowerPoint contém slides editáveis em 16:9; revê a dimensão do texto no programa de destino.':draft.type==='sheet'?'O Excel preserva a tabela editável e os cálculos de subtotal e total; o CSV contém os dados da tabela.':'O Word preserva texto e figuras editáveis, sem macros. A4, margens, tipo de letra, entrelinha, alinhamento e quebras de página seleccionados são aplicados também no DOCX. A paginação pode variar com as fontes e o programa de destino; revê antes de entregar.')+'</p><p>A recuperação temporária é opcional e permanece nesta sessão do navegador, não numa conta.</p><p class="warn">Revê as permissões e fontes antes de entregar ou publicar o documento. O ficheiro pode conter todos os dados que inseriste.</p>';
 el('controls').innerHTML=body;
 wizard=step===1?guide(el('controls'),draft,commitHistory,goto,download,prepareProposal):null;
 if(wizard&&draft.type==='cv'&&(window.lmLocale?.current()?.language||'pt')==='pt'){
  const original=wizard
  wizard=cvGuide(el('controls'),draft,commitHistory,change,goto,next=>{
   draft=next;change();commitHistory();render();wizard?.focus()
  })||original
 }
 if(step===0){
  el('controls').querySelector('h2').textContent=t[29]
  for(const b of el('controls').querySelectorAll('[data-kind]'))b.querySelector('strong').textContent=typeName(b.dataset.kind)
 }
 el('reference-count').textContent=localRefs.length+'/5';el('reference-quick').setAttribute('aria-label','Adicionar referências, '+localRefs.length+' de 5 ficheiros');preview();
}
function prepareProposal(){
 commitHistory();const n=fillProposalFromBrief(draft);
 if(n){change();commitHistory();notice('Rascunho local preparado: '+n+' secções preenchidas. Revê os dados e completa o que falta.');}
 else{notice('Nenhuma secção vazia preenchida. Mantivemos o texto existente. Podes editar ou completar o rascunho.')}
}
function goto(i){if(i===2)reading=false;commitHistory();step=i;render();if(wizard)wizard.focus();else el('controls').scrollIntoView({behavior:'instant',block:'start'})}
el('reference-quick').onclick=()=>{commitHistory();step=1;render();el('dg-more').open=true;const target=el('local-reference');el('reference-heading').scrollIntoView({block:'start',behavior:'auto'});(target.disabled?el('reference-heading'):target).focus({preventScroll:true})};
function refNotice(t){notice(t);const node=el('reference-feedback');if(node)node.textContent=t;}
function download(content,extension,mime,suffix=''){const safe=(draft.title||TYPES[draft.type].label).replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,65);const blob=new Blob([content],{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=safe+suffix+'.'+extension;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);notice('Ficheiro preparado para descarregar.')}
async function writeExport(kind){try{
 commitHistory();
 if(kind==='native'){let f=await nativeExport(draft);download(f.bytes,f.extension,f.mime)}
 if(kind==='html')download(htmlExport(draft),'html','text/html;charset=utf-8');
 if(kind==='print')window.print();
 if(kind==='csv')download(csvExport(draft),'csv','text/csv;charset=utf-8');
 if(kind==='txt')download(textExport(draft),'txt','text/plain;charset=utf-8');
 if(kind==='json'){download(JSON.stringify(validateDraft(draft),null,2),'json','application/json');dirty=false}
 }catch(e){notice(e.message)}}
document.querySelector('.steps').addEventListener('click',e=>{if(e.target.dataset.step!==undefined)goto(Number(e.target.dataset.step))});
el('controls').addEventListener('input',e=>{
 const t=e.target,d=t.dataset;if(d.field&&Object.hasOwn(BRIEF_LIMITS,d.field)&&Object.hasOwn(draft,d.field)){draft[d.field]=t.value.slice(0,BRIEF_LIMITS[d.field]);change()}
 if(d.section!==undefined){const s=draft.sections[Number(d.section)];if(d.prop==='caption'&&s.figure)s.figure.caption=t.value.slice(0,400);else if(d.prop==='body'||d.prop==='title')s[d.prop]=t.value.slice(0,d.prop==='title'?120:10000);change()}
 if(d.row!==undefined){draft.rows[Number(d.row)][d.prop]=t.value.slice(0,d.prop==='item'?140:24);change()}
 if(d.review){draft.review[d.review]=t.checked;dirty=true;stageHistory();preview()}
});
el('controls').addEventListener('change',async e=>{
 const t=e.target;
 if(t.dataset.break!==undefined && canEdit()){
  const id=draft.sections[Number(t.dataset.break)]?.id
  if(!id)return
  commitHistory()
  const options=pageOptions(draft),ids=new Set(options.breaks)
  if(t.checked)ids.add(id);else ids.delete(id)
  draft.layout={...options,breaks:[...ids]}
  change();commitHistory();return
 }
 if(t.id==='local-reference'){
  const files=Array.from(t.files||[]);if(localRefs.length+files.length>5){refNotice('Máximo de cinco referências por projecto.');t.value='';return}
  const before=draft;try{const accepted=[];for(const f of files)accepted.push(await readLocalReference(f));if(draft!==before)throw Error('O projecto mudou entretanto.');if(localRefs.length+accepted.length>5)throw Error('Máximo de cinco referências.');localRefs.push(...accepted);render();refNotice('Referências registadas localmente; conteúdo não analisado.')}catch(err){refNotice(err.message||'Ficheiro não permitido.')}finally{t.value=''}return;
 }
 if(t.dataset.refRole!==undefined){localRefs[Number(t.dataset.refRole)].role=t.value;return}
 if(t.dataset.image===undefined||!t.files?.[0])return;const i=Number(t.dataset.image),s=draft.sections[i],f=t.files[0];
 try{if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2e6)throw Error('Formato ou tamanho não permitido.');
 const head=new Uint8Array(await f.slice(0,16).arrayBuffer());const png=head[0]===137&&head[1]===80&&head[2]===78&&head[3]===71,jpeg=head[0]===255&&head[1]===216&&head[2]===255,webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP';if(!((f.type==='image/png'&&png)||(f.type==='image/jpeg'&&jpeg)||(f.type==='image/webp'&&webp)))throw Error('Ficheiro de imagem inválido.');
 const bitmap=await createImageBitmap(f);if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>16e6){bitmap.close();throw Error('Dimensões de imagem demasiado grandes.')}bitmap.close();
 const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
 if(draft.sections[i]!==s)throw Error('A secção foi alterada entretanto.');
 const total=draft.sections.reduce((sum,section,j)=>sum+(j===i?0:section.figure?.data.length||0),0)+data.length;if(total>5e6)throw Error('Limite de imagens do projecto atingido.');
 s.figure={data,caption:''};change();render();notice('Figura incorporada localmente. Revê a legenda e os direitos.');
 }catch(err){notice(err.message||'Não foi possível ler a imagem.')}
});
el('controls').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.kind){if(d.kind!==draft.type){if((dirty||localRefs.length)&&!confirm(t[28]))return;draft=makeDraft(d.kind);dirty=false;localRefs=[];resetHistory()}restart();goto(1);return}
 if(d.goto!==undefined)goto(Number(d.goto));
 if(d.addSection!==undefined){if(draft.sections.length>=35)return notice('Máximo de 35 secções.');draft.sections.push({id:sectionId(),title:'Nova secção',body:'',figure:null});change();render()}
 if(d.removeSection!==undefined&&draft.sections.length>1){draft.sections.splice(Number(d.removeSection),1);change();render()}
 if(d.removeFigure!==undefined){draft.sections[Number(d.removeFigure)].figure=null;change();render()}
 if(d.addRow!==undefined){if(draft.rows.length>=100)return notice('Máximo de 100 linhas.');draft.rows.push({item:'',quantity:'',price:''});change();render()}
 if(d.removeRow!==undefined&&draft.rows.length>1){draft.rows.splice(Number(d.removeRow),1);change();render()}
 if(d.export)writeExport(d.export);
 if(d.refRemove!==undefined){localRefs.splice(Number(d.refRemove),1);render();refNotice('Referência retirada.')}
 if(d.brief)download(briefExport(draft,d.brief),'txt','text/plain;charset=utf-8','-briefing-'+d.brief);
});
// Retain internal legacy exports for compatibility; no public HTML/JSON download controls.
el('importBtn').onclick=()=>el('importFile').click();
el('importFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>7e6)throw Error('Projecto demasiado grande.');const imported=validateDraft(JSON.parse(await f.text()));if((dirty||localRefs.length)&&!confirm('Substituir o rascunho actual?'))return;draft=imported;dirty=false;localRefs=[];resetHistory();goto(2);notice('Projecto aberto localmente.')}catch(err){notice(err.message||'Ficheiro inválido.')}finally{e.target.value=''}};
const modelChoice=new URLSearchParams(location.search).getAll('modelo');
if(modelChoice.length===1&&Object.hasOwn(TYPES,modelChoice[0])){
 if(!recoveredModel&&!dirty){draft=makeDraft(modelChoice[0]);lastSnapshot=JSON.stringify(draft);step=1;}
 else if(draft.type===modelChoice[0]){step=2;}
 else {const p=document.createElement('div'),a=document.createElement('button'),b=document.createElement('button');p.className='panel lm-model-replace-choice';p.append(document.createTextNode(typeName(modelChoice[0])+' · '+t[30]+' '));a.type=b.type='button';a.textContent=t[26];b.textContent=t[27];a.onclick=()=>{if(!confirm(t[28]))return;draft=makeDraft(modelChoice[0]);dirty=false;localRefs=[];resetHistory();p.remove();goto(1)};b.onclick=()=>{p.remove();goto(1)};p.append(a,b);el('controls').before(p)}
}
render();updateHistoryButtons();wizard?.focus();

bindModelExit(()=>{commitHistory();return localRefs.length>0||(dirty&&!saveRecovery())},'Tens alterações ou referências não guardadas. Voltar sem guardar?');
