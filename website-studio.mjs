import {generateWebsite} from './website-generator.mjs';
import {bindDraft} from './studio-draft.mjs';
const $=id=>document.getElementById(id);let result=null;
const form=$('website-form');
const data=()=>Object.fromEntries(new FormData(form));
function build(){
 try{result=generateWebsite(data());$('website-preview').srcdoc=result.html;$('website-export').disabled=false;$('website-status').textContent='Website criado. Podes ajustar os campos e descarregar o HTML. Nenhum site foi publicado.'}
 catch(err){result=null;$('website-export').disabled=true;$('website-status').textContent=err.message}
}
form.addEventListener('submit',e=>{e.preventDefault();build()});
form.addEventListener('input',()=>{if(result){result=null;$('website-export').disabled=true;$('website-status').textContent='Campos alterados. Cria novamente o website para actualizar a pré-visualização e o HTML.'}});
document.querySelectorAll('[data-width]').forEach(b=>b.addEventListener('click',()=>$('website-preview').style.width=b.dataset.width));
$('website-export').addEventListener('click',()=>{if(!result)return;let url=URL.createObjectURL(new Blob([result.html],{type:'text/html;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='lampmind-website.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
bindDraft({kind:'website',getData:data,validate:generateWebsite,status:$('draft-status'),apply:d=>{for(const [k,v] of Object.entries(d))form.elements.namedItem(k).value=v;build()}});
