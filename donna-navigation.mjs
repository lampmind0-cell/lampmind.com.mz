// Public navigation commands only. No account, admin, payments, downloads or arbitrary URLs.
import {MANIFEST} from './donna-public-manifest.mjs';
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
const pages=[
 ['Início','/#inicio','inicio home accueil comienzo pagina inicial'],
 ['Loja','/#loja','loja store shop boutique tienda marketplace'],
 ['Biblioteca gratuita','/#biblioteca','biblioteca biblioteca gratuita library free library bibliotheque livres gratuits biblioteca gratis'],
 ['AI Studio','/#studio','ai studio studio estudio ia atelier ia'],
 ['Serviços profissionais','/#servicos','servicos servicos profissionais services professional services service servicios servicios profesionales'],
 ['Academia','/#academia','academia academy academie formation training'],
 ['Simuladores','/#simuladores','simuladores simulador simulators simulation simulateurs'],
 ['Laboratório','/#laboratorio','laboratorio laboratory lab laboratoire'],
 ['Afiliados','/#afiliados','afiliados programa afiliados programa de afiliados affiliate affiliates affiliate programme affiliation afiliacion'],
 ['Parceiros','/#parceiros','parceiros programa parceiros programa de parceiros partners partnership partenaires socios'],
 ['Guardados neste dispositivo','/#guardados','guardados guardados neste dispositivo favoritos saved saved items bookmarks favoris marcadores'],
 ['Editor de websites','/website-studio.html','editor de websites editor website website editor web editor editeur de site web editor de sitios web'],
 ['Editor de ementas','/restaurante-studio.html','editor de ementas|ementa interactiva|modelo de restaurante|menu editor|restaurant menu editor|editeur de menus|editor de menus|menu de restaurante'],
 ['Soluções digitais e engenharia','/solucoes/','solucoes digitais|solucoes digitais e engenharia|digital solutions|solutions numeriques|soluciones digitales'],
 ['Serviços técnicos','/technical-services.html','servicos tecnicos|technical services|services techniques|servicios tecnicos|formacao tecnica'],
 ['Criar um chatbot básico','/chatbot-studio.html','editor de chatbots editor chatbot chatbot editor editeur chatbot editor de bots'],
 ['Editor de documentos','/document-studio.html','editor de documentos document editor editeur de documents editor documentos'],
 ['Designer gráfico','/media-studio.html','designer grafico design grafico graphic designer graphic editor editeur graphique disenador grafico'],
 ['Aula introdutória de Máquinas Eléctricas','/academia/maquinas-electricas/intro.html','aula introdutoria aula de maquinas electricas aula de maquinas eletricas introducao maquinas electricas introductory lesson lecon introductive leccion introductoria'],
 ['Gestor de Orçamentos — aplicativo','/apps/gestor-orcamentos/index.html','gestor de orcamentos gestor orcamentos app orcamentos budget manager gestionnaire de devis gestor de presupuestos'],
 ['Gestor de Stock — aplicativo','/apps/gestor-stock/index.html','gestor de stock gestor stock app stock inventory manager stock manager gestionnaire de stock gestor de inventario'],
 ['Calculadora de Máquinas Eléctricas','/apps/calculadora-maquinas/index.html','calculadora de maquinas electricas calculadora de maquinas eletricas calculadora maquinas electrical machines calculator calculatrice machines electriques calculadora maquinas electricas'],
 ['Configurador de serviços digitais','/servicos-digitais.html?servico=both','configurador de servicos digitais configurador de servicos service configurator configurateur de services configurador de servicios'],
 ['Planear website','/servicos-digitais.html?servico=website','planear website planear site website planning planifier un site web planificar sitio web'],
 ['Simular orçamento de chatbot','/servicos-digitais.html?servico=chatbot','planear chatbot chatbot planning planifier chatbot planificar chatbot'],
 ['Política de privacidade','/privacidade.html','politica de privacidade privacidade privacy policy politique de confidentialite politica de privacidad'],
 ['Termos de utilização','/termos.html','termos de utilizacao termos terms of use conditions d utilisation terminos de uso'],
].map(([name,route,aliases])=>({name,route,aliases:[norm(name),...aliases.split('|').map(norm)],kind:'page'}));
// Individual aliases are deliberately explicit. Product titles themselves use exact matching.
const aliasMap={
 "liga-os-pares":["liga os pares","jogo liga os pares","jogo de simbolos electricos","jogo de simbolos eletricos","electrical matching game","jeu de symboles electriques","juego de simbolos electricos"],
 'free-1':['programacao ladder','ladder','clp','plc','ladder programming','programmation ladder','programacion ladder'],
 'free-2':['comandos electricos','comandos eletricos','acionamento de motores','comandos electricos motores','electrical controls','commandes electriques','comandos electricos'],
 'free-3':['vida universitaria','a vida universitaria','university life','vie universitaire','vida universitaria'],
 'free-4':['empreendedorismo para jovens mocambicanos','empreendedorismo','entrepreneurship','entrepreneuriat','emprendimiento'],
 'free-5':['pequenos experimentos','experimentos','small experiments','petites experiences','pequenos experimentos'],
 'ia-pratica':['manual pratico de ia','manual de ia','manual ia','100 prompts','practical ai manual','manuel ia','manual practico ia'],
 'sim-eletrico':['simulador de circuitos electricos','simulador de circuitos eletricos','simulador circuitos','electrical circuits simulator'],
 'curso-maquinas-electricas':['fundamentos de maquinas electricas','fundamentos de maquinas eletricas','curso de maquinas electricas','electrical machines course'],
 'website':['criacao de websites','criacao de sites','servico de websites','website service'],
 'chatbot-service':['criacao de chatbots','servico de chatbots','chatbot service']
};
const shortPageAliases=[
 ['/#inicio',['inicio','home','accueil','comienzo','pagina inicial']],
 ['/#loja',['loja','store','shop','boutique','tienda','marketplace']],
 ['/#biblioteca',['biblioteca','biblioteca gratuita','library','free library','bibliotheque','biblioteca gratis']],
 ['/#studio',['ai studio','studio','estudio ia','atelier ia']],
 ['/#servicos',['servicos','servicos profissionais','services','professional services','servicios','servicios profesionales']],
 ['/#academia',['academia','academy','academie','formation','training']],
 ['/#simuladores',['simuladores','simulador','simulators','simulation','simulateurs']],
 ['/#laboratorio',['laboratorio','laboratory','lab','laboratoire']],
 ['/#afiliados',['afiliados','programa afiliados','programa de afiliados','affiliate','affiliates','affiliate programme','affiliation','afiliacion']],
 ['/#parceiros',['parceiros','programa parceiros','programa de parceiros','partners','partnership','partenaires','socios']],
 ['/#guardados',['guardados','guardados neste dispositivo','favoritos','saved','saved items','bookmarks','favoris','marcadores']],
 ['/website-studio.html',['editor de websites','editor website','website editor','web editor','editeur de site web','editor de sitios web']],
 ['/chatbot-studio.html',['editor de chatbots','editor chatbot','chatbot editor','editeur chatbot','editor de bots']],
 ['/document-studio.html',['editor de documentos','document editor','editeur de documents','editor documentos']],
 ['/media-studio.html',['designer grafico','design grafico','graphic designer','graphic editor','editeur graphique','disenador grafico']],
 ['/academia/maquinas-electricas/intro.html',['aula introdutoria','aula de maquinas electricas','aula de maquinas eletricas','introducao maquinas electricas','introductory lesson','lecon introductive','leccion introductoria']],
 ['/apps/gestor-orcamentos/index.html',['gestor de orcamentos','gestor orcamentos','app orcamentos','budget manager','gestionnaire de devis','gestor de presupuestos']],
 ['/apps/gestor-stock/index.html',['gestor de stock','gestor stock','app stock','inventory manager','stock manager','gestionnaire de stock','gestor de inventario']],
 ['/apps/calculadora-maquinas/index.html',['calculadora de maquinas electricas','calculadora de maquinas eletricas','calculadora maquinas','electrical machines calculator','calculatrice machines electriques','calculadora maquinas electricas']],
 ['/servicos-digitais.html?servico=both',['configurador de servicos digitais','configurador de servicos','service configurator','configurateur de services','configurador de servicios']],
 ['/servicos-digitais.html?servico=website',['planear website','planear site','website planning','planifier un site web','planificar sitio web']],
 ['/servicos-digitais.html?servico=chatbot',['planear chatbot','chatbot planning','planifier chatbot','planificar chatbot']],
 ['/privacidade.html',['politica de privacidade','privacidade','privacy policy','politique de confidentialite','politica de privacidad']],
 ['/termos.html',['termos de utilizacao','termos','terms of use','conditions d utilisation','terminos de uso']]
];
const pageAliases=new Map(shortPageAliases.map(([r,a])=>[r,a.map(norm)]));
export const PUBLIC_DESTINATIONS=Object.freeze([...pages.map(p=>({...p,aliases:[norm(p.name),...(pageAliases.get(p.route)||[])]})),...MANIFEST.products.filter(p=>!['gestor-orcamentos','gestor-stock','calculadora-maquinas'].includes(p.id)).map(p=>({name:p.name,route:p.reader?'/ebook-reader.html?book='+p.id:p.route,aliases:[norm(p.name),...(aliasMap[p.id]||[]).map(norm)],kind:p.reader?'reader':'product'}))]);
const routes=new Set(PUBLIC_DESTINATIONS.map(p=>p.route));
const prefix=/^(?:(?:donna|por favor|please|s il vous plait|s il te plait) +)*(?:(?:podes|pode|consegues|poderias|can you|could you|would you|puedes|podrias|peux tu|pouvez vous|pourrais tu) +)?(?:leva me|leve me|levar me|me levar|leva nos|leve nos|leva|leve|levar|abre me|abre|abra|abrir|vai|va|ir|navega|navegue|navegar|encaminha me|encaminhe me|mostra me a pagina|take me|bring me|open|go|navigate|show me the page|llevame|llevarme|lleva me|abre|abrir|ve|ir|navega|emmene moi|amene moi|m emmener|m amener|ouvre|ouvrez|ouvrir|va|allez|aller|navigue|naviguez)(?: +|$)/;
const trimTarget=s=>s.replace(/^(?:(?:para|ate|a|ao|aos|as|o|os|na|no|nas|nos|to|the|la|le|les|l|el|los|las|en|au|aux|du|de|do|da) +)+/,'').replace(/ +(?:por favor|please|s il vous plait|s il te plait|agora|now|ahora|maintenant)$/,'').trim();
const blocked=/\b(?:admin|administrador|administracao|administration|administrator|painel administrativo|conta|account|login|registo|perfil|profile|saldo|balance|pagamento|pagamentos|payment|paiement|pago|pagar|comprar|compra|buy|purchase|checkout|enviar|send|publicar|publish|aprovar|approve|transferir|transfer|levantamento|withdrawal|senha|password|token|nuit|credencial|secret|dados pessoais|dados bancarios|documento de identidade|delete|apagar|eliminar)\b/;
function exact(name){return PUBLIC_DESTINATIONS.filter(p=>p.aliases.includes(name))}
function routeSafe(p){return !!p&&routes.has(p.route)}
export function resolveNavigation(raw){
 if(typeof raw!=='string'||raw.length>180)return {kind:'none'};
 const q=norm(raw),m=q.match(prefix);if(!m)return {kind:'none'};
 let target=trimTarget(q.slice(m[0].length));target=target.replace(/^(?:livro|ebook|e book|book|livre|libro) +(?=.{3,})/,'');
 // Refuse combined actions, URLs, private data or credentials even if a public destination is mentioned.
 if(!target||blocked.test(target)||/https?:|www\.|@|\b\d{6,}\b/i.test(raw)||/[<>]/.test(raw))return {kind:'blocked'};
 const direct=exact(target);if(direct.length===1)return {kind:'navigate',destination:direct[0]};if(direct.length>1)return {kind:'choices',destinations:direct};
 const parts=target.split(/ +(?:ou|or|o|et|and|e|y) +/).map(trimTarget);if(parts.length>1){const options=parts.flatMap(exact).filter(routeSafe);const distinct=[...new Map(options.map(x=>[x.route,x])).values()];return distinct.length>=2?{kind:'choices',destinations:distinct.slice(0,6)}:{kind:'unknown'}}
 if(/^(?:ebooks?|e books?|livros?|livres?|books?|libros?)$/.test(target))return {kind:'choices',destinations:PUBLIC_DESTINATIONS.filter(p=>p.kind==='reader')};
 // Partial title matches are suggestions, never automatic navigation.
 if(target.length>=4){const results=PUBLIC_DESTINATIONS.filter(p=>p.aliases.some(a=>a.startsWith(target+' ')||a.includes(' '+target+' ')||a.endsWith(' '+target)));if(results.length)return {kind:'choices',destinations:[...new Map(results.map(x=>[x.route,x])).values()].slice(0,6)}}
 return {kind:'unknown'};
}
export function destinationFromQuestion(q){if(!q||['payment','account'].includes(q.id))return null;let route=q.route;if(route.startsWith('/ebook-reader.html?book='))route=route.split('&')[0];if(q.id==='product-gestor-orcamentos')route='/apps/gestor-orcamentos/index.html';if(q.id==='product-gestor-stock')route='/apps/gestor-stock/index.html';if(q.id==='product-calculadora-maquinas')route='/apps/calculadora-maquinas/index.html';return PUBLIC_DESTINATIONS.find(p=>p.route===route)||null}
export function destinationUrl(destination,hash=''){
 if(!routeSafe(destination))return null;destination=PUBLIC_DESTINATIONS.find(p=>p.route===destination.route);
 if(destination.kind==='reader'){const from=hash==='#guardados'?'guardados':hash==='#biblioteca'?'biblioteca':hash==='#academia'?'academia':hash.startsWith('#produto-')?'produto':'loja';return destination.route+'&from='+from}
 return destination.route
}
export function navigatePublic(destination){const url=destinationUrl(destination,location.hash);if(!url)return false;if(typeof window.lmDonnaSetOpen==='function')window.lmDonnaSetOpen(false);else document.getElementById('donna-close')?.click();if(url.startsWith('/#')&&typeof window.lmNavigateHash==='function')window.lmNavigateHash(url.slice(1));else location.assign(url);return true}
