import {themes} from './website-generator.mjs'
import {validateProject} from './website-visual-state.mjs'
const lang=window.lmLocale?.current()?.language||'pt'
const strings={
 pt:['Como se chama o teu negócio?','Que tipo de negócio é?','O que ofereces aos clientes?','Que acção deve ter o botão?','Rever o website','Voltar','Seguinte','Personalizar prévia','Pedir orçamento','Prévia editável','Toca no texto para o alterar.','Será o título principal. Exemplo: Pizzaria artesanal em Tete.','Revê os exemplos antes de pedir orçamento. O orçamento abre um pedido local, sem envio nem cobrança.','Preenche este campo.','Sair','Sair e descartar estas respostas?','Abrir no editor e substituir o projecto actual?','A abrir o modelo…','Website aberto no editor.','O teu projecto está protegido. Escolhe como continuar.','Usar o modelo seleccionado','Continuar com o meu projecto','Não foi possível abrir. Tenta novamente.','Escolhe um modelo e responde a quatro perguntas.','Os textos iniciais são exemplos. Podes substituí-los.','Usar modelo','Editar'],
 en:['What is your business called?','What kind of business is it?','What do you offer customers?','What should the button say?','Review your website','Back','Next','Customise preview','Request a quote','Editable preview','Select text to change it.','This is the main heading. Example: Artisan pizzeria in Tete.','Review the preview before requesting a quote. Requesting a quote opens a local request. Nothing is sent or charged.','Complete this field.','Exit','Exit and discard these answers?','Open in the editor and replace your current project?','Opening template…','Website opened in the editor.','Your project is safe. Choose how to continue.','Use selected template','Continue my project','Could not open. Try again.','Choose a template and answer four questions.','The initial text is an example. You can replace it.','Use template','Edit'],
 fr:['Comment s’appelle votre entreprise ?','Quelle est votre activité ?','Que proposez-vous à vos clients ?','Quel texte afficher sur le bouton ?','Vérifier le site','Retour','Suivant','Personnaliser l’aperçu','Demander un devis','Aperçu modifiable','Sélectionnez le texte à modifier.','Ce sera le titre principal. Exemple : Pizzeria artisanale à Tete.','Vérifiez l’aperçu avant de demander un devis. La demande de devis ouvre un formulaire local, sans envoi ni paiement.','Remplissez ce champ.','Quitter','Quitter et abandonner ces réponses ?','Ouvrir dans l’éditeur et remplacer le projet actuel ?','Ouverture du modèle…','Site ouvert dans l’éditeur.','Votre projet est conservé. Comment continuer ?','Utiliser le modèle choisi','Continuer mon projet','Ouverture impossible. Réessayez.','Choisissez un modèle et répondez à quatre questions.','Les textes sont des exemples modifiables.','Utiliser le modèle','Modifier'],
 es:['¿Cómo se llama tu negocio?','¿Qué tipo de negocio es?','¿Qué ofreces a tus clientes?','¿Qué debe decir el botón?','Revisar el sitio','Volver','Siguiente','Personalizar vista previa','Pedir presupuesto','Vista previa editable','Selecciona el texto que quieres cambiar.','Será el título principal. Ejemplo: Pizzería artesanal en Tete.','Revisa la vista previa antes de pedir presupuesto. El presupuesto abre una solicitud local, sin envío ni cobro.','Completa este campo.','Salir','¿Salir y descartar estas respuestas?','¿Abrir en el editor y sustituir el proyecto actual?','Abriendo plantilla…','Sitio abierto en el editor.','Tu proyecto se conserva. Elige cómo continuar.','Usar la plantilla seleccionada','Continuar con mi proyecto','No se pudo abrir. Inténtalo de nuevo.','Elige una plantilla y responde a cuatro preguntas.','Los textos iniciales son ejemplos. Puedes sustituirlos.','Usar plantilla','Editar']
}
const t=strings[lang]||strings.pt
export const labels={replace:t[16],loading:t[17],loaded:t[18],existing:t[19],use:t[20],keep:t[21]}
const intro=document.querySelector('.gallery-heading p')
if(intro)intro.textContent=t[23]
const manual={pt:'Preencher o formulário completo',en:'Fill in the full form',fr:'Remplir le formulaire complet',es:'Rellenar el formulario completo'}
const form=document.getElementById('website-form')
const fold=document.createElement('details'),summary=document.createElement('summary')
fold.className='wg-manual';summary.textContent=manual[lang]||manual.pt
form.before(fold);fold.append(summary,form)
function openForm(){if(location.hash==='#website-form')fold.open=true}
openForm();addEventListener('hashchange',openForm)
document.querySelector('.gallery-blank[href="#website-form"]')?.addEventListener('click',()=>{fold.open=true;form.elements.name.focus({preventScroll:true})})
export function labelGallery(){
 for(const b of document.querySelectorAll('#template-gallery .gallery-card-info button')){
  b.textContent=t[25]
  b.setAttribute('aria-label',t[25]+' · '+b.closest('article').querySelector('h2').textContent)
 }
}
export function startGuide(template,id,trigger,apply){
 const q=structuredClone(template),hero=q.sections.find(s=>s.kind==='hero')
 const original=['','',hero.body,hero.cta],values=original.slice()
 const d=document.createElement('dialog')
 d.className='web-guide';d.lang=lang;d.setAttribute('aria-labelledby','wg-title')
 d.innerHTML=`<div class="wg-top"><strong>LampMind · Website Studio</strong><button type="button">×</button></div>
 <div class="wg-grid"><form novalidate><progress max="4"></progress><small></small>
 <h2 id="wg-title" tabindex="-1"></h2><div class="wg-field"></div><p id="wg-help"></p>
 <p class="wg-alert" role="alert"></p><div class="wg-actions"><button type="button"></button><button type="submit"></button><button type="button"></button></div></form>
 <section><h3></h3><div class="wg-site"><button></button><img alt=""><button></button><button></button><button></button></div><p></p></section></div>`
 const el=s=>d.querySelector(s),title=el('h2'),field=el('.wg-field'),msg=el('.wg-alert')
 const [prev,next,order]=d.querySelectorAll('.wg-actions button'),buttons=[...d.querySelectorAll('.wg-site button')]
 const {ink,accent,bg}=themes[q.theme]
 el('.wg-site').style.cssText='--ink:'+ink+';--accent:'+accent+';--paper:'+bg
 el('img').src=hero.image;el('img').alt=hero.alt
 el('h3').textContent=t[9];el('section p').textContent=t[10]
 prev.textContent=t[5];order.textContent=t[8]
 const exit=el('.wg-top button')
 exit.setAttribute('aria-label',t[14])
 function leave(){if(values.every((v,i)=>v===original[i])||confirm(t[15]))d.close()}
 exit.onclick=leave
 d.oncancel=e=>{e.preventDefault();leave()}
 d.onclose=()=>{d.remove();if(!accepted)trigger.focus()}
 let index=0,accepted=false,editing=false
 function preview(){
  buttons.forEach((b,j)=>{
   b.textContent=values[j]||[q.brand,hero.title,'…','…'][j]
   b.setAttribute('aria-label',t[26]+' · '+t[j]+' '+b.textContent)
   b.classList.toggle('current',index===j)
  })
 }
 function show(i){
  index=i;field.replaceChildren();msg.textContent=''
  title.textContent=t[i];el('small').textContent=Math.min(4,i+1)+' / 4'
  el('progress').value=Math.min(i+1,4);el('progress').setAttribute('aria-label',title.textContent)
  el('#wg-help').textContent=t[i===1?11:i===4?12:24]
  prev.disabled=i===0&&!editing;order.hidden=i!==4
  next.textContent=t[i===4?7:editing||i===3?4:6]
  if(i<4){
   const input=document.createElement(i===2?'textarea':'input')
   input.maxLength=[100,120,1500,60][i];input.required=true
   input.setAttribute('aria-labelledby','wg-title');input.setAttribute('aria-describedby','wg-help')
   input.value=values[i];input.placeholder=[q.brand,'',hero.body,hero.cta][i]
   input.oninput=()=>{values[i]=input.value;msg.textContent='';preview()}
   field.append(input)
  }
  preview();d.scrollTop=0
  if(i===4||matchMedia('(pointer:coarse)').matches)title.focus({preventScroll:true})
  else{field.firstChild.focus({preventScroll:true});field.firstChild.select()}
 }
 function review(){
  const empty=values.findIndex(v=>!v.trim())
  if(empty>=0){show(empty);msg.textContent=t[13];field.firstChild.focus();return false}
  return true
 }
 buttons.forEach((b,j)=>b.onclick=()=>{if(index===4)editing=true;show(j)})
 prev.onclick=()=>{if(editing){values.splice(0,4,...saved);editing=false;show(4)}else show(Math.max(0,index-1))}
 let saved=[]
 el('form').onsubmit=e=>{
  e.preventDefault()
  if(index<4&&!values[index].trim()){msg.textContent=t[13];field.firstChild.focus();return}
  if(index<3&&!editing)return show(index+1)
  if(!review())return
  if(index!==4){saved=values.slice();editing=false;show(4);return}
  try{
   ;[q.brand,hero.title,hero.body,hero.cta]=values.map(v=>v.trim())
   if(apply(validateProject(q))){accepted=true;d.close()}
  }catch{msg.textContent=t[22]}
 }
 order.onclick=async()=>{
  if(!review())return
  order.disabled=true
  try{
   const {websiteRequest}=await import('./service-models.mjs')
   if(d.open)websiteRequest(id,values.map(v=>v.trim()).join('\n'),order)
  }catch{msg.textContent=t[22]}finally{order.disabled=false}
 }
 document.body.append(d);d.showModal();show(0)
}
