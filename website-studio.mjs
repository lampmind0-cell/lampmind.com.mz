import {generateWebsite} from './website-generator.mjs';
const $=id=>document.getElementById(id);let result=null;
$('website-form').addEventListener('submit',e=>{e.preventDefault();try{result=generateWebsite(Object.fromEntries(new FormData(e.target)));$('website-preview').srcdoc=result.html;$('website-export').disabled=false;$('website-status').textContent='Website criado. Podes ajustar os campos ou exportar o HTML.'}catch(err){$('website-status').textContent=err.message}});
document.querySelectorAll('[data-width]').forEach(b=>b.addEventListener('click',()=>$('website-preview').style.width=b.dataset.width));
$('website-export').addEventListener('click',()=>{if(!result)return;let url=URL.createObjectURL(new Blob([result.html],{type:'text/html;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='lampmind-website.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
