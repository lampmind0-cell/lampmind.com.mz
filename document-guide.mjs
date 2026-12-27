import {TYPES} from './document-model.mjs'
const words={
 pt:['Qual é o nome do documento?','Quem assina? (opcional)','A quem se destina?','O que queres comunicar?','Que requisitos tens?','Rever as respostas','Voltar','Seguinte','Criar por conta própria','Encomendar à medida','Prévia editável','Título','Autor','Público','Objectivo','Requisitos','Por indicar','Modelo','Alterar modelo','Referências e outras opções','Escreve um título para continuar.','Preparar pedido','Guarda o pedido em TXT. Revê-o antes de contactar a LampMind. Nenhum ficheiro é anexado. Nada foi enviado ou cobrado.','Guardar pedido TXT','Contacto oficial','Evita dados confidenciais. Podes corrigir os campos na prévia.','Usar este modelo','Manter rascunho','Substituir o rascunho e retirar as referências actuais?','Escolhe um modelo','O teu rascunho permanece aberto.','O pedido inclui apenas as respostas.','Continua no editor para escrever o conteúdo do documento.'],
 en:['What is the document called?','Who signs it? (optional)','Who is it for?','What do you want to communicate?','What requirements apply?','Review your answers','Back','Next','Create it myself','Request a custom document','Editable preview','Title','Author','Audience','Objective','Requirements','Not specified','Template','Change template','References and more options','Enter a title to continue.','Prepare request','Save the request as TXT. Check it before contacting LampMind. No files are attached. Nothing has been sent or charged.','Save request as TXT','Official contact','Avoid confidential data. Select a preview field to edit it.','Use this template','Keep draft','Replace your draft and remove current references?','Choose a template','Your draft remains open.','Only your answers are included.','Continue in the editor to write your document.'],
 fr:['Quel est le titre du document ?','Qui signe ? (facultatif)','À qui est-il destiné ?','Quel message voulez-vous transmettre ?','Quelles sont les exigences ?','Vérifier les réponses','Retour','Suivant','Créer moi-même','Commander sur mesure','Aperçu modifiable','Titre','Auteur','Public','Objectif','Exigences','Non précisé','Modèle','Changer de modèle','Références et autres options','Indiquez un titre pour continuer.','Préparer la demande','Enregistrez la demande au format TXT. Relisez-la avant de contacter LampMind. Aucun fichier joint, aucun envoi ni paiement.','Enregistrer la demande TXT','Contact officiel','Évitez les données confidentielles. Sélectionnez un champ de l’aperçu pour le modifier.','Utiliser ce modèle','Garder le brouillon','Remplacer le brouillon et retirer les références actuelles ?','Choisissez un modèle','Votre brouillon reste ouvert.','Seules vos réponses sont incluses.','Poursuivez dans l’éditeur pour rédiger le document.'],
 es:['¿Cómo se llama el documento?','¿Quién lo firma? (opcional)','¿A quién va dirigido?','¿Qué quieres comunicar?','¿Qué requisitos tienes?','Revisar respuestas','Volver','Siguiente','Crear por mi cuenta','Encargar a medida','Vista previa editable','Título','Autor','Público','Objetivo','Requisitos','Sin indicar','Modelo','Cambiar de plantilla','Referencias y otras opciones','Escribe un título para continuar.','Preparar solicitud','Guarda la solicitud en TXT. Revísala antes de contactar con LampMind. No se adjuntan archivos. No se ha enviado ni cobrado nada.','Guardar solicitud TXT','Contacto oficial','Evita datos confidenciales. Selecciona un campo de la vista previa para editarlo.','Usar esta plantilla','Mantener borrador','¿Sustituir el borrador y retirar las referencias actuales?','Elige una plantilla','Tu borrador sigue abierto.','Solo se incluyen las respuestas.','Continúa en el editor para redactar el documento.']
}
const language=window.lmLocale?.current()?.language||'pt'
export const t=words[language]||words.pt
const names={
 en:['Academic report','Monograph','Business proposal','Professional CV','E-book','Slide presentation','Spreadsheet','Technical document'],
 fr:['Rapport universitaire','Monographie','Proposition commerciale','CV professionnel','Livre numérique','Diaporama','Feuille de calcul','Document technique'],
 es:['Informe académico','Monografía','Propuesta comercial','Currículum profesional','Libro digital','Presentación','Hoja de cálculo','Documento técnico']
}
export const typeName=k=>names[language]?.[Object.keys(TYPES).indexOf(k)]||TYPES[k].label
const keys=['title','author','audience','objective','constraints']
let index=0,editing=false
export function restart(){index=0;editing=false}
export function guide(box,draft,commit,go,download){
 const fields=keys.map(k=>box.querySelector('#f-'+k))
 const area=document.createElement('section')
 area.className='dg';area.lang=language
 area.innerHTML=`<div class="dg-line"><button type="button" class="secondary"></button><strong></strong></div>
 <progress max="5"></progress><h2 tabindex="-1"></h2><div class="dg-field"></div><p class="dg-hint"></p><p class="dg-error" role="alert"></p>
 <div class="dg-actions"><button class="secondary"></button><button></button><button class="secondary"></button></div>
 <div class="dg-request" hidden><p></p><button></button><a></a></div>
 <div class="dg-page"><h3></h3></div>`
 const el=q=>area.querySelector(q),field=el('.dg-field'),heading=el('h2'),err=el('.dg-error')
 const [prev,next,order]=area.querySelectorAll('.dg-actions button')
 const panel=el('.dg-request'),save=el('.dg-request button'),link=el('a'),model=el('.dg-line button')
 const more=document.createElement('details'),summary=document.createElement('summary')
 summary.textContent=t[19];more.append(summary);more.id='dg-more'
 const start=box.querySelector('#reference-heading')
 for(let n=start;n;){const after=n.nextElementSibling;more.append(n);n=after}
 box.replaceChildren(area,more)
 model.textContent=typeName(draft.type)+' ↗';model.title=t[18];model.setAttribute('aria-label',t[18]+' · '+typeName(draft.type))
 model.onclick=()=>{restart();go(0);box.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}
 prev.textContent=t[6];order.textContent=t[9];el('h3').textContent=t[10]
 const rows=fields.map((input,i)=>{
  input.maxLength=[180,150,300,1500,2000][i];input.placeholder=t[i];input.setAttribute('aria-labelledby','dg-title')
  const b=document.createElement('button'),key=document.createElement('span'),value=document.createElement('strong')
  b.type='button';key.textContent=t[11+i];b.append(key,value)
  b.onclick=()=>{commit();if(index===5)editing=true;show(i)}
  el('.dg-page').append(b)
  input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&input.tagName==='INPUT'){e.preventDefault();next.click()}}
  input.oninput=()=>{err.textContent='';value.textContent=input.value.trim()||t[16]}
  return {b,value}
 })
 heading.id='dg-title'
 function refresh(){rows.forEach(({value},j)=>{value.textContent=draft[keys[j]].trim()||t[16]})}
 function focus(){
  const target=index===5||matchMedia('(pointer: coarse)').matches?heading:fields[index]
  target.focus({preventScroll:true});box.scrollIntoView({block:'start',behavior:'instant'})
 }
 function show(i,move=true){
  index=i;panel.hidden=true;order.setAttribute('aria-expanded','false')
  field.replaceChildren();err.textContent='';heading.textContent=t[i]
  if(i<5){fields[i].value=draft[keys[i]];field.append(fields[i])}
  el('progress').value=Math.min(5,i+1);el('progress').setAttribute('aria-label',t[i])
  el('.dg-line strong').textContent=Math.min(5,i+1)+' / 5'
  el('.dg-hint').textContent=i===5?t[32]:t[25]
  prev.textContent=i===0&&!editing?t[18]:t[6]
  next.textContent=t[i===5?8:editing||i===4?5:7];order.hidden=i!==5
  rows.forEach(({b},j)=>b.classList.toggle('chosen',i===j));refresh()
  if(move)focus()
 }
 function valid(){
  if(draft.title.trim())return true
  show(0);err.textContent=t[20];fields[0].focus();return false
 }
 prev.onclick=()=>{commit();if(editing){editing=false;show(5)}else if(index===0)model.click();else show(index-1)}
 next.onclick=()=>{
  commit()
  if((index===0||index>=4||editing)&&!valid())return
  if(index===5){go(2);const h=box.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});return}
  const to=editing?5:index+1;editing=false;show(to)
 }
 const name=typeName(draft.type)
 el('.dg-request p').textContent=t[22]+' '+t[31]
 save.textContent=t[23];link.textContent=t[24]+' · lampmind0@gmail.com'
 link.href='mailto:lampmind0@gmail.com?subject='+encodeURIComponent('LampMind — '+name)
 order.onclick=()=>{if(!valid())return;panel.hidden=!panel.hidden;order.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)save.focus()}
 save.onclick=()=>{
  if(!valid())return
  const lines=['LampMind · '+t[21],t[17]+': '+name,...keys.map((k,i)=>t[11+i]+': '+(draft[k].trim()||t[16]))]
  download(lines.join('\n'),'txt','text/plain;charset=utf-8','-lampmind')
 }
 show(index,false)
 return {refresh,focus}
}
