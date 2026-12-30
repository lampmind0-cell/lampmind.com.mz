import {accompany,categories} from './acompanhado.mjs';
import {gallery,imageURL,templateProject} from './website-gallery.mjs';
import {visualHTML} from './website-visual-state.mjs';
import {TYPES} from './document-model.mjs';
const groups=[
 {id:'website',label:'Websites',items:gallery.map(g=>({id:g.id,name:g.sector.replace(' · exemplo',''),brand:g.brand,description:g.intro,image:imageURL(g.id),href:'./website-studio.html?modelo='+g.id,kind:'website'}))},
 {id:'chatbot',label:'Chatbots',items:[['atendimento','Atendimento ao cliente','Respostas rápidas a pedidos e dúvidas.'],['restaurante','Restaurantes','Menu, reservas e encomendas.'],['negocio','Lojas e negócios','Produtos, preços e condições.']].map(([id,name,description])=>({id,name,description,image:'./assets/service-models/chatbot-'+id+'.webp',href:'./chatbot-studio.html?modelo='+id,kind:'chatbot'}))},
 {id:'document',label:'Documentos',items:Object.entries(TYPES).map(([id,x])=>({id,name:x.label,description:x.desc,image:'./assets/service-models/document-'+id+'.webp',href:'./document-studio.html?modelo='+id,kind:'document'}))},
 {id:'design',label:'Design e imagens',items:[{id:'media',name:'Criação de imagens e design',description:'Edita textos, cores e imagens próprias.',image:'./assets/service-models/design-media.webp',href:'./media-studio.html',kind:'design'}]},
 {id:'technical',label:'Engenharia e inovação',items:[['projectos','Projectos de engenharia','Concepção, documentação e planeamento.'],['simulacao','Software de simulação','Simuladores eléctricos, energéticos e educativos.'],['automacao','Automação e IoT','Sensores, monitorização e controlo.'],['modelacao','Modelação 3D','Modelos, ambientes e protótipos.'],['investigacao','Investigação e prototipagem','Provas de conceito e validação técnica.']].map(([id,name,description])=>({id,name,description,image:id==='modelacao'?'./assets/highlights/rotor-poster.webp':'./assets/service-models/engineering-'+id+'.webp',kind:'technical'}))}
];
groups[0].items.unshift({id:'premium',name:'Pizzaria · ementa interactiva',brand:'Fornalha 258',description:'Personaliza a ementa, ingredientes, tamanhos e preços. Experimenta o carrinho e a reserva demonstrativos.',image:'./assets/service-models/pizzaria-fornalha.webp',alternateImage:'./assets/website-gallery/restaurante-premium.webp',href:'./restaurante-studio.html',kind:'premium'});
const n=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e},button=(text,fn,cls='')=>{const b=n('button',cls,text);b.type='button';b.onclick=fn;return b};
// PT, EN, FR, ES. O conteúdo original do editor mantém-se separado da ficha.
const languages=['pt','en','fr','es']
const labels={
 "title":["Serviços e modelos","Services and templates","Services et modèles","Servicios y modelos"],
 "intro":["Cria documentos directamente. Nos outros serviços, personaliza a prévia e pede orçamento à LampMind.","Create documents directly; customise other service previews and request a quote.","Créez vos documents directement ; personnalisez les autres aperçus et demandez un devis.","Crea documentos directamente; personaliza las demás vistas previas y pide presupuesto."],
 "custom":["Criar à medida","Create to order","Créer sur mesure","Crear a medida"],
 "customDesc":["Tens uma ideia própria? Descreve-a ou junta uma amostra.","Have your own idea? Describe it or add a reference.","Vous avez une idée ? Décrivez-la ou joignez une référence.","¿Tienes una idea propia? Descríbela o añade una referencia."],
 "customBadge":["O teu projecto","Your project","Votre projet","Tu proyecto"],
 "customHint":["Sem modelo obrigatório","No template required","Sans modèle imposé","Sin modelo obligatorio"],
 "customWebsiteHint":["Projecto por encomenda · sem modelo","Built to order · no template","Projet sur mesure · sans modèle","Proyecto por encargo · sin plantilla"],
 "essential":["Prévia Essencial","Essential preview","Aperçu Essentiel","Vista previa Esencial"],
 "model":["Ver modelo","View template","Voir le modèle","Ver modelo"],
 "edit":["Personalizar prévia","Customise preview","Personnaliser l’aperçu","Personalizar vista previa"],"createDoc":["Criar documento","Create document","Créer un document","Crear documento"],
 "order":["Pedir orçamento","Request a quote","Demander un devis","Pedir presupuesto"],
 "back":["Voltar à Loja","Back to store","Retour à la boutique","Volver a la tienda"],
 "services":["Serviços","Services","Services","Servicios"],
 "service":["Ver serviço","View service","Voir le service","Ver servicio"],
 "quote":["Pedir orçamento é gratuito. A encomenda só fica confirmada após aceitares a proposta e o pagamento ser confirmado.","The team reviews your project; payment follows your approval of the quote.","L’équipe étudie votre projet ; paiement après acceptation du devis.","El equipo evalúa el proyecto; se acuerda el pago después de aceptar el presupuesto."],
 "notice":["Guarda o pedido neste dispositivo. Para pedir orçamento, anexa o ficheiro a um e-mail para a LampMind. Nada é enviado ou cobrado aqui.","Save the request on this device. To ask for a quote, attach the file to an email to LampMind. Nothing is sent or charged here.","Enregistrez la demande sur cet appareil. Pour obtenir un devis, joignez le fichier à un e-mail à LampMind. Aucun envoi ni paiement ici.","Guarda la solicitud en este dispositivo. Para pedir presupuesto, adjunta el archivo a un correo para LampMind. Aquí no se envía ni se cobra nada."],
 "question":["O que queres que a equipa prepare?","What would you like the team to prepare?","Que souhaitez-vous que l’équipe prépare ?","¿Qué quieres que prepare el equipo?"],
 "example":["Exemplo: Preciso de uma proposta e do prazo de entrega.","Example: I need a proposal and a delivery date.","Exemple : Je souhaite une proposition et un délai de livraison.","Ejemplo: Necesito una propuesta y un plazo de entrega."],
 "optional":["Juntar uma referência (opcional)","Add a reference (optional)","Ajouter une référence (facultatif)","Añadir una referencia (opcional)"],
 "url":["Referência (opcional)","Reference link (optional)","Lien de référence (facultatif)","Enlace de referencia (opcional)"],
 "file":["Amostra ou ficheiro (opcional, permanece no teu dispositivo)","Sample or file (optional, stays on your device)","Exemple ou fichier (facultatif, reste sur votre appareil)","Muestra o archivo (opcional, queda en tu dispositivo)"],
 "save":["Guardar pedido (.txt)","Save request (.txt)","Enregistrer la demande (.txt)","Guardar solicitud (.txt)"],
 "attachment":["O pedido inclui apenas o nome da amostra. Anexa-a à parte se quiseres partilhá-la.","The request only includes the sample file name. Attach the sample separately to share it.","Seul le nom du fichier figure dans la demande. Pour le partager, joignez-le séparément.","La solicitud solo incluye el nombre del archivo. Adjúntalo por separado si quieres compartirlo."],
 "contact":["Contacto oficial","Official contact","Contact officiel","Contacto oficial"],
 "required":["Descreve o que precisas.","Describe what you need.","Décrivez votre besoin.","Describe lo que necesitas."],
 "invalid":["Indica uma ligação válida.","Enter a valid link.","Saisissez un lien valide.","Introduce un enlace válido."],
 "error":["Não foi possível guardar o pedido. Tenta novamente.","Could not save the request. Try again.","Impossible d’enregistrer la demande. Réessayez.","No se pudo guardar la solicitud. Inténtalo de nuevo."],
 "saved":["Confirma a descarga e anexa o ficheiro ao teu e-mail. O pedido ainda não foi enviado.","Check your downloads and attach the file to your email. The request has not been sent.","Vérifiez vos téléchargements et joignez le fichier à votre e-mail. La demande n’a pas été envoyée.","Comprueba la descarga y adjunta el archivo al correo. La solicitud aún no se ha enviado."],
 "estimate":["Ver estimativa de preço","View price estimate","Voir l’estimation du prix","Ver precio estimado"],
 "leave":["Tens um pedido ainda aberto. Voltar à Loja sem guardar?","You have an open request. Return to the store without saving?","Une demande est en cours. Revenir à la boutique sans enregistrer ?","Tienes una solicitud abierta. ¿Volver a la tienda sin guardar?"],
 "leaveEdit":["Abrir o editor sem guardar o pedido?","Open the editor without saving your request?","Ouvrir l’éditeur sans enregistrer la demande ?","¿Abrir el editor sin guardar la solicitud?"],
 "leaveQuote":["Abrir a estimativa sem guardar o pedido?","Open the estimate without saving your request?","Afficher l’estimation sans enregistrer la demande ?","¿Abrir la estimación sin guardar la solicitud?"],
 "txt":["PEDIDO DE PROJECTO","PROJECT REQUEST","DEMANDE DE PROJET","SOLICITUD DE PROYECTO"],
 "type":["Serviço","Service","Service","Servicio"],
 "goal":["Objectivo","Goal","Objectif","Objetivo"],
 "link":["Referência","Reference","Référence","Referencia"],
 "sample":["Ficheiro de referência","Reference file","Fichier de référence","Archivo de referencia"],
 "none":["Não indicado","Not provided","Non renseigné","No indicado"],
 "preview":["Pré-visualização do modelo","Template preview","Aperçu du modèle","Vista previa del modelo"],
 "hello":["Olá! Como posso ajudar?","Hello! How can I help?","Bonjour ! Comment puis-je vous aider ?","¡Hola! ¿Cómo puedo ayudarte?"],
 "more":["Quero saber mais.","I’d like to know more.","Je souhaite en savoir plus.","Quiero saber más."],
 "columns":["Descrição · Quantidade · Valor unitário · Total","Description · Quantity · Unit price · Total","Description · Quantité · Prix unitaire · Total","Descripción · Cantidad · Precio unitario · Total"],
 "website":["Websites","Websites","Sites web","Sitios web"],
 "chatbot":["Chatbots","Chatbots","Chatbots","Chatbots"],
 "document":["Documentos","Documents","Documents","Documentos"],
 "design":["Design e imagens","Design and images","Création et images","Diseño e imágenes"],
 "technical":["Engenharia e inovação","Engineering and innovation","Ingénierie et innovation","Ingeniería e innovación"]
}
const descriptions={
 "premium":["Pizzeria · Interactive menu;Edit the menu, ingredients, sizes and prices. Try the demo basket and reservations.","Pizzeria · Menu interactif;Modifiez le menu, les ingrédients, les tailles et les prix. Testez le panier et les réservations de démonstration.","Pizzería · Menú interactivo;Edita el menú, los ingredientes, los tamaños y los precios. Prueba el carrito y las reservas de demostración."],
 "clinica":["Dental clinic;Introduce the space and practical information for visitors.","Clinique dentaire;Présentez les locaux et les informations pratiques pour les visiteurs.","Clínica dental;Presenta el espacio y la información práctica para visitantes."],
 "oficina":["Auto workshop;Explain the workshop and how service requests are prepared.","Garage automobile;Présentez l’atelier et la préparation des demandes de service.","Taller de automóviles;Presenta el taller y cómo preparar las solicitudes de servicio."],
 "retalho":["Retail;Showcase a collection and its accessories.","Commerce de détail;Présentez une collection et ses accessoires.","Comercio minorista;Presenta una colección y sus accesorios."],
 "website-restaurante":["Restaurant;Showcase the menu and dining experience.","Restaurant;Présentez le menu et l’ambiance du restaurant.","Restaurante;Presenta el menú y el ambiente del restaurante."],
 "portfolio":["Portfolio;Present selected work and projects.","Portfolio;Présentez vos réalisations et projets.","Portafolio;Presenta tus trabajos y proyectos."],
 "empresa":["Business services;Explain the services your business offers.","Services aux entreprises;Présentez les services de votre entreprise.","Servicios empresariales;Explica los servicios de tu empresa."],
 "formacao":["Education;Present courses and learning opportunities.","Formation;Présentez les cours et les possibilités de formation.","Formación;Presenta cursos y oportunidades de aprendizaje."],
 "engenharia":["Engineering;Present technical services and projects.","Ingénierie;Présentez vos services et projets techniques.","Ingeniería;Presenta servicios y proyectos técnicos."],
 "atendimento":["Customer service;Quick answers to common requests and questions.","Service client;Réponses rapides aux demandes et questions courantes.","Atención al cliente;Respuestas rápidas a consultas frecuentes."],
 "chatbot-restaurante":["Restaurants;Menu, bookings and orders.","Restaurants;Menu, réservations et commandes.","Restaurantes;Menú, reservas y pedidos."],
 "negocio":["Shops and businesses;Products, prices and terms.","Boutiques et entreprises;Produits, prix et conditions.","Tiendas y negocios;Productos, precios y condiciones."],
 "media":["Image creation and design;Edit text, colours and your own images.","Création graphique;Modifiez le texte, les couleurs et vos images.","Creación de imágenes y diseño;Edita textos, colores e imágenes propias."],
 "projectos":["Engineering projects;Design, documentation and planning.","Projets d’ingénierie;Conception, documentation et planification.","Proyectos de ingeniería;Diseño, documentación y planificación."],
 "simulacao":["Simulation software;Electrical, energy and educational simulators.","Logiciels de simulation;Simulateurs électriques, énergétiques et pédagogiques.","Software de simulación;Simuladores eléctricos, energéticos y educativos."],
 "automacao":["Automation and IoT;Sensors, monitoring and control.","Automatisation et IoT;Capteurs, surveillance et commande.","Automatización e IoT;Sensores, supervisión y control."],
 "modelacao":["3D modelling;Models, environments and prototypes.","Modélisation 3D;Modèles, environnements et prototypes.","Modelado 3D;Modelos, entornos y prototipos."],
 "investigacao":["Research and prototyping;Proofs of concept and technical validation.","Recherche et prototypage;Preuves de concept et validation technique.","Investigación y prototipado;Pruebas de concepto y validación técnica."],
 "report":["Academic report;Organise your study and findings.;Summary;Introduction;Literature review;Theoretical framework;Methodology;Results and discussion","Rapport universitaire;Organisez votre étude et ses résultats.;Résumé;Introduction;Revue de littérature;Cadre théorique;Méthodologie;Résultats et discussion","Informe académico;Organiza el estudio y sus resultados.;Resumen;Introducción;Revisión bibliográfica;Marco teórico;Metodología;Resultados y discusión"],
 "monograph":["Monograph;Structure an academic research project.;Summary;Abstract;Introduction;Problem and objectives;Literature review;Theoretical framework","Monographie;Structurez votre recherche universitaire.;Résumé;Résumé en anglais;Introduction;Problème et objectifs;Revue de littérature;Cadre théorique","Monografía;Estructura una investigación académica.;Resumen;Resumen en inglés;Introducción;Problema y objetivos;Revisión bibliográfica;Marco teórico"],
 "proposal":["Business proposal;Present a solution and its terms.;Client context;Objective;Solution and deliverables;Timeline and stages;Cost and terms;Exclusions and responsibilities","Proposition commerciale;Présentez une solution et ses conditions.;Contexte du client;Objectif;Solution et livrables;Calendrier et étapes;Coût et conditions;Exclusions et responsabilités","Propuesta comercial;Presenta una solución y sus condiciones.;Contexto del cliente;Objetivo;Solución y entregables;Plazo y etapas;Inversión y condiciones;Exclusiones y responsabilidades"],
 "cv":["Professional CV;Highlight experience and skills.;Profile;Work experience;Education;Skills;Projects and certifications;Languages","CV professionnel;Mettez en valeur votre expérience et vos compétences.;Profil;Expérience professionnelle;Formation;Compétences;Projets et certifications;Langues","Currículum profesional;Destaca tu experiencia y habilidades.;Perfil;Experiencia profesional;Formación;Competencias;Proyectos y certificaciones;Idiomas"],
 "ebook":["E-book;Plan your book chapter by chapter.;Introduction;Chapter 1;Chapter 2;Chapter 3;Conclusion;Resources and references","Livre numérique;Préparez votre livre chapitre par chapitre.;Introduction;Chapitre 1;Chapitre 2;Chapitre 3;Conclusion;Ressources et références","Libro digital;Planifica tu libro por capítulos.;Introducción;Capítulo 1;Capítulo 2;Capítulo 3;Conclusión;Recursos y referencias"],
 "slides":["Slide presentation;Plan the main points of your talk.;Background;Objectives;Key concepts;Development;Results;Conclusion","Diaporama;Préparez les points clés de votre présentation.;Contexte;Objectifs;Concepts clés;Développement;Résultats;Conclusion","Presentación de diapositivas;Organiza las ideas principales.;Contexto;Objetivos;Conceptos clave;Desarrollo;Resultados;Conclusión"],
 "sheet":["Spreadsheet;Organise quantities, prices and totals.","Feuille de calcul;Organisez les quantités, les prix et les totaux.","Hoja de cálculo;Organiza cantidades, precios y totales."],
 "technical":["Technical document;Document requirements and calculations.;Scope;References and standards;Requirements and inputs;Assumptions and limits;Technical development;Calculations and results","Document technique;Documentez les exigences et les calculs.;Objectif et périmètre;Références et normes;Exigences et données;Hypothèses et limites;Développement technique;Calculs et résultats","Documento técnico;Documenta requisitos y cálculos.;Objetivo y alcance;Referencias y normas;Requisitos y datos;Supuestos y límites;Desarrollo técnico;Cálculos y resultados"]
}
const copy=languages.map((lang,i)=>({lang,...Object.fromEntries(Object.entries(labels).map(([key,a])=>[key,a[i]]))}))
function current(){
 const code=(window.lmLocale?.current?.()?.language||document.documentElement.lang||'pt').slice(0,2).toLowerCase()
 return copy[languages.indexOf(code)]||copy[0]
}
function localItem(item,t){
 const key=item.id==='restaurante'?item.kind+'-'+item.id:item.id
 const text=descriptions[key]?.[languages.indexOf(t.lang)-1]
 if(!text)return item
 const [name,description,...sections]=text.split(';')
 return {...item,name,description,sections}
}
const groupParams=new URLSearchParams(location.search).getAll('modelGroup');
const returnGroup=groupParams.length===1&&groups.some(g=>g.id===groupParams[0])?groupParams[0]:null;
let dialog=null,tab=returnGroup,restoreGroup=!!returnGroup;
const returnKey='lm-shop-model-v1'
function remember(item){
 try{sessionStorage.setItem(returnKey,JSON.stringify([tab,item.id]))}catch{}
}
function restoreSelection(slot){
 const active=slot.querySelector('.lm-model-tab[aria-pressed=true]')
 active?.scrollIntoView({inline:'nearest',block:'nearest',behavior:'instant'})
 let card
 try{
  const [group,id]=JSON.parse(sessionStorage.getItem(returnKey)||'[]')
  if(group===tab)card=Array.from(slot.querySelectorAll('.lm-model-card')).find(b=>b.dataset.model===id)
  sessionStorage.removeItem(returnKey)
 }catch{}
 card?.scrollIntoView({inline:'center',block:'nearest',behavior:'instant'})
 ;(card||active)?.focus({preventScroll:true})
}
const draftOpen=d=>{const f=d?.querySelector('.lm-model-request');return !!f&&(!!f.querySelector('textarea')?.value.trim()||!!f.querySelector('input[type=url]')?.value.trim()||!!f.querySelector('input[type=file]')?.files.length)};
function close(){if(draftOpen(dialog)&&!confirm(current().leave))return;dialog?.close()}
function link(text,href,cls){const a=n('a',cls,text);a.href=href;return a}
function focusRequest(form){
 const target=matchMedia('(pointer: coarse)').matches?'h3':'textarea'
 form.querySelector(target).focus({preventScroll:true})
}
function orderPanel(d,item,t,brief){
 const f=n('form','lm-model-request'),heading=n('h3','',t.order)
 heading.tabIndex=-1;f.noValidate=true
 f.append(heading,n('p','',t.notice))
 const label=n('label','',t.question),textarea=n('textarea')
 if(brief)textarea.value=brief;textarea.required=true;textarea.maxLength=2000;textarea.placeholder=t.example;label.append(textarea)
 const ref=n('label','',t.url),url=n('input')
 url.type='url';url.maxLength=500;url.placeholder='https://…';ref.append(url)
 const files=n('label','',t.file),file=n('input')
 file.type='file';file.accept='.pdf,.docx,.png,.jpg,.jpeg,.webp,.txt';files.append(file)
 const submit=n('button','lm-model-primary',t.save);submit.type='submit'
 const options=n('details'),contact=n('p','lm-model-note')
 options.append(n('summary','',t.optional),ref,files,n('p','lm-model-note',t.attachment))
 const mail=link('lampmind0@gmail.com','mailto:lampmind0@gmail.com?subject='+encodeURIComponent('LampMind — '+item.name),'lm-model-contact')
 contact.append(t.contact+': ',mail)
 const status=n('p','lm-model-note');status.setAttribute('role','status')
 f.oninput=e=>{e.target.setCustomValidity('');status.textContent=''}
 f.append(label,options,submit,status,contact)
 f.onsubmit=e=>{
  e.preventDefault()
  const invalid=!textarea.value.trim()?textarea:!url.validity.valid?url:null
  if(invalid){
   if(invalid===url)options.open=true
   status.textContent=invalid===url?t.invalid:t.required
   invalid.setCustomValidity(status.textContent);invalid.reportValidity();return
  }
  const text=['LAMPMIND · '+t.txt,t.type+': '+item.name,t.goal+': '+textarea.value.trim(),t.link+': '+(url.value.trim()||t.none),t.sample+': '+(file.files[0]?.name||t.none)].join('\n')
  const a=n('a')
  try{
   const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
   a.href=u;a.download='pedido-lampmind-'+item.id+'.txt'
   setTimeout(()=>URL.revokeObjectURL(u),1000)
   document.body.append(a);a.click();status.textContent=t.saved
  }catch{status.textContent=t.error}finally{a.remove()}
 }
 if(!item.custom&&['website','premium','chatbot'].includes(item.kind)){
  const estimate=link(t.estimate,'./servicos-digitais.html?servico='+(item.kind==='chatbot'?'chatbot':'website')+'&modelo='+encodeURIComponent(item.id),'lm-model-secondary')
  estimate.addEventListener('click',e=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&draftOpen(d)&&!confirm(t.leaveQuote))e.preventDefault()})
  f.append(estimate)
 }
 const body=d.querySelector('.lm-model-dialog-body')
 const back=button('← '+item.name,()=>{
  f.hidden=true;body.hidden=false;d.scrollTop=0;body.querySelector('.lm-model-actions button').focus()
 },'lm-model-secondary')
 if(!brief&&body){f.prepend(back);body.hidden=true}d.append(f);d.scrollTop=0;focusRequest(f)
}
export function websiteRequest(id,brief,trigger){
 const source=groups.find(g=>g.id==='website').items.find(x=>x.id===id)
 if(!source||dialog?.open||!brief||brief.length>2000)return
 const t=current(),d=n('dialog','lm-model-dialog'),header=n('header','lm-model-dialog-header')
 dialog=d;d.lang=t.lang;d.setAttribute('aria-label',t.order)
 header.append(n('div','lm-model-kicker','LampMind'),button(t.back,close,'lm-model-close'))
 d.append(header);document.body.append(d)
 d.oncancel=e=>{e.preventDefault();close()}
 d.onclose=()=>{d.remove();dialog=null;trigger.focus()}
 d.showModal();orderPanel(d,localItem(source,t),t,brief)
}
async function detail(item,trigger){
 if(current().lang==='pt'&&['website','premium','design','technical'].includes(item.kind))return accompany(item,trigger)
 if(dialog?.open)return;const t=current();item=localItem(item,t);const d=n('dialog','lm-model-dialog');d.lang=t.lang;dialog=d;d.setAttribute('aria-label',item.name);
 const header=n('header','lm-model-dialog-header');header.append(n('div','lm-model-kicker','LampMind Marketplace'),button(t.back,close,'lm-model-close'));d.append(header);
 const body=n('div','lm-model-dialog-body'),preview=n('div','lm-model-detail-preview'),info=n('div','lm-model-detail-info'),image=n('img');image.src=item.image;image.alt=item.name;preview.append(image);if(item.kind==='premium'){preview.classList.add('lm-pizza-preview');const alternate=n('img','lm-pizza-alternate');alternate.src=item.alternateImage;alternate.alt='';alternate.setAttribute('aria-hidden','true');preview.append(alternate)}
 info.append(n('div','lm-model-kicker',t[tab]||t.services),n('h2','',item.name),n('p','',item.description));
 if(item.brand)info.append(n('p','lm-model-brand',item.brand));
 const actions=n('div','lm-model-actions');if(item.href){
  const websiteModel=['website','premium'].includes(item.kind);
  const createWebsite=({pt:'Criar o meu website',en:'Create my website',fr:'Créer mon site web',es:'Crear mi sitio web'})[t.lang]||'Criar o meu website';
  const chatbotCTA={
   atendimento:['Criar chatbot de atendimento','Create a customer service chatbot','Créer un chatbot de service client','Crear chatbot de atención al cliente'],
   restaurante:['Criar chatbot para restaurante','Create a restaurant chatbot','Créer un chatbot pour restaurant','Crear chatbot para restaurante'],
   negocio:['Criar chatbot para o meu negócio','Create a chatbot for my business','Créer un chatbot pour mon entreprise','Crear chatbot para mi negocio']
  };
  const essentialModel=item.kind==='chatbot'&&Object.hasOwn(chatbotCTA,item.id);
  const edit=link(essentialModel?chatbotCTA[item.id][languages.indexOf(t.lang)]:item.kind==='document'?t.createDoc:websiteModel?createWebsite:t.edit,essentialModel?'./chatbot-standard.html?modelo='+encodeURIComponent(item.id):item.href,'lm-model-primary')
  edit.addEventListener('click',e=>{
   if(draftOpen(d)&&!confirm(t.leaveEdit)){e.preventDefault();return}
   remember(item)
  })
  actions.append(edit)
 }
 if(!['document','website','premium'].includes(item.kind))info.append(n('p','lm-model-note',t.quote));
 const prices={website:['Desde 4 500 MZN','From 4,500 MZN','Dès 4 500 MZN','Desde 4 500 MZN'],chatbot:['Desde 2 000 MZN','From 2,000 MZN','Dès 2 000 MZN','Desde 2 000 MZN'],premium:['Sob orçamento','Quote required','Sur devis','Bajo presupuesto'],design:['Sob orçamento','Quote required','Sur devis','Bajo presupuesto'],technical:['Sob orçamento','Quote required','Sur devis','Bajo presupuesto']};if(prices[item.kind]&&!['website','premium'].includes(item.kind))info.append(n('strong','lm-model-note',prices[item.kind][languages.indexOf(t.lang)]))
 if(!['website','premium','chatbot'].includes(item.kind))actions.append(button(t.order,()=>{if(!d.querySelector('.lm-model-request'))orderPanel(d,item,t);else{body.hidden=true;d.querySelector('.lm-model-request').hidden=false;d.scrollTop=0;focusRequest(d.querySelector('form'))}},item.href?'lm-model-secondary':'lm-model-primary'));
 info.append(actions);body.append(preview,info);d.append(body);document.body.append(d);d.addEventListener('close',()=>{d.remove();if(dialog===d){dialog=null;if(trigger?.isConnected)trigger.focus()}});d.addEventListener('cancel',e=>{e.preventDefault();close()});d.showModal();
 if(item.kind==='website'){try{const project=await templateProject(item.id);if(!d.open)return;const frame=n('iframe','lm-model-website-preview');frame.title=t.preview+' '+item.name;frame.setAttribute('sandbox','');frame.srcdoc=visualHTML(project);preview.classList.add('lm-web-mini');preview.replaceChildren(frame);const size=()=>preview.style.setProperty('--lm-mini-scale',String(preview.clientWidth/900));size();const ro=new ResizeObserver(size);ro.observe(preview);d.addEventListener('close',()=>ro.disconnect(),{once:true})}catch{}}
 if(item.kind==='document'){const sample=n('div','lm-model-doc-preview');sample.append(n('h3','',item.name));for(const section of (item.sections||TYPES[item.id].sections).slice(0,6))sample.append(n('p','',section));if(item.id==='sheet')sample.append(n('p','',t.columns));preview.replaceChildren(sample)}
 if(item.kind==='chatbot'){const sample=n('div','lm-model-chat-preview');sample.append(n('strong','',item.name),n('p','lm-chat-bubble',t.hello),n('p','lm-chat-user',t.more),n('p','lm-chat-bubble',item.description));preview.replaceChildren(sample)}
}
function customItem(group,t){return {id:group.id+'-medida',name:t[group.id]+' · '+t.custom,description:t.customDesc,kind:group.id,custom:true}}
function customRequest(group,trigger){
 if(current().lang==='pt'&&group.id==='document')return accompany({...customItem(group,current()),name:'À medida'},trigger)
 if(dialog?.open)return;
 const t=current(),item=customItem(group,t),d=n('dialog','lm-model-dialog'),header=n('header','lm-model-dialog-header');
 dialog=d;d.lang=t.lang;d.setAttribute('aria-label',item.name);
 header.append(n('div','lm-model-kicker',item.name),button(t.back,close,'lm-model-close'));
 d.append(header);document.body.append(d);d.oncancel=e=>{e.preventDefault();close()};
 d.onclose=()=>{d.remove();dialog=null;if(trigger.isConnected)trigger.focus()};
 d.showModal();orderPanel(d,item,t);
 const form=d.querySelector('.lm-model-request');form.prepend(n('p','lm-custom-intro',t.customDesc),n('p','lm-model-note',t.quote));
}
function customCard(group){
 const t=current(),b=button('',()=>{if(group.id==='website'){remember(customItem(group,t));location.assign('/criar-a-medida/website/')}else customRequest(group,b)},'lm-model-card lm-model-custom');
 b.dataset.model=group.id+'-medida';
 const art=n('div','lm-model-art lm-custom-art');
 const icon=n('span','lm-custom-symbol','+');icon.setAttribute('aria-hidden','true');
 art.append(icon,n('span','lm-custom-caption',t.customBadge));
 const info=n('div','lm-model-card-info');info.append(n('strong','',t.custom),n('small','',group.id==='website'?t.customWebsiteHint:t.customHint),n('span','lm-model-more',t.order+' →'));
 b.append(art,info);return b
}
function card(source){const t=current(),item=localItem(source,t);const b=button('',()=>detail(source,b),'lm-model-card');b.dataset.model=item.id;const art=n('div','lm-model-art'),image=n('img');image.src=item.image;image.alt='';image.loading='lazy';art.append(image);if(item.kind==='premium'){art.classList.add('lm-pizza-preview');const alternate=n('img','lm-pizza-alternate');alternate.src=item.alternateImage;alternate.alt='';alternate.setAttribute('aria-hidden','true');alternate.loading='lazy';art.append(alternate)}if(item.kind==='document')art.append(n('span','lm-model-badge',item.name));if(item.kind==='chatbot')art.append(n('span','lm-model-badge','FAQ'));const info=n('div','lm-model-card-info');info.append(n('strong','',item.name),n('small','',item.brand||item.description),n('span','lm-model-more',(item.kind==='technical'?t.service:t.model)+' →'));b.append(art,info);return b}
function render(root){
 const t=current();root.lang=t.lang;root.replaceChildren();
 const top=n('div','lm-model-heading'),heading=n('div');
 heading.append(n('h3','',t.title),n('p','',t.intro));top.append(heading);root.append(top);
 const tabs=n('div','lm-model-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label',t.services);
 const rail=n('div','lm-model-rail');rail.id='lm-service-model-list';rail.setAttribute('aria-label',t.title);
 const draw=()=>{
  const group=groups.find(x=>x.id===tab);
  rail.hidden=!group;rail.tabIndex=group?0:-1;
  rail.replaceChildren(...(group?(group.id==='document'?[customCard(group),...group.items.map(card)]:group.items.map(card)):[]));
  categories(root,rail,group?.id==='website'&&t.lang==='pt'?group.items:null);
  for(const b of tabs.children){
   const active=b.dataset.group===tab;b.setAttribute('aria-pressed',String(active));
   if(b.dataset.group!=='document')b.setAttribute('aria-expanded',String(active));
  }
 };
 for(const g of groups){
  const b=button(t[g.id],()=>{tab=g.id!=='document'&&tab===g.id?null:g.id;draw()},'lm-model-tab');
  b.dataset.group=g.id;b.setAttribute('aria-controls',rail.id);tabs.append(b);
 }
 root.append(tabs,rail);draw()
}
function mount(){const slot=document.getElementById('lm-service-models');if(slot&&!slot.dataset.mounted){slot.dataset.mounted='true';render(slot);if(restoreGroup){restoreGroup=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{const live=document.getElementById('lm-service-models');if(!live)return;live.scrollIntoView({block:'start',behavior:'instant'});restoreSelection(live);try{const url=new URL(location.href);url.searchParams.delete('modelGroup');history.replaceState(history.state,'',url.pathname+url.search+url.hash)}catch{}}))}}}
if(!document.getElementById('website-form'))new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});mount();
function goServices(){const target=()=>{const s=document.getElementById('lm-service-models');if(s){s.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return true}return false};if(target())return;location.hash='#loja';let tries=0;const i=setInterval(()=>{if(target()||++tries>40)clearInterval(i)},50)}
document.addEventListener('click',e=>{const a=e.target.closest('[data-service-models],.lm-market-menu-items a[href="#servicos"],#app .navbtn[data-nav="servicesPublic"],#app .bottom button[data-nav="servicesPublic"]');if(!a||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();e.stopImmediatePropagation();goServices()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog?.open){e.preventDefault();e.stopImmediatePropagation();close()}},true);

window.addEventListener('lampmind:locale-change',()=>{const slot=document.getElementById('lm-service-models');if(slot&&slot.lang!==current().lang)render(slot)})
