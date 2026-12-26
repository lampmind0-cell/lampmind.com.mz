// Private integration candidate: no default client, transport, auth or routes.
const PRODUCTS=Object.freeze({
 'modo-foco':{title:'Modo Foco — O Protocolo de 14 Dias',minor:1500},
 'ia-pratica':{title:'Manual Prático de IA: 100 Prompts e Fluxos',minor:4000},
 'foco-diario-pwa':{title:'Mini-curso: A tua primeira app com IA — Foco Diário',minor:5000}
});
const supported=s=>typeof s==='string'&&Object.hasOwn(PRODUCTS,s);
const orderId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(s);
const STATUS=Object.freeze({
 creating:'A preparar o pagamento',pending:'Pagamento pendente',verifying:'A verificar o pagamento',review:'Pagamento em revisão',confirmed:'Pagamento confirmado — a preparar o acesso',
 delivered:'Material entregue',failed:'Pagamento não concluído',cancelled:'Pagamento cancelado',expired:'Pedido expirado',refunded:'Pagamento reembolsado'
});
const UI=Object.freeze({
 en:['Preparing payment','Payment pending','Verifying payment','Payment under review','Payment confirmed — preparing access','Material delivered','Payment not completed','Payment cancelled','Request expired','Payment refunded','Payment confirmed — material available','No purchases in this area yet.','Available to purchase.','Not currently available to purchase.','Request received. Updating status.','Could not complete the request. Check the status before trying again.','Access material','View receipt','Buy','Refresh status','Could not update purchases. Try again.','Resume payment','Offline. Connect to the Internet to check payment status.'],
 fr:['Préparation du paiement','Paiement en attente','Vérification du paiement','Paiement en cours de contrôle','Paiement confirmé — préparation de l’accès','Contenu livré','Paiement non effectué','Paiement annulé','Demande expirée','Paiement remboursé','Paiement confirmé — contenu disponible','Aucun achat dans cet espace.','Disponible à l’achat.','Achat actuellement indisponible.','Demande reçue. Mise à jour du statut.','Impossible de terminer la demande. Consultez le statut avant de réessayer.','Accéder au contenu','Voir le justificatif','Acheter','Actualiser le statut','Impossible d’actualiser les achats. Réessayez.','Reprendre le paiement','Hors connexion. Connectez-vous à Internet pour consulter le statut du paiement.'],
 es:['Preparando el pago','Pago pendiente','Verificando el pago','Pago en revisión','Pago confirmado — preparando el acceso','Material entregado','Pago no completado','Pago cancelado','Solicitud caducada','Pago reembolsado','Pago confirmado — material disponible','Aún no tienes compras en esta área.','Disponible para comprar.','Compra no disponible en este momento.','Solicitud recibida. Actualizando el estado.','No se pudo completar la solicitud. Consulta el estado antes de reintentar.','Acceder al material','Ver comprobante','Comprar','Actualizar estado','No se pudieron actualizar las compras. Inténtalo de nuevo.','Retomar pago','Sin conexión. Conéctate a Internet para consultar el estado del pago.']
});
const UI_PT=[...Object.values(STATUS),'Pagamento confirmado — material disponível','Ainda não tens compras nesta área.','Disponível para compra.','De momento não está disponível para compra.','Pedido recebido. A actualizar o estado.','Não foi possível concluir o pedido. Consulta o estado antes de tentares novamente.','Aceder ao material','Ver comprovativo','Comprar','Actualizar estado','Não foi possível actualizar as compras. Tenta novamente.','Retomar pagamento','Sem ligação. Liga-te à Internet para consultar o estado do pagamento.'];
export function projectCustomerCommerce(snapshot,sku=null){
 if(!snapshot||snapshot.authenticated!==true||!Array.isArray(snapshot.orders))return null;
 if(sku!==null&&!supported(sku))return null;
 const seen=new Set(),orders=[];
 for(const raw of snapshot.orders){
  if(!raw||!supported(raw.sku)||!orderId(raw.id)||seen.has(raw.id)||!Object.hasOwn(STATUS,raw.status)||raw.currency!=='MZN'||!Number.isSafeInteger(raw.amountMinor)||raw.amountMinor<=0)return null;
  seen.add(raw.id);
  if(sku!==null&&raw.sku!==sku)continue;
  const completed=raw.status==='confirmed'||raw.status==='delivered';
  const access=completed&&raw.deliveryReady===true&&raw.canAccess===true;
  const receipt=(completed||raw.status==='refunded')&&raw.canReceipt===true;
  const resume=raw.status==='pending'&&raw.canResume===true&&!access;
  const orderLabel=completed?(access?(raw.status==='delivered'?STATUS.delivered:'Pagamento confirmado — material disponível'):STATUS.confirmed):STATUS[raw.status];
  orders.push({id:raw.id,sku:raw.sku,status:raw.status,amountMinor:raw.amountMinor,access,receipt,resume,label:orderLabel});
 }
 const quote=snapshot.quote;
 const quoted=sku!==null&&quote?.sku===sku&&quote.currency==='MZN'&&quote.amountMinor===PRODUCTS[sku].minor&&typeof quote.canBuy==='boolean';
 if(sku!==null&&quote!=null&&!quoted)return null;
 const blocked=orders.some(o=>!['failed','cancelled','expired','refunded'].includes(o.status));
 return {orders,canBuy:quoted&&quote.canBuy===true&&!blocked,quoted,sku};
}
const el=(doc,tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const money=m=>new Intl.NumberFormat('pt-PT',{minimumFractionDigits:0,maximumFractionDigits:2}).format(m/100)+' MT';
function button(doc,label,action){const b=el(doc,'button',label);b.type='button';b.className='lm-product-outline';b.addEventListener('click',action);return b}
export function installCustomerCommerce(adapter,doc=document){
 if(!adapter||typeof adapter.read!=='function'||typeof adapter.subscribeSession!=='function')return()=>{};
 let current=null,disposed=false,controller=null,busy=false,sessionBlocked=false;
 const view=doc.defaultView; let offline=view?.navigator.onLine===false;
 const language=()=>view?.lmLocale?.current?.()?.language??doc.documentElement.lang?.split('-')[0]??'pt';
 const label=pt=>UI[language()]?.[UI_PT.indexOf(pt)]??pt;
 const onLocale=()=>{if(current&&!busy){current.panel.lang=language();if(offline)showOffline(current);else refresh(current)}};
 function restore(active){if(!active)return;active.panel.hidden=true;active.panel.removeAttribute('aria-busy');active.panel.replaceChildren();for(const n of active.fallback)n.hidden=false;if(active.price)active.price.hidden=active.priceWasHidden}
 function unmount(){controller?.abort();restore(current);current=null;busy=false}
 function showOffline(active){if(!active)return;controller?.abort();busy=false;active.notice=null;active.panel.removeAttribute('aria-busy');active.panel.hidden=false;active.panel.replaceChildren();for(const n of active.fallback)n.hidden=true;if(active.price)active.price.hidden=active.priceWasHidden;const note=el(doc,'p',label('Sem ligação. Liga-te à Internet para consultar o estado do pagamento.'));note.setAttribute('role','status');active.panel.append(note)}
 function onOffline(){offline=true;showOffline(current)}
 function onOnline(){offline=false;if(!disposed&&!sessionBlocked&&current){current.notice=null;refresh(current,true)}}
 async function refresh(active,manual=false){
  if(disposed||current!==active||busy)return;
  if(offline){showOffline(active);return}
  busy=true;controller?.abort();const abort=new AbortController();controller=abort;
  if(manual){active.panel.setAttribute('aria-busy','true');for(const b of active.panel.querySelectorAll('button'))b.disabled=true}
  try{
   const data=await adapter.read({sku:active.sku,signal:abort.signal});
   if(abort.signal.aborted||current!==active||!active.panel.isConnected)return;
   const projected=projectCustomerCommerce(data,active.sku);
   if(!projected){restore(active);return}
   active.panel.lang=language();active.panel.hidden=false;active.panel.replaceChildren();
   for(const n of active.fallback)n.hidden=true;
   if(active.price&&(projected.canBuy||projected.orders.length)){active.price.hidden=true;const price=el(doc,'p',money(PRODUCTS[active.sku].minor));price.className='lm59-price';active.panel.append(price)}else if(active.price)active.price.hidden=active.priceWasHidden;
   const status=el(doc,'p',projected.orders.length?'':active.sku===null?label('Ainda não tens compras nesta área.'):projected.canBuy?label('Disponível para compra.'):label('De momento não está disponível para compra.'));
   status.setAttribute('role','status');status.className='lm-product-note';
   active.panel.append(status);
   if(active.notice){const notice=el(doc,'p',label(active.notice));notice.setAttribute('role','status');active.panel.append(notice)}
   const run=async(method,input)=>{
    if(offline||busy||current!==active||typeof adapter[method]!=='function')return;
    busy=true;controller?.abort();const actionAbort=new AbortController();controller=actionAbort;active.panel.setAttribute('aria-busy','true');const buttons=[...active.panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
    try{await adapter[method]({...input,signal:actionAbort.signal});if(current===active&&!actionAbort.signal.aborted){active.notice='Pedido recebido. A actualizar o estado.';status.textContent=label(active.notice)}}
    catch{if(current===active&&!actionAbort.signal.aborted){active.notice='Não foi possível concluir o pedido. Consulta o estado antes de tentares novamente.';status.textContent=label(active.notice)}}
    finally{if(current===active&&!actionAbort.signal.aborted){busy=false;await refresh(active,true)}}
   };
   for(const o of projected.orders){
    const row=el(doc,'section');row.className='lm59-feedback';row.append(el(doc,'h3',PRODUCTS[o.sku].title),el(doc,'p',label(o.label)));
    if(active.sku===null)row.append(el(doc,'p',money(o.amountMinor)));
    const actions=el(doc,'div');actions.className='lm-product-cta';
    if(o.resume&&typeof adapter.resumeExisting==='function')actions.append(button(doc,label('Retomar pagamento'),()=>run('resumeExisting',{sku:o.sku,orderId:o.id})));
    if(o.access&&typeof adapter.openMaterial==='function')actions.append(button(doc,label('Aceder ao material'),()=>run('openMaterial',{sku:o.sku,orderId:o.id})));
    if(o.receipt&&typeof adapter.openReceipt==='function')actions.append(button(doc,label('Ver comprovativo'),()=>run('openReceipt',{sku:o.sku,orderId:o.id})));
    if(actions.childElementCount)row.append(actions);active.panel.append(row);
   }
   if(projected.canBuy&&typeof adapter.startPurchase==='function'){
    const actions=el(doc,'div');actions.className='lm-product-cta';const b=button(doc,label('Comprar'),()=>run('startPurchase',{sku:active.sku}));b.className='lm-product-primary';actions.append(b);active.panel.append(actions)
   }
   active.panel.append(button(doc,label('Actualizar estado'),()=>{active.notice=null;refresh(active,true)}));
  }catch{
   if(current!==active||abort.signal.aborted)return;
   if(active.panel.hidden)return;
   restore(active);active.panel.hidden=false;const note=el(doc,'p',label('Não foi possível actualizar as compras. Tenta novamente.'));note.setAttribute('role','status');active.panel.append(note,button(doc,label('Actualizar estado'),()=>refresh(active,true)));
  }finally{if(current===active&&!abort.signal.aborted){busy=false;active.panel.removeAttribute('aria-busy')}}
 }
 function scan(){
  if(disposed||sessionBlocked)return;
  const panel=doc.querySelector('#lm58-root.lm58-open [data-lm-commerce-slot]');
  if(panel===current?.panel)return;
  unmount();if(!panel)return;
  const sku=panel.getAttribute('data-lm-commerce-slot');if(sku!=='account'&&!supported(sku))return;
  const scope=panel.parentElement;const price=sku==='account'?null:scope.querySelector('[data-lm-commerce-price]');
  current={panel,sku:sku==='account'?null:sku,fallback:[...scope.querySelectorAll('[data-lm-commerce-fallback]')],price,priceWasHidden:price?.hidden??false};
  if(offline)showOffline(current);else refresh(current);
 }
 const observer=new MutationObserver(scan);observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
 const langObserver=new MutationObserver(()=>{if(current&&!busy)refresh(current)});langObserver.observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
 let unsubscribe;
 try{unsubscribe=adapter.subscribeSession(change=>{if(disposed)return;sessionBlocked=change?.authenticated!==true;unmount();if(!sessionBlocked)scan()})}catch{disposed=true;observer.disconnect();langObserver.disconnect();unmount();return()=>{}}
 if(typeof unsubscribe!=='function'){disposed=true;observer.disconnect();langObserver.disconnect();unmount();return()=>{}}
 view?.addEventListener('lampmind:locale-change',onLocale);view?.addEventListener('offline',onOffline);view?.addEventListener('online',onOnline);
 scan();return()=>{disposed=true;observer.disconnect();langObserver.disconnect();view?.removeEventListener('lampmind:locale-change',onLocale);view?.removeEventListener('offline',onOffline);view?.removeEventListener('online',onOnline);unmount();unsubscribe()};
}
