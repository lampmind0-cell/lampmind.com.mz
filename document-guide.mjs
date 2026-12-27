import {TYPES,BRIEF_LIMITS} from './document-model.mjs'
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
const standardKeys=['title','author','audience','objective','constraints']
const proposalKeys=['title','author','audience','objective','proposalDeliverables','proposalDeadline','proposalCommercial','constraints','proposalNext']
const proposalWords={"pt":{"questions":["Qual é o nome da proposta?","Quem apresenta a proposta? (opcional)","A quem se destina a proposta?","Qual é o objectivo do cliente?","O que vais entregar?","Qual é o prazo e as etapas?","Qual é o investimento e as condições?","Quais são as exclusões e responsabilidades?","Qual é a validade e o próximo passo?"],"labels":["Título","Autor","Cliente","Objectivo","Entregáveis","Prazo","Investimento e condições","Exclusões e responsabilidades","Validade e próximos passos"],"hints":["Ex.: Proposta de website institucional.","Nome da pessoa ou organização que apresenta a proposta.","Indica o destinatário comercial; evita dados confidenciais.","Descreve a necessidade concreta do cliente, sem inventar factos.","Indica aquilo que será efectivamente entregue, incluindo limites reais.","Indica o prazo e as etapas que já conheces; deixa vazio quando por confirmar.","Indica o valor, moeda e condições de pagamento apenas se definidos.","Distingue o que está incluído e o que não está, bem como as responsabilidades.","Indica validade, condições de aceitação ou contacto apenas quando conhecidos."],"auto":"Gerar proposta local","manual":"Continuar sem gerar","review":"A partir das respostas, o modelo local preenche as secções vazias da proposta. Nada é inventado, enviado ou cobrado. A geração não usa IA nem traduz o texto. Podes continuar a editar e rever."},"en":{"questions":["What is the proposal called?","Who issues it? (optional)","Who is the proposal for?","What is the customer's objective?","What will you deliver?","What are the timing and stages?","What are the cost and terms?","What are the exclusions and responsibilities?","What are the validity and next steps?"],"labels":["Title","Issuer","Recipient","Objective","Deliverables","Timing","Cost and terms","Exclusions and responsibilities","Validity and next steps"],"hints":["For example: Business website proposal.","Name of the person or organization issuing the proposal.","Enter the intended business recipient; avoid confidential data.","Describe the customer's actual need, without inventing facts.","Specify what will actually be delivered and any limits.","Enter only confirmed timing and stages; leave blank if unknown.","Enter amount, currency and terms only if defined.","Separate inclusions, exclusions and responsibilities.","Enter known validity, acceptance conditions or contact only."],"auto":"Generate local proposal","manual":"Continue without generating","review":"The local template fills empty proposal sections using your answers. Nothing is invented, sent or charged. It does not use AI or translate text; section titles remain in Portuguese. You can edit and review."},"fr":{"questions":["Quel est le titre de la proposition ?","Qui présente la proposition ? (facultatif)","À qui s’adresse la proposition ?","Quel est l’objectif du client ?","Que livrerez-vous ?","Quels sont les délais et les étapes ?","Quels sont le coût et les conditions ?","Quelles sont les exclusions et responsabilités ?","Quelle est la validité et la suite ?"],"labels":["Titre","Auteur","Destinataire","Objectif","Livrables","Délais","Coût et conditions","Exclusions et responsabilités","Validité et suite"],"hints":["Exemple : proposition de site web professionnel.","Nom de la personne ou de l’organisation émettrice.","Indiquez le destinataire commercial ; évitez les données confidentielles.","Décrivez le besoin réel, sans inventer de faits.","Indiquez les livrables et les limites réelles.","Indiquez seulement les délais connus ; laissez vide si inconnus.","Indiquez le montant, la devise et les conditions définies.","Distinguez inclusions, exclusions et responsabilités.","Indiquez seulement la validité et les étapes connues."],"auto":"Générer la proposition locale","manual":"Continuer sans générer","review":"Le modèle local remplit les sections vides à partir de vos réponses. Aucun fait inventé, aucun envoi ni paiement. Pas d’IA ni de traduction ; les titres des sections restent en portugais. Vous pouvez modifier et relire."},"es":{"questions":["¿Cómo se llama la propuesta?","¿Quién presenta la propuesta? (opcional)","¿A quién va dirigida?","¿Cuál es el objetivo del cliente?","¿Qué entregarás?","¿Cuáles son los plazos y etapas?","¿Cuál es la inversión y las condiciones?","¿Cuáles son las exclusiones y responsabilidades?","¿Cuál es la validez y el siguiente paso?"],"labels":["Título","Autor","Destinatario","Objetivo","Entregables","Plazo","Inversión y condiciones","Exclusiones y responsabilidades","Validez y siguiente paso"],"hints":["Por ejemplo: propuesta de sitio web profesional.","Nombre de la persona u organización que presenta la propuesta.","Indica el destinatario comercial; evita datos confidenciales.","Describe la necesidad real del cliente, sin inventar datos.","Indica lo que realmente se entregará y sus límites.","Indica plazos conocidos; deja vacío si no se han definido.","Indica importe, moneda y condiciones únicamente si están definidos.","Distingue inclusiones, exclusiones y responsabilidades.","Indica solo la validez y los siguientes pasos que se conozcan."],"auto":"Generar propuesta local","manual":"Continuar sin generar","review":"La plantilla local rellena secciones vacías con tus respuestas. No inventa, envía ni cobra nada. No utiliza IA ni traduce textos; los títulos de las secciones quedan en portugués. Puedes editar y revisar."}}

let index=0,editing=false
export function restart(){index=0;editing=false}
export function guide(box,draft,commit,go,download,prepareProposal){
 const isProposal=draft.type==='proposal',proposal=proposalWords[language]||proposalWords.pt,keys=isProposal?proposalKeys:standardKeys,count=keys.length;
 const questions=isProposal?proposal.questions:t.slice(0,5),labels=isProposal?proposal.labels:t.slice(11,16);
 const fields=keys.map(k=>box.querySelector('#f-'+k))
 if(index>count)restart();
 const area=document.createElement('section')
 area.className='dg';area.lang=language
 area.innerHTML=`<div class="dg-line"><button type="button" class="secondary"></button><strong></strong></div>
 <progress max="1"></progress><h2 tabindex="-1"></h2><div class="dg-field"></div><p class="dg-hint"></p><p class="dg-error" role="alert"></p>
 <div class="dg-actions"><button class="secondary"></button><button></button><button class="secondary" data-proposal-manual hidden></button><button class="secondary"></button></div>
 <div class="dg-request" hidden><p></p><button></button><a></a></div>
 <div class="dg-page"><h3></h3></div>`
 const el=q=>area.querySelector(q),field=el('.dg-field'),heading=el('h2'),err=el('.dg-error')
 const [prev,next,manual,order]=area.querySelectorAll('.dg-actions button')
 const panel=el('.dg-request'),save=el('.dg-request button'),link=el('a'),model=el('.dg-line button')
 const more=document.createElement('details'),summary=document.createElement('summary')
 summary.textContent=t[19];more.append(summary);more.id='dg-more'
 const start=box.querySelector('#reference-heading')
 for(let n=start;n;){const after=n.nextElementSibling;more.append(n);n=after}
 box.replaceChildren(area,more)
 model.textContent=typeName(draft.type)+' ↗';model.title=t[18];model.setAttribute('aria-label',t[18]+' · '+typeName(draft.type))
 model.onclick=()=>{restart();go(0);box.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}
 prev.textContent=t[6];order.textContent=t[9];manual.textContent=proposal.manual;el('progress').max=count;el('h3').textContent=t[10]
 const rows=fields.map((input,i)=>{
  input.maxLength=BRIEF_LIMITS[keys[i]];input.placeholder=isProposal?proposal.hints[i]:questions[i];input.setAttribute('aria-labelledby','dg-title')
  const b=document.createElement('button'),key=document.createElement('span'),value=document.createElement('strong')
  b.type='button';key.textContent=labels[i];b.append(key,value)
  b.onclick=()=>{commit();if(index===count)editing=true;show(i)}
  el('.dg-page').append(b)
  input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&input.tagName==='INPUT'){e.preventDefault();next.click()}}
  input.oninput=()=>{err.textContent='';value.textContent=input.value.trim()||t[16]}
  return {b,value}
 })
 heading.id='dg-title'
 function refresh(){rows.forEach(({value},j)=>{value.textContent=draft[keys[j]].trim()||t[16]})}
 function focus(){
  const target=index===count||matchMedia('(pointer: coarse)').matches?heading:fields[index]
  target.focus({preventScroll:true});box.scrollIntoView({block:'start',behavior:'instant'})
 }
 function show(i,move=true){
  index=i;panel.hidden=true;order.setAttribute('aria-expanded','false')
  field.replaceChildren();err.textContent='';heading.textContent=i===count?t[5]:questions[i]
  if(i<count){fields[i].value=draft[keys[i]];field.append(fields[i])}
  el('progress').value=Math.min(count,i+1);el('progress').setAttribute('aria-label',heading.textContent)
  el('.dg-line strong').textContent=Math.min(count,i+1)+' / '+count
  el('.dg-hint').textContent=i===count?(isProposal?proposal.review:t[32]):(isProposal?proposal.hints[i]+' '+t[25]:t[25])
  prev.textContent=i===0&&!editing?t[18]:t[6]
  next.textContent=i===count?(isProposal?proposal.auto:t[8]):t[editing||i===count-1?5:7];order.hidden=i!==count;manual.hidden=!isProposal||i!==count
  rows.forEach(({b},j)=>b.classList.toggle('chosen',i===j));refresh()
  if(move)focus()
 }
 function valid(){
  if(draft.title.trim())return true
  show(0);err.textContent=t[20];fields[0].focus();return false
 }
 prev.onclick=()=>{commit();if(editing){editing=false;show(count)}else if(index===0)model.click();else show(index-1)}
 next.onclick=()=>{
  commit()
  if((index===0||index>=count-1||editing)&&!valid())return
  if(index===count){if(isProposal)prepareProposal?.();go(2);const h=box.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});return}
  const to=editing?count:index+1;editing=false;show(to)
 }
 manual.onclick=()=>{commit();if(!valid())return;go(2);const h=box.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true})}
 const name=typeName(draft.type)
 el('.dg-request p').textContent=t[22]+' '+t[31]
 save.textContent=t[23];link.textContent=t[24]+' · lampmind0@gmail.com'
 link.href='mailto:lampmind0@gmail.com?subject='+encodeURIComponent('LampMind — '+name)
 order.onclick=()=>{if(!valid())return;panel.hidden=!panel.hidden;order.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)save.focus()}
 save.onclick=()=>{
  if(!valid())return
  const lines=['LampMind · '+t[21],t[17]+': '+name,...keys.map((k,i)=>labels[i]+': '+(draft[k].trim()||t[16]))]
  download(lines.join('\n'),'txt','text/plain;charset=utf-8','-lampmind')
 }
 show(index,false)
 return {refresh,focus}
}
