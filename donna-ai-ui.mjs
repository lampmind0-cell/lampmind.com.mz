import {creationGuidance} from './donna-creation-guidance.mjs';
import {publicQuestion,MANIFEST} from './donna-knowledge.mjs';
import {resolveNavigation,destinationFromQuestion,destinationUrl,navigatePublic,PUBLIC_DESTINATIONS} from './donna-navigation.mjs';
import {resolveIntervention,interventionDescription,executeIntervention,consumeInterventionHandoff,actionText,capabilities,capabilityRequest} from './donna-intervention.mjs';
const API='https://fggxyjgwuybzagzzniwx.supabase.co/functions/v1/lm-donna-public-gemini',SITEKEY='0x4AAAAAAHEknMOl3G-unLx0',LANGS=new Set(['pt','en','fr','es']);
const text={
 pt:{button:'Consultar Donna com IA',privacy:'Privacidade: só tema e idioma',notice:'A IA não recebe a conversa. A verificação de segurança usa dados técnicos do navegador. Consulta gratuita, conforme a disponibilidade. A autorização fica activa nesta sessão; podes desactivar em Responder sem IA.',checking:'A verificar…',challenge:'Confirma a verificação de segurança, se solicitada.',busy:'A preparar a resposta…',local:'IA indisponível neste momento. A resposta acima continua válida.',ai:'Com IA',fact:'Informação confirmada da LampMind',open:'Abrir recurso',cancel:'Cancelar',localOnly:'Responder sem IA',limit:'IA gratuita sujeita a disponibilidade.'},
 en:{button:'Ask Donna with AI',privacy:'Privacy: topic and language only',notice:'AI does not receive your conversation. The security check uses browser technical data. Free consultation subject to availability. Your permission remains active for this session; choose Answer without AI to turn it off.',checking:'Checking availability…',challenge:'Complete the security check if requested.',busy:'Donna is checking…',local:'AI unavailable at the moment. The answer above remains valid.',ai:'With AI',fact:'Verified LampMind information',open:'Open resource',cancel:'Cancel',localOnly:'Answer without AI',limit:'Free AI subject to availability.'},
 fr:{button:'Consulter Donna avec IA',privacy:'Confidentialité : sujet et langue seuls',notice:'L’IA ne reçoit pas la conversation. Le contrôle de sécurité utilise des données techniques du navigateur. Consultation gratuite selon disponibilité. L’autorisation reste active pour cette session ; choisis Répondre sans IA pour la désactiver.',checking:'Vérification de la disponibilité…',challenge:'Confirmez le contrôle de sécurité si demandé.',busy:'Donna consulte…',local:'IA indisponible pour le moment. La réponse ci-dessus reste valable.',ai:'Avec IA',fact:'Information LampMind confirmée',open:'Ouvrir la ressource',cancel:'Annuler',localOnly:'Répondre sans IA',limit:'IA gratuite selon disponibilité.'},
 es:{button:'Consultar a Donna con IA',privacy:'Privacidad: solo tema e idioma',notice:'La IA no recibe la conversación. La verificación de seguridad utiliza datos técnicos del navegador. Consulta gratuita según disponibilidad. La autorización sigue activa durante esta sesión; elige Responder sin IA para desactivarla.',checking:'Comprobando disponibilidad…',challenge:'Completa la verificación de seguridad si se solicita.',busy:'Donna está consultando…',local:'IA no disponible por el momento. La respuesta anterior sigue siendo válida.',ai:'Con IA',fact:'Información confirmada de LampMind',open:'Abrir recurso',cancel:'Cancelar',localOnly:'Responder sin IA',limit:'IA gratuita según disponibilidad.'}
};
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function classify(intent,raw,product){
 const q=norm(raw);
 if(!q||q.length>240||['security','admin','language'].includes(intent)||/@|https?:|\b\d{6,}\b|\b(?:senha|password|token|admin|administrator|administracao|secret|nuit|bilhete|dados bancarios|credit card|carte bancaire|contraseña|private balance)\b/.test(q))return null;
 if(/\b(levantamento[s]?|withdrawal[s]?|retrait[s]?|retirada[s]?)\b/.test(q))return 'withdrawals';
 if(product&&MANIFEST.products.some(x=>x.id===product.id))return 'product-'+product.id;
 if(/\b(ebook[s]?|e-books?|livros?|books?|livres?|libros?|ladder|clp|plc)\b/.test(q))return 'ebooks';
 if(/\b(chatbots?|bots?)\b/.test(q))return 'chatbot';
 if(/\b(websites?|site[s]?|site web|sitio web)\b/.test(q))return 'website';
 if(/\b(design|imagem|imagens|foto[s]?|video[s]?|convite[s]?|flyer[s]?|panfleto[s]?|cartaz|banner)\b/.test(q))return 'design';
 const map={store:'catalogue',apps:'apps',calculator:'apps',academy:'academy',services:'services',quote:'services',hosting:'website',documents:'documents',sim:'simulation',affiliate:'affiliates',partner:'partners',payment:'payment',manual:'payment',account:'account',reviews:'account',clp:'ebooks',studio:'services'};
 return Object.hasOwn(map,intent)?map[intent]:null
}
let turnstilePromise=null;
function loadTurnstile(){
 if(window.turnstile)return Promise.resolve(window.turnstile);
 if(turnstilePromise)return turnstilePromise;
 turnstilePromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.defer=true;const timeout=setTimeout(()=>{s.remove();reject(Error('turnstile_timeout'))},20000);s.addEventListener('load',()=>{clearTimeout(timeout);window.turnstile?resolve(window.turnstile):reject(Error('unavailable'))},{once:true});s.addEventListener('error',()=>{clearTimeout(timeout);reject(Error('unavailable'))},{once:true});document.head.append(s)}).catch(e=>{turnstilePromise=null;throw e});
 return turnstilePromise
}
async function getJSON(url,init={},timeoutMs=12000,scope){const c=new AbortController(),timer=setTimeout(()=>c.abort(),timeoutMs),abort=()=>c.abort();if(scope?.aborted)abort();else scope?.addEventListener('abort',abort,{once:true});try{const r=await fetch(url,{...init,signal:c.signal,credentials:'omit',mode:'cors',cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('unavailable');return await r.json()}finally{clearTimeout(timer);scope?.removeEventListener('abort',abort)}}
function verify(container,language,signal){
 return new Promise(async(resolve,reject)=>{let ts,id,timer,done=false;
 const finish=(error,token)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);if(ts&&id!==undefined)try{ts.remove(id)}catch{};error?reject(error):resolve(token)};
 const abort=()=>finish(Error('cancelled'));if(signal.aborted){abort();return}signal.addEventListener('abort',abort,{once:true});
 try{ts=await loadTurnstile();if(done)return;timer=setTimeout(()=>finish(Error('verification_timeout')),90000);id=ts.render(container,{sitekey:SITEKEY,action:'donna_public',appearance:'interaction-only',execution:'execute',size:'compact',language:language==='pt'?'pt':language,callback:token=>finish(null,token),'error-callback':()=>{finish(Error('verification_failed'));return true},'expired-callback':()=>finish(Error('verification_expired')),'timeout-callback':()=>finish(Error('verification_timeout'))});ts.execute(id);const scroller=container.closest('#donna-body');if(scroller)scroller.scrollTop=scroller.scrollHeight}catch(e){finish(e)}
 })
}
const el=(tag,className,value)=>{const n=document.createElement(tag);if(className)n.className=className;if(value)n.textContent=value;return n};
function linkFor(q,lang){const a=el('a','lm-donna-ai-link',text[lang].open);a.href=q.route;a.addEventListener('click',e=>{if(q.route.startsWith('/#')&&typeof window.lmNavigateHash==='function'){e.preventDefault();document.getElementById('donna-close')?.click();window.lmNavigateHash(q.route.slice(1))}});return a}
let pendingNavigation=null,pendingAction=null,pendingCreation=null,pendingChoice=null;
const navText={
 pt:{offer:'Queres que te leve até lá?',yes:'Sim, leva-me',no:'Não, obrigado',going:'Vou levar-te até lá.',declined:'Tudo bem. Podes continuar a perguntar-me.',choices:'Encontrei mais de um destino. Escolhe o que queres abrir:',unknown:'Não encontrei um destino público exacto. Tenta indicar o nome da área ou do produto.',blocked:'Só posso abrir áreas e recursos públicos. Não posso abrir contas privadas, efectuar compras ou enviar dados.'},
 en:{offer:'Would you like me to take you there?',yes:'Yes, take me there',no:'No, thanks',going:'I’ll take you there.',declined:'No problem. You can keep asking me questions.',choices:'I found more than one destination. Choose where you want to go:',unknown:'I did not find an exact public destination. Try the area or product name.',blocked:'I can only open public areas and resources, not private accounts, purchases or data submissions.'},
 fr:{offer:'Veux-tu que je t’y emmène ?',yes:'Oui, emmène-moi',no:'Non, merci',going:'Je t’y emmène.',declined:'D’accord. Tu peux continuer à me poser des questions.',choices:'J’ai trouvé plusieurs destinations. Choisis celle que tu veux ouvrir :',unknown:'Je n’ai pas trouvé de destination publique exacte. Indique le nom de la rubrique ou du produit.',blocked:'Je peux ouvrir uniquement les rubriques et ressources publiques, pas les comptes privés, achats ou envois de données.'},
 es:{offer:'¿Quieres que te lleve allí?',yes:'Sí, llévame',no:'No, gracias',going:'Te llevaré allí.',declined:'De acuerdo. Puedes seguir haciéndome preguntas.',choices:'Encontré varios destinos. Elige el que quieres abrir:',unknown:'No encontré un destino público exacto. Indica el área o el producto.',blocked:'Solo puedo abrir áreas y recursos públicos, no cuentas privadas, compras ni envíos de datos.'}
};
const affirm=/^(?:sim|sim por favor|sim obrigado|sim obrigada|sim leva me|sim quero|sim claro|sim faz por mim|faz por mim|claro|pode levar|podes levar|pode fazer|podes fazer|yes|yes please|yes of course|yes take me there|yes do it|oui|oui merci|oui bien sur|oui s il vous plait|oui emmene moi|oui fais le|si|si por favor|si claro|si llevame|si hazlo)$/;
const deny=/^(?:nao|nao obrigado|nao obrigada|nao quero|no|no thanks|non|non merci|no gracias)$/;
const cleanReply=raw=>norm(raw).replace(/[^a-z0-9 ]+/g,' ').replace(/ +/g,' ').trim();
function clearNavigation(){pendingNavigation=null;pendingAction=null;pendingCreation=null;if(pendingChoice){for(const b of pendingChoice.buttons)b.disabled=true;pendingChoice=null}}
function latestReply(){const b=document.getElementById('donna-body');return b&&[...b.querySelectorAll('.donna-bubble:not(.user)')].at(-1)}
const routeChoiceLabels={
 '/#studio':{pt:'Criar por mim · AI Studio',en:'Create myself · AI Studio',fr:'Créer moi-même · AI Studio',es:'Crear por mi cuenta · AI Studio'},
 '/#servicos':{pt:'Planear projecto · Serviços',en:'Plan a project · Services',fr:'Planifier un projet · Services',es:'Planificar un proyecto · Servicios'}
};
function makeChoiceCard(destinations,lang){
 const r=latestReply();if(!r)return;
 const box=el('div','lm-donna-nav-offer'),offer={reply:r,hash:location.hash,buttons:[]};pendingChoice=offer;
 for(const destination of destinations){
  const label=routeChoiceLabels[destination.route]?.[lang]||destination.name;
  const b=el('button','lm-donna-nav-choice',label);b.type='button';offer.buttons.push(b);
  b.addEventListener('click',()=>{
   if(pendingChoice!==offer||!r.isConnected||latestReply()!==r||location.hash!==offer.hash)return;
   clearNavigation();active?.abort();navigatePublic(destination);
  },{once:true});
  box.append(b);
 }
 r.append(box);if(r.parentElement)r.parentElement.scrollTop=r.parentElement.scrollHeight;
}
function doGuidedAction(offered,updateReply){
 if(!offered||location.hash!==offered.hash){updateReply?.(actionText[offered?.lang||'pt'].stale);return false}
 clearNavigation();active?.abort();const w=actionText[offered.lang];updateReply?.(w.done);if(typeof window.lmDonnaSetOpen==='function')window.lmDonnaSetOpen(false);return executeIntervention(offered.id,offered.lang)
}
function addInterventionOffer(id,lang,updateReply){
 const r=latestReply(),desc=interventionDescription(id,lang);if(!desc||!r)return;
 const w=actionText[lang],box=el('div','lm-donna-nav-offer lm-donna-intervention'),actions=el('div','lm-donna-nav-actions');box.append(el('p','lm-donna-ai-fact',desc.text),el('p','lm-donna-nav-question',w.offer));
 const yes=el('button','lm-donna-nav-choice',w.yes),no=el('button','lm-donna-nav-choice lm-donna-nav-secondary',w.no);yes.type=no.type='button';actions.append(yes,no);box.append(actions);r.append(box);r.parentElement.scrollTop=r.parentElement.scrollHeight;
 const offered={id,lang,hash:location.hash};pendingAction=offered;
 yes.addEventListener('click',()=>{if(pendingAction===offered)doGuidedAction(offered,updateReply)},{once:true});
 no.addEventListener('click',()=>{if(pendingAction!==offered)return;clearNavigation();box.replaceChildren(el('p','lm-donna-nav-question',w.declined))},{once:true});
}
window.lmDonnaCapabilitiesLabel=lang=>capabilities[lang]?.label||capabilities.pt.label;
window.lmDonnaCapabilitiesPrompt=lang=>capabilities[lang]?.prompt||capabilities.pt.prompt;
function addOffer(card,destination,lang,updateReply){
 const url=destinationUrl(destination,location.hash);if(!url||url.startsWith('/#')&&url.slice(1)===location.hash)return;
 const w=navText[lang],box=el('div','lm-donna-nav-offer'),actions=el('div','lm-donna-nav-actions');box.append(el('p','lm-donna-nav-question',w.offer));
 const yes=el('button','lm-donna-nav-choice',w.yes),no=el('button','lm-donna-nav-choice lm-donna-nav-secondary',w.no);yes.type=no.type='button';actions.append(yes,no);box.append(actions);card.append(box);
 const offered={destination,lang};pendingNavigation=offered;
 yes.addEventListener('click',()=>{if(pendingNavigation!==offered)return;clearNavigation();active?.abort();updateReply?.(w.going);navigatePublic(destination)},{once:true});
 no.addEventListener('click',()=>{if(pendingNavigation!==offered)return;clearNavigation();box.replaceChildren(el('p','lm-donna-nav-question',w.declined))},{once:true});
}
document.getElementById('donna-close')?.addEventListener('click',clearNavigation);
window.addEventListener('lampmind:route',()=>{clearNavigation();active?.abort()});
window.addEventListener('lampmind:donna-visibility',e=>{if(e.detail?.open===false){clearNavigation();active?.abort();active=null}});
let active=null;const consentKey='lm_donna_ai_session_consent';let consent=false;try{consent=sessionStorage.getItem(consentKey)==='yes'}catch{}
function rememberConsent(value){consent=value;try{if(value)sessionStorage.setItem(consentKey,'yes');else sessionStorage.removeItem(consentKey)}catch{};document.querySelectorAll('[data-lm-ai-consent-revoke]').forEach(b=>{b.hidden=!value})}
window.lmDonnaEnhance=function(intent,raw,lang,updateReply){
 if(!LANGS.has(lang))return;
 // Cancel pending old conversation action without transmitting anything.
 active?.abort();active=null;
 document.querySelectorAll('.lm-donna-ai-button').forEach(b=>b.remove());
 const confirmation=cleanReply(raw),previous=pendingNavigation,previousAction=pendingAction;clearNavigation();
 if(previousAction&&(affirm.test(confirmation)||deny.test(confirmation))){if(affirm.test(confirmation))doGuidedAction(previousAction,updateReply);else updateReply?.(actionText[previousAction.lang].declined);return}
 if(previous&&(affirm.test(confirmation)||deny.test(confirmation))){const w=navText[previous.lang];if(affirm.test(confirmation)){updateReply?.(w.going);navigatePublic(previous.destination)}else updateReply?.(w.declined);return}
 if(capabilityRequest(raw)){updateReply?.(capabilities[lang].answer);return}
 const guided=resolveIntervention(raw,location.hash);if(guided){addInterventionOffer(guided,lang,updateReply);return}
 const command=resolveNavigation(raw),wNav=navText[lang];
 if(command.kind!=='none'){
  if(command.kind==='navigate'){updateReply?.(wNav.going);navigatePublic(command.destination)}
  else if(command.kind==='choices'){updateReply?.(wNav.choices);makeChoiceCard(command.destinations,lang)}
  else updateReply?.(command.kind==='blocked'?wNav.blocked:wNav.unknown);
  return
 }
 const creation=creationGuidance(raw,lang);
 if(creation){
  updateReply?.(creation.message);const reply=latestReply();
  if(reply)reply.dataset.lmGuideDone='1'; // The creation guidance already presents the relevant choices.
  if(reply&&creation.options.length){if(creation.options.length===1){addOffer(reply,creation.options[0].destination,lang,updateReply)}else{const box=el('div','lm-donna-nav-offer'),offer={creation};pendingCreation=offer;for(const option of creation.options){const b=el('button','lm-donna-nav-choice',option.label);b.type='button';b.addEventListener('click',()=>{if(!reply.isConnected||pendingCreation!==offer)return;clearNavigation();active?.abort();navigatePublic(option.destination)},{once:true});box.append(b)}reply.append(box);if(reply.parentElement)reply.parentElement.scrollTop=reply.parentElement.scrollHeight}}
  return;
 }
 const distinction=norm(raw);if(/\b(ai studio|studio de ia|estudio de ia)\b/.test(distinction)&&(/\b(diferenca|difference|distinction|diferencia|servicos|services|servicios)\b/.test(distinction)||!(/\b(website|chatbot|documento|imagem|design|video)\b/.test(distinction)))){
 const words={pt:'AI Studio: cria por ti com editores gratuitos e modelos locais para websites, chatbots FAQ, documentos, apresentações e design. Não há geração por IA, vídeo ou publicação online neste momento. Serviços: projectos personalizados e geridos pela LampMind; podes calcular uma estimativa para um website ou chatbot, mas a contratação online ainda não está disponível.',en:'AI Studio: self-service free local editors and templates for websites, FAQ chatbots, documents, presentations and design. AI generation, video and online publishing are not available. Services: personalised LampMind projects; website and chatbot estimates are available locally, but online ordering is not.',fr:'AI Studio : outils gratuits et modèles locaux pour sites web, chatbots FAQ, documents, présentations et design. Génération IA, vidéo et publication en ligne indisponibles. Services : projets personnalisés LampMind ; devis local pour sites et chatbots, sans commande en ligne.',es:'AI Studio: editores y plantillas locales gratuitos para sitios web, chatbots FAQ, documentos, presentaciones y diseño. Generación IA, vídeo y publicación en línea no disponibles. Servicios: proyectos personalizados LampMind; presupuesto local para sitios y chatbots, sin contratación en línea.'};updateReply?.(words[lang]);makeChoiceCard(PUBLIC_DESTINATIONS.filter(x=>['/#studio','/#servicos'].includes(x.route)),lang);return
 }
 if(/\b(laboratorio|laboratory|laboratoire|lab)\b/.test(distinction)){
 const lab=PUBLIC_DESTINATIONS.find(x=>x.route==='/#laboratorio'),w={pt:'O Laboratório é um editor local de HTML: escreve código, guarda no navegador e conta caracteres, títulos e parágrafos. Não executa nem valida código. Para cálculos usa Simuladores, e para criar visualmente um website usa o AI Studio.',en:'The Laboratory is a local HTML editor: write code, save in the browser and count characters, headings and paragraphs. It does not execute or validate code. Use Simulators for calculations or AI Studio for visual website creation.',fr:'Le Laboratoire est un éditeur HTML local : écrire, garder dans le navigateur et compter caractères, titres et paragraphes. Il n’exécute ni ne valide le code.',es:'El Laboratorio es un editor HTML local: escribe, guarda en el navegador y cuenta caracteres, títulos y párrafos. No ejecuta ni valida código.'};updateReply?.(w[lang]);const r=latestReply();if(r&&lab)addOffer(r,lab,lang,updateReply);return
 }
 const product=window.lmFindPublicProduct?.(raw),topic=classify(intent,raw,product),q=topic&&publicQuestion(topic,lang);
 if(!q)return;
 const body=document.getElementById('donna-body'),reply=body&&[...body.querySelectorAll('.donna-bubble:not(.user)')].at(-1);if(!reply)return;
 // Keep existing Donna replies and guide links; append exact verified fact where relevant.
 const w=text[lang],card=el('div','lm-donna-ai-card');
 const summary=el('p','lm-donna-ai-fact',q.fact);
 card.append(el('strong','lm-donna-ai-label',w.fact),summary,linkFor(q,lang));const destination=destinationFromQuestion(q);if(destination)addOffer(card,destination,lang,updateReply);
 if(window.lmDonnaLocalOnly===true){card.append(el('small','lm-donna-ai-notice',({pt:'Ajuda local nesta página. Podes consultar a Donna com IA na página principal, quando disponível.',en:'Local guidance on this page. Ask Donna with AI on the main site when available.',fr:'Aide locale sur cette page. Consulte Donna avec IA sur le site principal, selon disponibilité.',es:'Ayuda local en esta página. Consulta a Donna con IA en el sitio principal, según disponibilidad.'}[lang])));reply.append(card);body.scrollTop=body.scrollHeight;return}

 reply.append(card);body.scrollTop=body.scrollHeight;
}
window.lmDonnaClearPending=()=>{clearNavigation();active?.abort();active=null};
let publicPrior=null;
const publicLabels={
 pt:{checking:'A verificar disponibilidade…',challenge:'Confirma a verificação de segurança, se solicitada.',busy:'A Donna está a pensar…',local:'Orientação local · IA indisponível',ai:'Com IA',open:'Abrir recurso'},
 en:{checking:'Checking availability…',challenge:'Complete the security check if requested.',busy:'Donna is thinking…',local:'Local guidance · AI unavailable',ai:'With AI',open:'Open resource'},
 fr:{checking:'Vérification de la disponibilité…',challenge:'Confirme le contrôle de sécurité si demandé.',busy:'Donna réfléchit…',local:'Aide locale · IA indisponible',ai:'Avec IA',open:'Ouvrir la ressource'},
 es:{checking:'Comprobando disponibilidad…',challenge:'Completa la verificación de seguridad si se solicita.',busy:'Donna está pensando…',local:'Orientación local · IA no disponible',ai:'Con IA',open:'Abrir recurso'}
};
function publicQuestionSafe(raw){
 if(typeof raw!=='string')return null;const q=raw.normalize('NFKC').trim();
 if((q.length<3&&!/^(?:oi|hi)$/i.test(q))||q.length>180||new TextEncoder().encode(q).length>360||/[\u0000-\u001f\u007f<>@]/u.test(q))return null;
 if(/https?:|www\.|\b(?:\d[ .()+-]*){5,}\b|\b(?:nuit|iban|password|senha|contrasena|pin|otp|cvv|secret|token|api key|numero de telefone|phone number|e-mail|email|morada|endereco|address|cartao|card number|bilhete de identidade|identity card|meu nome|my name|chamo-me|je m'appelle|me llamo)\b/i.test(norm(q)))return null;return q;
}
const safeRoute=r=>r===null||typeof r==='string'&&/^\/(?:#(?:loja|biblioteca|servicos|academia|produto-[a-z0-9-]+)|ebook-reader\.html\?book=free-[1-5]&from=(?:academia|produto)|servicos-digitais\.html\?servico=(?:website|chatbot))$/.test(r);
const publicFailure={pt:{input:'Esta pergunta não foi enviada à IA por segurança.',status:'Não foi possível ligar à IA neste momento.',verify:'Não foi possível concluir a verificação de segurança. Tenta novamente.',provider:'A consulta à IA não foi concluída.'},en:{input:'This question was not sent to AI for safety.',status:'Could not connect to AI at the moment.',verify:'The security check could not be completed. Try again.',provider:'The AI consultation did not complete.'},fr:{input:'Cette question n’a pas été envoyée à l’IA par sécurité.',status:'Connexion à l’IA momentanément impossible.',verify:'Le contrôle de sécurité n’a pas abouti. Réessaie.',provider:'La consultation IA n’a pas abouti.'},es:{input:'Esta pregunta no se envió a la IA por seguridad.',status:'No se pudo conectar a la IA en este momento.',verify:'No se completó la verificación de seguridad. Inténtalo de nuevo.',provider:'No se completó la consulta de IA.'}};
// Natural low-cost social replies, no provider call or history transfer.
export function localSocial(raw,lang){
 const q=norm(raw).replace(/['’]/g,' ').replace(/[.!?]+$/,'').trim(), kinds=[/^(?:oi|ola|bom dia|boa tarde|boa noite|hello|hi|bonjour|salut|hola)$/, /^(?:como (?:voce )?esta(?:s)?|como vai(?:s)?|tudo bem|how are you|comment ca va|como estas)$/, /^(?:(?:eu )?tenho uma duvida|posso perguntar|quero fazer uma pergunta|i have a question|can i ask something|j ai une question|tengo una pregunta)$/, /^(?:(?:muito )?obrigad[oa]|thanks|thank you|merci|gracias)$/], k=kinds.findIndex(r=>r.test(q));
 const lines={pt:['Olá! Como posso ajudar-te hoje?','Estou pronta para ajudar-te. Obrigada por perguntares!','Claro! Faz a tua pergunta; estou aqui para te ajudar.','De nada! Se precisares de mais alguma coisa, estou por aqui.'],en:['Hello! How can I help you today?','I am ready to help. Thanks for asking!','Of course! Ask away; I am here to help.','You’re welcome! Let me know if you need anything else.'],fr:['Bonjour ! Comment puis-je t’aider ?','Je suis prête à t’aider. Merci de demander !','Bien sûr ! Pose ta question, je suis là pour t’aider.','Avec plaisir ! Je suis là si tu as besoin d’autre chose.'],es:['¡Hola! ¿Cómo puedo ayudarte hoy?','¡Estoy lista para ayudarte! Gracias por preguntar.','¡Claro! Haz tu pregunta; estoy aquí para ayudarte.','¡De nada! Estoy aquí si necesitas algo más.']};
 return k>=0?lines[lang]?.[k]||lines.pt[k]:null;
}
window.lmDonnaAskPublic=async function(intent,raw,lang,commit){
 if(!LANGS.has(lang)||window.lmDonnaLocalOnly===true||['security','admin','language'].includes(intent)||resolveNavigation(raw).kind!=='none'||capabilityRequest(raw)||affirm.test(cleanReply(raw))||deny.test(cleanReply(raw)))return;
 const reply=latestReply(),body=document.getElementById('donna-body'),w=publicLabels[lang],question=publicQuestionSafe(raw);
 if(!reply||!body)return;
 const social=localSocial(raw,lang);if(social){commit({source:'local',answer:social,lang,route:null});return}
 if(!question){commit({source:'local',detail:publicFailure[lang].input});return}
 active?.abort();const scope=new AbortController();active=scope;
 const box=el('div','lm-donna-ai-card'),status=el('p','lm-donna-ai-status',w.checking),widget=el('div','lm-donna-ai-turnstile'),cancel=el('button','lm-donna-ai-cancel',text[lang].cancel);status.setAttribute('role','status');cancel.type='button';cancel.addEventListener('click',()=>scope.abort(),{once:true});box.append(status,widget,cancel);reply.append(box);body.scrollTop=body.scrollHeight;
 let phase='status';try{
  // Only retry the idempotent status GET once. Never retry the provider POST or reuse a Turnstile token.
  let availability;try{availability=await getJSON(API,{},12000,scope.signal)}catch(e){if(scope.signal.aborted)throw e;availability=await getJSON(API,{},12000,scope.signal)}
if(scope.signal.aborted)return;if(!availability.available){const messages={pt:'A IA gratuita está indisponível neste momento. Podes continuar com orientação local.',en:'Free AI is currently unavailable. Local guidance is still available.',fr:'L’IA gratuite est indisponible. L’aide locale reste disponible.',es:'La IA gratuita no está disponible. Puedes continuar con orientación local.'};const ask={pt:'Posso ajudar-te a encontrar informação no site. Qual é a tua dúvida?',en:'I can help you find information on the site. What is your question?',fr:'Je peux t’aider à trouver des informations sur le site. Quelle est ta question ?',es:'Puedo ayudarte a encontrar información en el sitio. ¿Cuál es tu duda?'};commit({source:'local',detail:messages[lang],...(intent==='fallback'?{answer:ask[lang]}:{})});return}
  phase='verify';status.textContent=w.challenge;const token=await verify(widget,lang,scope.signal);if(scope.signal.aborted||!reply.isConnected||latestReply()!==reply)throw Error('cancelled');
  phase='provider';status.textContent=w.busy;
  const out=await getJSON(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({requestId:crypto.randomUUID(),question,priorTopic:publicPrior,consent:true,verificationToken:token})},35000,scope.signal);
  if(scope.signal.aborted||!reply.isConnected||latestReply()!==reply)return;
  if((out.source!=='ai'&&out.source!=='local')||!LANGS.has(out.language)||typeof out.answer!=='string'||!out.answer.trim()||out.answer.length>1200||!safeRoute(out.route)||typeof out.topic!=='string')throw Error('unavailable');
  publicPrior=out.topic;
  const facts=out.source==='ai'&&Array.isArray(out.facts)&&out.facts.length<=3&&out.facts.every(f=>typeof f==='string'&&f.length<=500)?out.facts:[];const safeReasons=['format','incomplete','unsupported','unavailable'];const msg=out.source==='local'&&safeReasons.includes(out.reason)?({pt:'A IA não forneceu uma resposta que eu pudesse confirmar. Esta orientação é local.',en:'AI did not provide an answer I could verify. This guidance is local.',fr:'L’IA n’a pas fourni de réponse vérifiable. Cette aide est locale.',es:'La IA no proporcionó una respuesta verificable. Esta orientación es local.'})[lang]:undefined;commit({source:out.source,answer:out.answer,lang:out.language,route:out.route,facts,detail:msg});
 }catch{if(!scope.signal.aborted&&reply.isConnected&&latestReply()===reply)commit({source:'local',detail:publicFailure[lang][phase]})}
 finally{box.remove();if(active===scope)active=null}
};


if(typeof window.lmDonnaApplyPublicFilter==='function')queueMicrotask(consumeInterventionHandoff);

