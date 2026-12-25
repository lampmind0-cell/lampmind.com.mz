import {publicQuestion,MANIFEST} from './donna-knowledge.mjs';
import {resolveNavigation,destinationFromQuestion,destinationUrl,navigatePublic} from './donna-navigation.mjs';
const API='https://lampmind-donna-public.lampmind0.workers.dev/api/donna',SITEKEY='0x4AAAAAAHAeW9BnKMiKv_nT',LANGS=new Set(['pt','en','fr','es']);
const text={
 pt:{button:'Consultar Donna com IA',notice:'A IA recebe só o tema público e idioma, nunca a conversa. A verificação Cloudflare usa dados técnicos do navegador.',checking:'A verificar disponibilidade…',challenge:'Confirma a verificação de segurança, se solicitada.',busy:'Donna está a consultar…',local:'Orientação local. A IA está indisponível ou atingiu o limite gratuito.',ai:'Orientação por IA nesta consulta',fact:'Informação confirmada da LampMind',open:'Abrir recurso',cancel:'Cancelar',localOnly:'Só respostas locais',limit:'IA gratuita sujeita a disponibilidade.'},
 en:{button:'Ask Donna with AI',notice:'AI receives only the public topic and language, never the conversation text. Cloudflare anti-bot verification uses browser technical data.',checking:'Checking availability…',challenge:'Complete the security check if requested.',busy:'Donna is checking…',local:'Local guidance. AI is unavailable or at its free limit.',ai:'AI guidance for this request',fact:'Verified LampMind information',open:'Open resource',cancel:'Cancel',localOnly:'Use local answers only',limit:'Free AI subject to availability.'},
 fr:{button:'Consulter Donna avec IA',notice:'L’IA reçoit uniquement le sujet public et la langue, jamais le texte de la conversation. Le contrôle anti-robot Cloudflare utilise des données techniques du navigateur.',checking:'Vérification de la disponibilité…',challenge:'Confirmez le contrôle de sécurité si demandé.',busy:'Donna consulte…',local:'Orientation locale. L’IA est indisponible ou à sa limite gratuite.',ai:'Orientation IA pour cette demande',fact:'Information LampMind confirmée',open:'Ouvrir la ressource',cancel:'Annuler',localOnly:'Réponses locales uniquement',limit:'IA gratuite selon disponibilité.'},
 es:{button:'Consultar a Donna con IA',notice:'La IA recibe solo el tema público y el idioma, nunca el texto del chat. La verificación antibot Cloudflare utiliza datos técnicos del navegador.',checking:'Comprobando disponibilidad…',challenge:'Completa la verificación de seguridad si se solicita.',busy:'Donna está consultando…',local:'Orientación local. La IA no está disponible o alcanzó su límite gratuito.',ai:'Orientación IA en esta consulta',fact:'Información confirmada de LampMind',open:'Abrir recurso',cancel:'Cancelar',localOnly:'Solo respuestas locales',limit:'IA gratuita según disponibilidad.'}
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
 turnstilePromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.defer=true;const timeout=setTimeout(()=>{s.remove();reject(Error('turnstile_timeout'))},12000);s.addEventListener('load',()=>{clearTimeout(timeout);window.turnstile?resolve(window.turnstile):reject(Error('unavailable'))},{once:true});s.addEventListener('error',()=>{clearTimeout(timeout);reject(Error('unavailable'))},{once:true});document.head.append(s)}).catch(e=>{turnstilePromise=null;throw e});
 return turnstilePromise
}
async function getJSON(url,init={},timeoutMs=12000){const c=new AbortController(),timer=setTimeout(()=>c.abort(),timeoutMs);try{const r=await fetch(url,{...init,signal:c.signal,credentials:'omit',mode:'cors',cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('unavailable');return await r.json()}finally{clearTimeout(timer)}}
function verify(container,language,signal){
 return new Promise(async(resolve,reject)=>{let ts,id,timer,done=false;
 const finish=(error,token)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);if(ts&&id!==undefined)try{ts.remove(id)}catch{};error?reject(error):resolve(token)};
 const abort=()=>finish(Error('cancelled'));if(signal.aborted){abort();return}signal.addEventListener('abort',abort,{once:true});
 try{ts=await loadTurnstile();if(done)return;timer=setTimeout(()=>finish(Error('verification_timeout')),90000);id=ts.render(container,{sitekey:SITEKEY,action:'donna_public',appearance:'interaction-only',execution:'execute',size:'compact',language:language==='pt'?'pt':language,callback:token=>finish(null,token),'error-callback':()=>{finish(Error('verification_failed'));return true},'expired-callback':()=>finish(Error('verification_expired')),'timeout-callback':()=>finish(Error('verification_timeout'))});ts.execute(id)}catch(e){finish(e)}
 })
}
const el=(tag,className,value)=>{const n=document.createElement(tag);if(className)n.className=className;if(value)n.textContent=value;return n};
function linkFor(q,lang){const a=el('a','lm-donna-ai-link',text[lang].open);a.href=q.route;a.addEventListener('click',e=>{if(q.route.startsWith('/#')&&typeof window.lmNavigateHash==='function'){e.preventDefault();document.getElementById('donna-close')?.click();window.lmNavigateHash(q.route.slice(1))}});return a}
let pendingNavigation=null;
const navText={
 pt:{offer:'Queres que te leve até lá?',yes:'Sim, leva-me',no:'Não, obrigado',going:'Vou levar-te até lá.',declined:'Tudo bem. Podes continuar a perguntar-me.',choices:'Encontrei mais de um destino. Escolhe o que queres abrir:',unknown:'Não encontrei um destino público exacto. Tenta indicar o nome da área ou do produto.',blocked:'Só posso abrir áreas e recursos públicos. Não posso abrir contas privadas, efectuar compras ou enviar dados.'},
 en:{offer:'Would you like me to take you there?',yes:'Yes, take me there',no:'No, thanks',going:'I’ll take you there.',declined:'No problem. You can keep asking me questions.',choices:'I found more than one destination. Choose where you want to go:',unknown:'I did not find an exact public destination. Try the area or product name.',blocked:'I can only open public areas and resources, not private accounts, purchases or data submissions.'},
 fr:{offer:'Veux-tu que je t’y emmène ?',yes:'Oui, emmène-moi',no:'Non, merci',going:'Je t’y emmène.',declined:'D’accord. Tu peux continuer à me poser des questions.',choices:'J’ai trouvé plusieurs destinations. Choisis celle que tu veux ouvrir :',unknown:'Je n’ai pas trouvé de destination publique exacte. Indique le nom de la rubrique ou du produit.',blocked:'Je peux ouvrir uniquement les rubriques et ressources publiques, pas les comptes privés, achats ou envois de données.'},
 es:{offer:'¿Quieres que te lleve allí?',yes:'Sí, llévame',no:'No, gracias',going:'Te llevaré allí.',declined:'De acuerdo. Puedes seguir haciéndome preguntas.',choices:'Encontré varios destinos. Elige el que quieres abrir:',unknown:'No encontré un destino público exacto. Indica el área o el producto.',blocked:'Solo puedo abrir áreas y recursos públicos, no cuentas privadas, compras ni envíos de datos.'}
};
const affirm=/^(?:sim|sim por favor|sim obrigado|sim obrigada|sim leva me|sim quero|sim claro|claro|pode levar|podes levar|yes|yes please|yes of course|yes take me there|oui|oui merci|oui bien sur|oui s il vous plait|oui emmene moi|si|si por favor|si claro|si llevame)$/;
const deny=/^(?:nao|nao obrigado|nao obrigada|nao quero|no|no thanks|non|non merci|no gracias)$/;
const cleanReply=raw=>norm(raw).replace(/[^a-z0-9 ]+/g,' ').replace(/ +/g,' ').trim();
function clearNavigation(){pendingNavigation=null}
function latestReply(){const b=document.getElementById('donna-body');return b&&[...b.querySelectorAll('.donna-bubble:not(.user)')].at(-1)}
function makeChoiceCard(destinations,lang){const r=latestReply();if(!r)return;const box=el('div','lm-donna-nav-offer');for(const destination of destinations){const b=el('button','lm-donna-nav-choice',destination.name);b.type='button';b.addEventListener('click',()=>{pendingNavigation=null;active?.abort();navigatePublic(destination)},{once:true});box.append(b)}r.append(box);r.parentElement.scrollTop=r.parentElement.scrollHeight}
function addOffer(card,destination,lang,updateReply){
 const url=destinationUrl(destination,location.hash);if(!url||url.startsWith('/#')&&url.slice(1)===location.hash)return;
 const w=navText[lang],box=el('div','lm-donna-nav-offer'),actions=el('div','lm-donna-nav-actions');box.append(el('p','lm-donna-nav-question',w.offer));
 const yes=el('button','lm-donna-nav-choice',w.yes),no=el('button','lm-donna-nav-choice lm-donna-nav-secondary',w.no);yes.type=no.type='button';actions.append(yes,no);box.append(actions);card.append(box);
 const offered={destination,lang};pendingNavigation=offered;
 yes.addEventListener('click',()=>{if(pendingNavigation!==offered)return;clearNavigation();active?.abort();updateReply?.(w.going);navigatePublic(destination)},{once:true});
 no.addEventListener('click',()=>{if(pendingNavigation!==offered)return;clearNavigation();box.replaceChildren(el('p','lm-donna-nav-question',w.declined))},{once:true});
}
document.getElementById('donna-close')?.addEventListener('click',clearNavigation);
window.addEventListener('lampmind:route',clearNavigation);
let active=null;const consentKey='lm_donna_ai_session_consent';let consent=false;try{consent=sessionStorage.getItem(consentKey)==='yes'}catch{}
function rememberConsent(value){consent=value;try{if(value)sessionStorage.setItem(consentKey,'yes');else sessionStorage.removeItem(consentKey)}catch{}}
window.lmDonnaEnhance=function(intent,raw,lang,updateReply){
 if(!LANGS.has(lang))return;
 // Cancel pending old conversation action without transmitting anything.
 active?.abort();active=null;
 const confirmation=cleanReply(raw),previous=pendingNavigation;clearNavigation();
 if(previous&&(affirm.test(confirmation)||deny.test(confirmation))){const w=navText[previous.lang];if(affirm.test(confirmation)){updateReply?.(w.going);navigatePublic(previous.destination)}else updateReply?.(w.declined);return}
 const command=resolveNavigation(raw),wNav=navText[lang];
 if(command.kind!=='none'){
  if(command.kind==='navigate'){updateReply?.(wNav.going);navigatePublic(command.destination)}
  else if(command.kind==='choices'){updateReply?.(wNav.choices);makeChoiceCard(command.destinations,lang)}
  else updateReply?.(command.kind==='blocked'?wNav.blocked:wNav.unknown);
  return
 }
 const product=window.lmFindPublicProduct?.(raw),topic=classify(intent,raw,product),q=topic&&publicQuestion(topic,lang);
 if(!q)return;
 const body=document.getElementById('donna-body'),reply=body&&[...body.querySelectorAll('.donna-bubble:not(.user)')].at(-1);if(!reply)return;
 // Keep existing Donna replies and guide links; append exact verified fact where relevant.
 const w=text[lang],card=el('div','lm-donna-ai-card');
 const summary=el('p','lm-donna-ai-fact',q.fact);
 card.append(el('strong','lm-donna-ai-label',w.fact),summary,linkFor(q,lang));const destination=destinationFromQuestion(q);if(destination)addOffer(card,destination,lang,updateReply);
 const button=el('button','lm-donna-ai-button',w.button);button.type='button';card.append(button,el('small','lm-donna-ai-notice',w.notice+' '+w.limit));const localOnly=el('button','lm-donna-ai-cancel',w.localOnly);localOnly.type='button';localOnly.hidden=!consent;card.append(localOnly);localOnly.addEventListener('click',()=>{rememberConsent(false);active?.abort();localOnly.hidden=true});
 const status=el('p','lm-donna-ai-status');status.setAttribute('role','status');card.append(status);
 const widget=el('div','lm-donna-ai-turnstile');card.append(widget);reply.append(card);body.scrollTop=body.scrollHeight;
 button.addEventListener('click',async()=>{if(button.disabled)return;rememberConsent(true);localOnly.hidden=false;button.disabled=true;const scope=new AbortController();active=scope;let cancel=el('button','lm-donna-ai-cancel',w.cancel);cancel.type='button';cancel.addEventListener('click',()=>scope.abort(),{once:true});card.append(cancel);
 try{status.textContent=w.checking;const availability=await getJSON(API+'/status');if(!availability.available||scope.signal.aborted)throw Error('unavailable');status.textContent=w.challenge;const token=await verify(widget,lang,scope.signal);if(scope.signal.aborted)throw Error('cancelled');status.textContent=w.busy;
 const out=await getJSON(API+'/answer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({requestId:crypto.randomUUID(),topic,language:lang,verificationToken:token})},18000);
 if(scope.signal.aborted||!reply.isConnected)return;
 if(out.source!=='ai'||out.topic!==topic||out.language!==q.locale||out.manifest!==MANIFEST.sourceCommit||out.fact!==q.fact||out.route!==q.route||typeof out.orientation!=='string'||!out.orientation.trim()||out.orientation.length>512)throw Error('local');
 status.textContent=w.ai;const ai=el('p','lm-donna-ai-generated',out.orientation);status.after(ai);button.remove();
 }catch{if(reply.isConnected)status.textContent=w.local}finally{cancel.remove();widget.replaceChildren();button.disabled=false;if(active===scope)active=null;body.scrollTop=body.scrollHeight}
 });
 if(consent)queueMicrotask(()=>{if(reply.isConnected&&consent)button.click()});
}
