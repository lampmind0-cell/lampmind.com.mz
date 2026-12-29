// Local, bounded requests against existing premium editor fields. No AI, provider, actual order or network.
const normalize=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const edits=Object.freeze({'nome':'brand','marca':'brand','nome da marca':'brand','nome do negocio':'brand','titulo':'headline','titulo principal':'headline','destaque':'emphasis','destaque do titulo':'emphasis','introducao':'intro','descricao do negocio':'intro'});
const productEdits=Object.freeze({'nome da pizza':'name','nome do produto':'name','descricao da pizza':'desc','descricao do produto':'desc','descricao':'desc'});
export function parsePremiumRequest(raw){
 if(typeof raw!=='string'||!raw.trim()||raw.length>250||/[<>\u0000-\u001f]/.test(raw))throw Error('Escreve um pedido curto, sem código ou caracteres de controlo.');
 const s=raw.trim(),price=s.match(/^(?:muda|altera|corrige|troca)(?:r)?\s+(?:o\s+)?pre[cç]o\s+(?:(?:da pizza\s+)?de\s+)?(24|30|36)\s*(?:cm)?\s*(?:para|por|:)\s*(\d{1,5})\s*(?:MT|MZN)?$/iu);
 if(price)return {kind:'price',size:Number(price[1]),amount:Number(price[2])};
 const text=s.match(/^(?:muda|altera|corrige|troca)(?:r)?\s+(?:o\s+|a\s+)?(.+?)\s+(?:para|por|:)\s+(.+)$/iu);
 if(text){const key=normalize(text[1]),value=text[2].trim();if(value&&Object.hasOwn(edits,key))return {kind:'identity',field:edits[key],value};if(value&&Object.hasOwn(productEdits,key))return {kind:'product',field:productEdits[key],value}}
 throw Error('Indica directamente o campo e o valor. Ex.: muda o título para Sabor à mesa; ou muda o preço de 30 cm para 500 MT.');
}
export function installPremiumRequestUI(guide){
 const $=id=>document.getElementById(id),log=$('lm-premium-request-log'),input=$('lm-premium-request-input'),form=$('lm-premium-request-form');
 function refresh(){const title=guide.selectedProduct();$('lm-premium-request-selected').textContent=title?'Pizza seleccionada: '+title+' (para nome, descrição e preços).':'Selecciona uma pizza no editor de ementa.'}
 function message(text,user=false){const n=document.createElement('div');n.className='lm-conversation-bubble'+(user?' lm-conversation-user':'');n.textContent=text;log.append(n);while(log.children.length>8)log.firstElementChild.remove();log.scrollTop=log.scrollHeight}
 form.addEventListener('submit',e=>{e.preventDefault();const raw=input.value.trim();if(!raw)return;message(raw,true);try{const result=guide.applyRequest(parsePremiumRequest(raw));message(result);input.value='';refresh()}catch(err){message(err.message||'Não foi possível aplicar essa alteração.')}});
 for(const id of ['lm-premium-next','lm-premium-back','lm-premium-edit-menu','editmenu','guide-undo','guide-redo','menu-promote','menu-undo','menu-remove-product','resume-draft'])$(id)?.addEventListener('click',()=>queueMicrotask(refresh));
 for(const id of ['product','sample'])$(id)?.addEventListener('change',()=>queueMicrotask(refresh));
 $('menu-item-form')?.addEventListener('submit',()=>queueMicrotask(refresh));
 for(const b of document.querySelectorAll('#lm-v7-steps [data-v7-step]'))b.addEventListener('click',()=>queueMicrotask(refresh));
 refresh();return {refresh}
}
if(typeof window!=='undefined'&&window.lmPremiumGuide)installPremiumRequestUI(window.lmPremiumGuide);

