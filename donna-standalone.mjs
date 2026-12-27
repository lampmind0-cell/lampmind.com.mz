// Shared public help on standalone LampMind resources. No inspection of reader/editor/app contents.
import './public-language.js';
import {publicQuestion,MANIFEST} from './donna-knowledge.mjs';
import {capabilities} from './donna-intervention.mjs';
const page=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'').replace(/\/$/,'')||'/';
const names={
 '/ebook-reader':['Leitor LampMind','LampMind reader','Lecteur LampMind','Lector LampMind'],
 '/website-studio':['Prévia de website','Website preview','Aperçu de site web','Vista previa de sitio web'],
 '/restaurante-studio':['Prévia de ementa','Menu preview','Aperçu de menu','Vista previa de menú'],
 '/solucoes':['Soluções digitais','Digital solutions','Solutions numériques','Soluciones digitales'],
 '/chatbot-studio':['Prévia de chatbot','Chatbot preview','Aperçu de chatbot','Vista previa de chatbot'],
 '/document-studio':['Editor de documentos','Document editor','Éditeur de documents','Editor de documentos'],
 '/media-studio':['Designer gráfico','Graphic designer','Création graphique','Diseñador gráfico'],
 '/servicos-digitais':['Configurador de serviços','Service configurator','Configurateur de services','Configurador de servicios'],
 '/academia/maquinas-electricas/intro':['Aula de Máquinas Eléctricas','Electrical Machines lesson','Cours de machines électriques','Lección de máquinas eléctricas'],
 '/apps/gestor-orcamentos':['Gestor de Orçamentos','Budget Manager','Gestionnaire de devis','Gestor de presupuestos'],
 '/apps/gestor-stock':['Gestor de Stock','Stock Manager','Gestionnaire de stock','Gestor de inventario'],
 '/apps/calculadora-maquinas':['Calculadora de Máquinas','Electrical Machines Calculator','Calculatrice de machines électriques','Calculadora de máquinas eléctricas'],
 '/privacidade':['Política de privacidade','Privacy policy','Confidentialité','Privacidad'],
 '/termos':['Termos de utilização','Terms of use','Conditions d’utilisation','Términos de uso'],
 '/technical-services':['Serviços técnicos','Technical services','Services techniques','Servicios técnicos'],
 '/formacao-lampmind':['Formação LampMind','LampMind training','Formation LampMind','Formación LampMind'],
 '/catalog-design':['Catálogo digital','Digital catalogue','Catalogue numérique','Catálogo digital']
};
const langs=['pt','en','fr','es'];
const literal={
 pt:{greet:'Olá! Sou a Donna. Posso orientar-te nesta página e ajudar-te a encontrar áreas e recursos públicos da LampMind.',open:'Abrir assistente IA',close:'Fechar',ask:'Pergunta à Donna',send:'Enviar',current:'Área actual',note:'Ajuda local. Não partilhes dados pessoais ou palavras-passe.',unknown:'Posso orientar-te pelos recursos públicos da LampMind. Diz-me o que procuras, por exemplo e-books, aplicativos, serviços ou Academia.',secure:'Não posso consultar dados pessoais, contas privadas ou administração. Não partilhes dados sensíveis.'},
 en:{greet:'Hello! I’m Donna. I can guide you on this page and help you find LampMind’s public resources.',open:'Open AI assistant',close:'Close',ask:'Ask Donna',send:'Send',current:'Current area',note:'Local guidance. Do not share personal data or passwords.',unknown:'I can guide you to public LampMind resources. Ask about e-books, apps, services or the Academy.',secure:'I cannot access private accounts, personal data or administration. Do not share sensitive data.'},
 fr:{greet:'Bonjour ! Je suis Donna. Je peux t’orienter vers les ressources publiques de LampMind.',open:'Ouvrir l’assistant IA',close:'Fermer',ask:'Demander à Donna',send:'Envoyer',current:'Rubrique actuelle',note:'Aide locale. Ne partage pas de données personnelles ni de mots de passe.',unknown:'Je peux t’orienter vers les ressources publiques LampMind : livres, applications, services et Académie.',secure:'Je ne peux pas consulter les comptes privés, les données personnelles ni l’administration.'},
 es:{greet:'¡Hola! Soy Donna. Puedo orientarte en esta página y ayudarte a encontrar recursos públicos LampMind.',open:'Abrir asistente IA',close:'Cerrar',ask:'Preguntar a Donna',send:'Enviar',current:'Área actual',note:'Ayuda local. No compartas datos personales ni contraseñas.',unknown:'Puedo orientarte hacia recursos públicos LampMind: libros, aplicaciones, servicios y Academia.',secure:'No puedo acceder a cuentas privadas, datos personales ni administración.'}
};
const labels={pt:['Loja','Biblioteca','Academia'],en:['Store','Library','Academy'],fr:['Boutique','Bibliothèque','Académie'],es:['Tienda','Biblioteca','Academia']};
const prompts={pt:['Onde encontro os produtos?','Onde encontro os e-books gratuitos?','Que cursos existem?'],en:['Where can I find products?','Where can I find free e-books?','What courses are available?'],fr:['Où trouver les produits ?','Où trouver les livres gratuits ?','Quels cours sont disponibles ?'],es:['¿Dónde encuentro los productos?','¿Dónde encuentro libros gratuitos?','¿Qué cursos hay?']};
const L=window.LMLanguage;
function intent(q){
 const n=L.norm(q);
 if(/\b(?:senha|password|admin|administrator|administracao|nuit|dados bancarios|private account|contraseña|token)\b/.test(n)||/@|https?:|\b\d{6,}\b/.test(q))return 'security';
 if(/\b(?:produto[s]?|loja|store|shop|products?|boutique|produits?|tienda|productos?|livros?|ebooks?|e books?|free books|libros?)\b/.test(n))return 'store';
 if(/\b(?:academia|academy|academie|curso[s]?|courses?|cours|lesson|aula)\b/.test(n))return 'academy';
 if(/\b(?:aplicacoes?|aplicativos?|apps?|applications?|aplicaciones?|gestor|calculator|calculadora)\b/.test(n))return 'apps';
 if(/\b(?:servicos?|services?|servicios?|orcamento|quote|devis|presupuesto|dominio|hosting)\b/.test(n))return 'services';
 if(/\b(?:documentos?|documents?|relatorio|report)\b/.test(n))return 'documents';
 if(/\b(?:afiliad[a-z]*|affiliate[s]?|affiliat[a-z]*)\b/.test(n))return 'affiliate';
 if(/\b(?:parceir[a-z]*|partners?|partenair[a-z]*|socios?)\b/.test(n))return 'partner';
 if(/\b(?:simulador[es]*|simulator[s]?|simulateur[s]?)\b/.test(n))return 'sim';
 if(/\b(?:pagamento[s]?|payments?|pago[s]?|paiement[s]?)\b/.test(n))return 'payment';
 if(/\b(?:website[s]?|site[s]?|chatbot[s]?|design|imagem|image|video[s]?)\b/.test(n))return 'studio';
 return 'fallback'
}
function findProduct(raw){
 const q=L.norm(raw), aliases={
 "liga-os-pares":["liga os pares","jogo de simbolos electricos","jogo de simbolos eletricos"],
 'free-1':['programacao ladder','ladder','clp','plc'],'free-2':['comandos electricos','comandos eletricos'],'free-3':['vida universitaria'],'free-4':['empreendedorismo para jovens mocambicanos'],'free-5':['pequenos experimentos'],'ia-pratica':['manual pratico de ia','100 prompts'],'gestor-stock':['gestor de stock','gestor stock'],'gestor-orcamentos':['gestor de orcamentos'],'calculadora-maquinas':['calculadora de maquinas electricas','calculadora maquinas electricas']
 };
 const hits=MANIFEST.products.filter(p=>[L.norm(p.name),...(aliases[p.id]||[])].some(a=>a.length>=3&&(' '+q+' ').includes(' '+a+' ')));
 return hits.length===1?hits[0]:null
}
async function start(){
 if(!Object.hasOwn(names,page)||document.getElementById('donna-root'))return;
 try{if(JSON.parse(localStorage.getItem('lampmind_preferences_v1')||'{}').donna===false)return}catch{}
 window.lmDonnaLocalOnly=true;window.lmFindPublicProduct=findProduct;
 const style=document.createElement('link');style.rel='stylesheet';style.href='/donna-standalone.css';document.head.append(style);const cardStyle=document.createElement('link');cardStyle.rel='stylesheet';cardStyle.href='/donna-ai-ui.css';document.head.append(cardStyle);
 const wrap=document.createElement('div');wrap.id='donna-root';wrap.className='lm-donna-standalone';wrap.style.visibility='hidden';wrap.innerHTML='<button type="button" id="donna-fab" aria-expanded="false">Assistente IA</button><section id="donna-panel" role="dialog" aria-modal="false" aria-labelledby="donna-title"><header class="donna-head"><div class="donna-grip"><span class="donna-avatar" aria-hidden="true">✦</span><div><strong id="donna-title">Donna · LampMind</strong><small id="donna-context"></small></div></div><button type="button" id="donna-close">×</button></header><div id="donna-body" class="donna-body" aria-live="polite"></div><div class="donna-bottom"><div class="donna-quick"><button type="button" data-donna-shortcut="0"></button><button type="button" data-donna-shortcut="1"></button><button type="button" data-donna-shortcut="2"></button><button type="button" id="donna-capabilities"></button></div><form id="donna-form" class="donna-input"><input id="donna-text" maxlength="500" autocomplete="off"><button type="submit" id="donna-submit"></button></form><small id="donna-note" class="donna-note"></small></div></section>';document.body.append(wrap);
 const $=id=>document.getElementById(id),panel=$('donna-panel'),fab=$('donna-fab'),body=$('donna-body'),field=$('donna-text');let lang=(()=>{try{const saved=JSON.parse(localStorage.getItem('lampmind_preferences_v1')||'{}').language;if(langs.includes(saved))return saved}catch{}const pageLang=document.documentElement.lang?.split('-')[0];return langs.includes(pageLang)?pageLang:'pt'})();
 const {classify}=await import('./donna-ai-ui.mjs');
 function chrome(){const w=literal[lang];panel.lang=lang;fab.setAttribute('aria-label',w.open);fab.textContent=({pt:'Assistente IA',en:'AI Assistant',fr:'Assistant IA',es:'Asistente IA'})[lang];$('donna-close').setAttribute('aria-label',w.close);$('donna-context').textContent=w.current+': '+names[page][langs.indexOf(lang)];field.placeholder=w.ask;field.setAttribute('aria-label',w.ask);$('donna-submit').textContent=w.send;$('donna-note').textContent=w.note;$('donna-capabilities').textContent=capabilities[lang].label;wrap.querySelectorAll('[data-donna-shortcut]').forEach(b=>b.textContent=labels[lang][Number(b.dataset.donnaShortcut)])}
 function message(text,user=false){const node=document.createElement('div');node.className='donna-bubble'+(user?' user':'');node.lang=lang;node.textContent=text;body.append(node);if(body.children.length>61)body.firstElementChild?.remove();body.scrollTop=body.scrollHeight;return node}
 function send(text){const raw=String(text||'').trim();if(!raw)return;const request=L.requestedLanguage(raw),detected=L.detect(raw);lang=request?.lang||detected||lang;const rawMode=intent(raw),question=rawMode==='security'?raw:request?.tail||raw,languageOnly=rawMode!=='security'&&!!request&&!request.tail;chrome();field.value='';message(raw,true);const mode=rawMode==='security'?'security':languageOnly?'language':intent(question),p=findProduct(question),topic=languageOnly?null:classify(mode,question,p),q=topic?publicQuestion(topic,lang):null,answer=languageOnly?L.languageAccept[lang]:mode==='security'?literal[lang].secure:L.isGreeting(question)?literal[lang].greet:q?.fact||literal[lang].unknown;const reply=message(answer);window.lmDonnaEnhance?.(mode,question,lang,v=>{reply.textContent=v;body.scrollTop=body.scrollHeight})}
 window.lmDonnaSetOpen=function(value){if(typeof value!=='boolean')return false;panel.classList.toggle('open',value);fab.setAttribute('aria-expanded',String(value));window.dispatchEvent(new CustomEvent('lampmind:donna-visibility',{detail:{open:value}}));if(value){field.focus({preventScroll:true});body.scrollTop=body.scrollHeight}else fab.focus({preventScroll:true});return true};
 fab.addEventListener('click',()=>window.lmDonnaSetOpen(!panel.classList.contains('open')));$('donna-close').addEventListener('click',()=>window.lmDonnaSetOpen(false));$('donna-form').addEventListener('submit',e=>{e.preventDefault();send(field.value)});$('donna-capabilities').addEventListener('click',()=>send(capabilities[lang].prompt));wrap.addEventListener('click',e=>{const c=e.target.closest('[data-donna-shortcut]');if(c)send(prompts[lang][Number(c.dataset.donnaShortcut)])});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('open')){e.preventDefault();window.lmDonnaSetOpen(false)}});
 chrome();message(literal[lang].greet);await import('./donna-touch.js');wrap.style.removeProperty('visibility');
}
start().catch(()=>{}); 
