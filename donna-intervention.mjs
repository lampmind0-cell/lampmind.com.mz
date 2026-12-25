// Guided actions operate only on public, reversible site navigation/filter state.
import {PUBLIC_DESTINATIONS,navigatePublic} from './donna-navigation.mjs';
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
const publicCatalogue=h=>['#loja','#biblioteca','#guardados'].includes(h)||/^#produto-[a-z0-9-]+$/.test(h||'');
const blocked=/\b(?:admin|administracao|administrator|senha|password|token|nuit|dados bancarios|dados pessoais|transferir|transfer|levantamento|withdrawal|pagar|pagamentos|payment|checkout|hotmart|enviar|send|publicar|publish|aprovar|approve|apagar conta|delete account|aceitar regulamento|assinar|sign agreement)\b/;
const choices=Object.freeze({
 'free-all':{filter:'free-all'},
 'free-books':{filter:'free-books'},
 'free-apps':{filter:'free-apps'},
 'clear-filters':{filter:'all'},
 'saved':{route:'/#guardados'}
});
export const actionText={
 pt:{offer:'Posso fazer isso por ti?',yes:'Sim, faz por mim',no:'Não, obrigado',done:'Vou aplicar esta opção na Loja.',declined:'Tudo bem. Podes fazê-lo quando quiseres.',stale:'O contexto mudou. Se ainda precisares, pergunta novamente.',freeAll:'Posso abrir a Loja e activar Só gratuitos, substituindo os filtros actuais. Encontrarás os recursos gratuitos e poderás usar Limpar para voltar ao catálogo completo.',freeBooks:'Posso abrir a Loja com a categoria E-books e Só gratuitos, substituindo os filtros actuais. Verás apenas os livros gratuitos e poderás usar Limpar.',freeApps:'Posso abrir a Loja com a categoria Aplicações e Só gratuitos, substituindo os filtros actuais. Verás apenas as aplicações gratuitas e poderás usar Limpar.',clear:'Posso limpar os filtros da Loja e voltar a apresentar todos os produtos e serviços. Isto não altera os teus guardados.',saved:'Posso abrir os Guardados deste dispositivo. Não preciso de consultar a tua conta nem aceder aos teus dados.'},
 en:{offer:'Would you like me to do that for you?',yes:'Yes, do it',no:'No, thanks',done:'I’ll apply this option in the Store.',declined:'No problem. You can do it whenever you want.',stale:'The context changed. Please ask again if you still need help.',freeAll:'I can open the Store and apply Free only, replacing the current filters. Use Clear to restore the full catalogue.',freeBooks:'I can show only the free e-books in the Store, replacing the current filters. Use Clear to restore the catalogue.',freeApps:'I can show only the free apps in the Store, replacing the current filters. Use Clear to restore the catalogue.',clear:'I can clear the Store filters and show the full catalogue. Saved items are not changed.',saved:'I can open the items saved on this device, without accessing your account or personal data.'},
 fr:{offer:'Veux-tu que je le fasse pour toi ?',yes:'Oui, fais-le',no:'Non, merci',done:'Je vais appliquer cette option dans la Boutique.',declined:'D’accord. Tu peux le faire quand tu veux.',stale:'Le contexte a changé. Pose à nouveau ta question si nécessaire.',freeAll:'Je peux ouvrir la Boutique et afficher uniquement les ressources gratuites, en remplaçant les filtres actuels. Le bouton Effacer rétablit le catalogue.',freeBooks:'Je peux afficher uniquement les livres numériques gratuits, en remplaçant les filtres actuels. Le bouton Effacer rétablit le catalogue.',freeApps:'Je peux afficher uniquement les applications gratuites, en remplaçant les filtres actuels. Le bouton Effacer rétablit le catalogue.',clear:'Je peux effacer les filtres et afficher tout le catalogue, sans modifier les favoris.',saved:'Je peux ouvrir les favoris de cet appareil sans consulter ton compte ni tes données.'},
 es:{offer:'¿Quieres que lo haga por ti?',yes:'Sí, hazlo',no:'No, gracias',done:'Voy a aplicar esta opción en la Tienda.',declined:'De acuerdo. Puedes hacerlo cuando quieras.',stale:'El contexto cambió. Si aún necesitas ayuda, pregunta de nuevo.',freeAll:'Puedo abrir la Tienda y mostrar solo recursos gratuitos, sustituyendo los filtros actuales. Limpiar vuelve al catálogo completo.',freeBooks:'Puedo mostrar solo libros electrónicos gratuitos, sustituyendo los filtros actuales. Limpiar restaura el catálogo.',freeApps:'Puedo mostrar solo aplicaciones gratuitas, sustituyendo los filtros actuales. Limpiar restaura el catálogo.',clear:'Puedo limpiar los filtros y mostrar todo el catálogo, sin modificar tus guardados.',saved:'Puedo abrir los guardados de este dispositivo sin consultar tu cuenta ni tus datos.'}
};
export function resolveIntervention(raw,hash=''){
 if(typeof raw!=='string'||raw.length>240||/@|https?:|\b\d{6,}\b|[<>]/i.test(raw))return null;
 const q=norm(raw);if(!q||blocked.test(q)||/^(?:nao|do not|don t|ne pas|no quiero)\b/.test(q))return null;
 // Only explicit requests/questions, not casual references to "free" or "saved".
 const request=/\b(?:como|onde|quais|qual|quero|gostaria|preciso|nao sei|ajuda|mostra|encontra|filtra|aplica|seleciona|selecciona|abre|limpa|remover|so|apenas|how|where|which|show|find|filter|apply|clear|only|help|want|comment|ou trouver|je veux|afficher|filtrer|effacer|seulement|como|donde|quiero|muestra|filtrar|limpiar|solo)\b/.test(q);
 if(!request)return null;
 if(publicCatalogue(hash)&&/\b(?:limpa|limpar|remover|retirar|repor|reset|clear|resetear|limpiar|effacer|reinitialiser)\b/.test(q)&&/\b(?:filtro|filtros|filters?|filtres?|filtre)\b/.test(q))return 'clear-filters';
 if(/\b(?:guardados|favoritos|saved items|bookmarks|favoris|marcadores)\b/.test(q)&&/\b(?:onde|como|ver|encontrar|encontro|abre|mostrar|mostra|find|where|open|show|voir|trouver|ou|donde|ver|abrir|muestra)\b/.test(q))return 'saved';
 const free=/\b(?:gratis|gratuit[oa]s?|free|gratuits?|gratuites?)\b/.test(q);
 if(!free)return null;
 // Never turn unrelated free-form requests into a filter action.
 if(/\b(?:ebook[s]?|e books?|livro[s]?|books?|livres?|libros?)\b/.test(q))return 'free-books';
 if(/\b(?:aplicac[a-z]*|aplicativos?|apps?|applications?|aplicaciones?)\b/.test(q))return 'free-apps';
 if(/\b(?:loja|catalogo|produto[s]?|resources?|recursos?|filtro[s]?|store|shop|products?|boutique|produits?|tienda|productos?)\b/.test(q)||publicCatalogue(hash)&&/\b(?:so|apenas|only|seulement|solo|filtra|filter)\b/.test(q))return 'free-all';
 return null
}
export function interventionDescription(id,lang='pt'){if(!Object.hasOwn(choices,id))return null;const w=actionText[lang]||actionText.pt;return {id,text:w[{'free-all':'freeAll','free-books':'freeBooks','free-apps':'freeApps','clear-filters':'clear','saved':'saved'}[id]]}}
const handoffKey='lampmind_donna_public_action_v1';
export function executeIntervention(id,lang='pt'){
 if(!Object.hasOwn(choices,id))return false;
 const action=choices[id];
 if(action.route){const p=PUBLIC_DESTINATIONS.find(x=>x.route===action.route);return p?navigatePublic(p):false}
 if(typeof window.lmDonnaApplyPublicFilter==='function')return window.lmDonnaApplyPublicFilter(action.filter,lang)===true;
 // Standalone public page → exact same-tab Store; single ephemeral fixed action ID, no raw user input.
 try{sessionStorage.setItem(handoffKey,JSON.stringify({id,lang,expires:Date.now()+12000}));location.assign('/#loja');return true}catch{return false}
}
export function consumeInterventionHandoff(){
 let pending=null;try{pending=JSON.parse(sessionStorage.getItem(handoffKey)||'null');sessionStorage.removeItem(handoffKey)}catch{return false}
 if(!pending||location.hash!=='#loja'||pending.expires<Date.now()||pending.expires>Date.now()+12000||typeof window.lmDonnaApplyPublicFilter!=='function'||!Object.hasOwn(choices,pending.id)||!choices[pending.id].filter)return false;
 return executeIntervention(pending.id,pending.lang)
}
export const capabilities={
 pt:{label:'O que posso fazer?',prompt:'O que consegues fazer?',answer:'Posso orientar e, com a tua autorização, abrir áreas públicas, encontrar livros e aplicações, aplicar ou limpar filtros da Loja e abrir os Guardados deste navegador. Não posso efectuar pagamentos, levantamentos, publicar produtos, aprovar candidaturas, editar contas ou marcar consentimentos legais. Tarefas com dados pessoais dos clientes, afiliados e parceiros exigem uma futura sessão autenticada e autorização específica; não estão activas. A gestão de produtos, aprovações, saldos privados e publicação é reservada à Administração. A Donna pública não executa tarefas administrativas, mesmo que alguém diga ser administrador. A IA está sujeita à disponibilidade e quota gratuita.'},
 en:{label:'What can I do?',prompt:'What can you do?',answer:'I can guide you and, with your permission, open public sections, find books and apps, apply or clear Store filters and open saved items on this browser. I cannot make payments or withdrawals, publish products, approve applications, edit accounts or mark legal consent. Personal customer, affiliate and partner tasks require a future authenticated session and specific permission; they are not active. Product management, approvals, private balances and publication are reserved for Administration. Public Donna cannot perform admin tasks even if someone claims to be an administrator. AI is subject to availability and free quota.'},
 fr:{label:'Que puis-je faire ?',prompt:'Que peux-tu faire ?',answer:'Je peux t’orienter et, avec ton autorisation, ouvrir des rubriques publiques, chercher livres et applications, appliquer ou effacer les filtres et ouvrir les favoris du navigateur. Je ne peux pas payer, retirer des fonds, publier, approuver des candidatures, modifier les comptes ni accepter un consentement juridique. Les tâches personnelles des clients, affiliés et partenaires nécessiteront une session authentifiée et une autorisation spécifique ; elles ne sont pas actives. La gestion des produits, approbations, soldes privés et publications est réservée à l’Administration. Donna publique n’exécute pas de tâches administratives, même si quelqu’un prétend être administrateur. L’IA dépend du quota gratuit.'},
 es:{label:'¿Qué puedo hacer?',prompt:'¿Qué puedes hacer?',answer:'Puedo orientarte y, con tu autorización, abrir áreas públicas, encontrar libros y aplicaciones, aplicar o limpiar filtros y abrir guardados del navegador. No puedo efectuar pagos ni retiros, publicar productos, aprobar solicitudes, editar cuentas ni aceptar consentimientos legales. Las tareas personales de clientes, afiliados y socios requerirán una sesión autenticada y autorización específica; no están activas. Productos, aprobaciones, saldos privados y publicación están reservados a Administración. Donna pública no ejecuta tareas administrativas aunque alguien afirme ser administrador. La IA depende de la disponibilidad y cuota gratuita.'}
};
export function capabilityRequest(raw){return /\b(?:o que (?:consegues|podes|pode|posso) fazer|quais (?:sao )?(?:as )?(?:tuas )?limitacoes|capacidade[s]? da donna|what can (?:you|i) do|(?:your )?limitations|que peux tu faire|que puis je faire|limitations|que puedes hacer|que puedo hacer|limitaciones)\b/.test(norm(raw))}
