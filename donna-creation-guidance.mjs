// Local deterministic decision support. No inference, raw-data handoff, account or payment.
import {PUBLIC_DESTINATIONS} from './donna-navigation.mjs';
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const forbidden=/\b(?:admin|administracao|administrator|password|senha|token|nuit|bilhete|identidade|identidad|identite|identity|passport|passaporte|pasaporte|passeport|dados pessoais|dados bancarios|cartao|credit card|carte bancaire|contrasena|cuenta bancaria|pagamento|pagar|payment|pay|purchase|comprar|compra|checkout|enviar|send|publicar|publish|publication|aprovar|approve|transferir|transfer|levantamento|withdrawal|whatsapp|instagram|telegram|tiktok|facebook|api key|chave api|secret|secreto|credentials|credenciais|credential|delete|apagar|eliminar)\b/;
const domains={
 website:/\b(?:website[s]?|site[s]?|sitio web|page web|pagina web)\b/,
 chatbot:/\b(?:chatbot[s]?|bot[s]? faq|assistant faq|asistente faq)\b/,
 documents:/\b(?:documento[s]?|document[s]?|rapport[s]?|informe[s]?|relatorio[s]?|report[s]?|apresentacao|apresentacoes|presentation[s]?|presentacion|slides?|diapositivo[s]?|powerpoint|pptx|folha de calculo|spreadsheet|excel|xlsx|ebook|e book)\b/,
 graphic:/\b(?:convite[s]?|flyer[s]?|panfleto[s]?|cartaz|cartazes|poster[s]?|banner[s]?|design grafico|graphic design|diseno grafico|invitation[s]?|affiche[s]?|folleto[s]?|imagen|imagem|image[s]?|foto[s]?)\b/,
 video:/\b(?:video[s]?)\b/,
 restaurant:/\b(?:ementa[s]?|pizzaria|pizzeria|restaurante|restaurant|menu de restaurante|restaurant menu|menu interactivo|menu interactif)\b/
};
const request=/\b(?:criar|cria|crie|criar meu|minha|fazer|faca|elaborar|elabore|preparar|prepare|construir|montar|desenvolver|desenvolva|editar|edita|edite|edit|modifier|modificar|gerar|gere|quero|queria|preciso|gostaria|ajuda|como|create|build|make|generate|draft|write|want|need|help|how|creer|cree|faire|fais|generer|rediger|preparer|je veux|j aimerais|aide|comment|crear|crea|hacer|haz|generar|redactar|preparar|quiero|necesito|ayuda|como)\b/;
const managed=/\b(?:orcamento|cotacao|quanto custa|preco|precos|contratar|encomenda|encomendar|feito por|fazer por mim|quote|estimate|pricing|price|cost|hire|commission|fait par|devis|tarif|cout|presupuesto|precio|cotizacion|contratar|hecho por)\b/;
const local=/\b(?:editor|modelo|template|sozinho|por mim|eu mesmo|eu propria|eu proprio|gratuito|gratis|free|myself|my own|editeur|modele|moi meme|gratuit|plantilla|yo mismo|yo misma|gratuita)\b/;
const labels={
 pt:{website:'website',chatbot:'chatbot FAQ',documents:'documento',editor:'Personalizar prévia',quote:'Estimar orçamento',choose:n=>'Podes personalizar a prévia de um '+n+' e preparar um pedido de orçamento. A LampMind entrega o resultado depois da proposta aceite e pagamento confirmado.',self:n=>'Personaliza e testa a prévia. Não é a entrega final. Prepara o pedido de orçamento por e-mail.',managed:(n)=>'Podes estimar o orçamento de '+n+' personalizado. A contratação online ainda não está disponível. Não vou gerar nem enviar um pedido.',doc:'O editor local permite preparar, editar e descarregar documentos. A geração por IA ainda não está disponível. Os dados ficam no editor; não vou enviar ou publicar nada.'},
 en:{website:'website',chatbot:'FAQ chatbot',documents:'document',editor:'Customise preview',quote:'Estimate cost',choose:n=>'You can customise a preview of your '+n+' and request a quote. The final service is delivered after quote approval and confirmed payment.',self:n=>'Customise and test the preview; request a quote by email for final delivery.',managed:n=>'You can estimate the cost of a custom '+n+' project. Online ordering is not yet available. I will not create or send an order.',doc:'The local editor lets you prepare, edit and download documents. AI generation is not yet available. I will not send or publish data.'},
 fr:{website:'site web',chatbot:'chatbot FAQ',documents:'document',editor:'Personnaliser l’aperçu',quote:'Estimer le coût',choose:n=>'Personnalisez un aperçu de votre '+n+' et demandez un devis. La livraison suit l’acceptation du devis et la confirmation du paiement.',self:n=>'Personnalisez l’aperçu et demandez un devis par e-mail pour la livraison finale.',managed:n=>'Tu peux estimer le coût d’un '+n+' personnalisé. La commande en ligne n’est pas encore disponible. Je ne transmettrai aucune commande.',doc:'L’éditeur local permet de préparer, modifier et télécharger des documents. La génération IA n’est pas encore disponible. Je ne publierai ni n’enverrai de données.'},
 es:{website:'sitio web',chatbot:'chatbot FAQ',documents:'documento',editor:'Personalizar vista previa',quote:'Estimar presupuesto',choose:n=>'Personaliza una vista previa de tu '+n+' y pide presupuesto. La entrega final sigue a la aceptación del presupuesto y la confirmación del pago.',self:n=>'Personaliza y prueba la vista previa; pide presupuesto por correo para la entrega final.',managed:n=>'Puedes estimar el presupuesto de '+n+' personalizado. La contratación en línea aún no está disponible. No enviaré un pedido.',doc:'El editor local permite preparar, editar y descargar documentos. La generación IA aún no está disponible. No enviaré ni publicaré datos.'}
};
const editor={website:'/website-studio.html',chatbot:'/chatbot-studio.html',documents:'/document-studio.html',graphic:'/media-studio.html',restaurant:'/restaurante-studio.html'};
const quote={website:'/servicos-digitais.html?servico=website',chatbot:'/servicos-digitais.html?servico=chatbot',restaurant:'/servicos-digitais.html?servico=website'};
function destination(route){return PUBLIC_DESTINATIONS.find(d=>d.route===route)||null}
export function creationGuidance(raw,lang='pt'){
 if(typeof raw!=='string'||!Object.hasOwn(labels,lang)||raw.length>240||/@|https?:|www\.|\b\d{6,}\b|[<>]/i.test(raw))return null;
 const q=norm(raw);
 if(!q||forbidden.test(q)||/^(?:nao|no|don t|do not|ne pas|je ne veux)\b/.test(q)||/\b(?:nao quero|no quiero|do not want|don t want|je ne veux)\b/.test(q)||!request.test(q))return null;
 let kinds=Object.keys(domains).filter(k=>domains[k].test(q));
 if(kinds.includes('restaurant')&&kinds.includes('website')&&kinds.length===2)kinds=['restaurant'];
 if(kinds.length!==1)return null;
 const kind=kinds[0],w=labels[lang];
 if(kind==='video'){const unavailable={pt:'A geração de vídeo ainda não está disponível na LampMind. Não posso criar ou enviar um pedido de vídeo nesta página.',en:'Video generation is not yet available at LampMind. I cannot create or submit a video request here.',fr:'La génération de vidéo n’est pas encore disponible. Je ne peux pas créer ni transmettre de commande vidéo ici.',es:'La generación de vídeo aún no está disponible. No puedo crear ni enviar un pedido de vídeo aquí.'};return{kind,mode:'unavailable',message:unavailable[lang],options:[]}}
 const e=destination(editor[kind]);if(!e)return null;
 if(kind==='graphic'){const m={pt:'Personaliza a prévia do design e pede orçamento. A LampMind entrega a peça final depois de aceitares a proposta.',en:'Customise a design preview and request a quote for final delivery.',fr:'Personnalisez un aperçu du design et demandez un devis.',es:'Personaliza la vista previa de diseño y pide presupuesto.'};return{kind,mode:'editor',message:m[lang],options:[{destination:e,label:w.editor}]}}
 
 const localOnly=local.test(q),managedOnly=managed.test(q);
 if(kind==='documents'){if(managedOnly&&!localOnly)return null;return{kind,mode:'editor',message:w.doc,options:[{destination:e,label:({pt:'Criar documento',en:'Create document',fr:'Créer document',es:'Crear documento'}[lang])}]}}
 const s=destination(quote[kind]);if(!s)return null;
 const subject=kind==='restaurant'?({pt:'website com ementa interactiva',en:'website with an interactive menu',fr:'site web avec un menu interactif',es:'sitio web con un menú interactivo'}[lang]):w[kind];
 if(localOnly&&!managedOnly)return{kind,mode:'editor',message:w.self(subject),options:[{destination:e,label:w.editor}]};
 if(managedOnly&&!localOnly)return{kind,mode:'estimate',message:w.managed(subject),options:[{destination:s,label:w.quote}]};
 return{kind,mode:'choice',message:w.choose(subject),options:[{destination:e,label:w.editor},{destination:s,label:w.quote}]}
}
