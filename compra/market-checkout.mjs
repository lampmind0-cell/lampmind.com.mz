const PROJECT='https://rcmzqvcdiaiiwxkgnwqt.supabase.co',KEY='sb_publishable_x9PsP9NJFfvumEtuszsY_g_znUEVNBI',ROOT=PROJECT+'/functions/v1/lm-market-commerce/',SITE='https://lampmind.pages.dev';
const by=id=>document.getElementById(id),controls=by('controls'),say=t=>by('state').textContent=t,skuOK=x=>typeof x==='string'&&/^[a-z0-9-]{1,80}$/.test(x),tokenOK=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),money=x=>Number.isSafeInteger(x)?(x/100).toFixed(2).replace('.',',')+' MT':'';
const keyFor=sku=>'lm-market-order-v1:'+sku;let sku=null,token=null,offer=null,busy=false,interval=null,checks=0,stored=false,recoveryCopied=false;
const get=k=>{try{return sessionStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{sessionStorage.setItem(k,v);return true}catch{return false}};
const q=new URLSearchParams(location.search),hash=new URLSearchParams(location.hash.slice(1));
const explicit=hash.has('compra')
const interrupted=!explicit&&history.state?.lmRecovery===true
if(explicit){
 sku=hash.get('produto')
 token=hash.get('compra')
 if(!skuOK(sku)||!tokenOK(token)||hash.getAll('compra').length!==1||hash.getAll('produto').length!==1){sku=null;token=null}
 hash.delete('compra')
 history.replaceState({lmRecovery:true},'',location.pathname+(sku?'?produto='+encodeURIComponent(sku):''))
}
else{const candidate=q.get('produto')||get('lm-market-last-v1');if(skuOK(candidate))sku=candidate}
if(sku&&!interrupted){token=token||get(keyFor(sku));if(!tokenOK(token))token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
function node(tag,text){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el}
function btn(text,action,secondary=false){const b=node('button',text);b.type='button';if(secondary)b.className='secondary';b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await action()}catch{say('Não foi possível actualizar a compra. Consulta o estado antes de repetir o pagamento.')}finally{busy=false;if(b.isConnected)b.disabled=false}};return b}
async function request(op,method='GET',binary=false){const u=new URL(ROOT+op);const headers={apikey:KEY};if(op!=='catalogue'){u.searchParams.set('sku',sku);headers['X-LM-Guest']=token}if(op==='intent')u.searchParams.set('version',offer.version);const r=await fetch(u,{method,headers,cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(18000)});if(!r.ok||op==='intent'&&r.status!==200)throw Error('unavailable');if(binary){if(r.headers.get('content-type')!==binary)throw Error('format');return r.blob()}return r.json()}
const knownSku=p=>['ia-pratica','modo-foco','foco-diario-pwa'].includes(p.sku);const validCover=p=>typeof p?.metadata?.cover==='string'&&/^\/assets\/(ebooks|product-covers|catalogue)\/[A-Za-z0-9_-]{1,100}\.webp$/.test(p.metadata.cover);const offered=p=>p&&skuOK(p.sku)&&(knownSku(p)||validCover(p))&&typeof p.title==='string'&&p.title.length<180&&/^[a-f0-9-]{36}$/.test(p.version)&&Number.isSafeInteger(p.amount)&&p.amount>=100&&p.currency==='MZN'&&typeof p.available==='boolean';
function product(p){by('title').textContent=p.title;by('kind').textContent=p.format==='course'?'Curso · Pacote digital':'E-book · Acesso digital';by('descr').textContent=p.format==='course'?'Recebe o vídeo, o e-book, o projecto e os prompts num único ZIP após confirmação.':'Recebe o PDF depois da confirmação do pagamento.';by('price').textContent=money(p.amount);by('product').hidden=false;const covers={'ia-pratica':'/assets/marketplace-art/ia-pratica.webp','modo-foco':'/assets/ebooks/modo-foco.webp','foco-diario-pwa':'/assets/ebooks/foco-diario-pwa.webp'};const pic=by('cover');const cover=validCover(p)?p.metadata.cover:covers[p.sku];if(cover){pic.src=cover;pic.alt='Capa de '+p.title;pic.hidden=false}else pic.hidden=true;by('back').textContent='Ver produto';by('back').href='/#produto-'+encodeURIComponent(p.sku)}
function rows(vals){const dl=node('dl');for(const [k,v] of vals)dl.append(node('dt',k),node('dd',v));controls.append(dl)}
function stopWatch(){if(interval!==null)clearInterval(interval);interval=null}
function startWatch(){if(interval!==null||checks>=12)return;interval=setInterval(async()=>{if(busy||document.hidden)return;if(++checks>12){stopWatch();return}busy=true;try{await verify()}finally{busy=false}},15000)}
function recovery(){const p=node('p','Guarda esta ligação privada para consultar o pagamento ou recuperar o produto mais tarde, sem precisares de criar conta. Não a partilhes. Na ePay, descarrega e guarda o comprovativo do pagamento quando estiver disponível.');p.className='market-recovery';controls.append(p,btn('Copiar ligação da compra',async()=>{const link=SITE+'/compra/#produto='+encodeURIComponent(sku)+'&compra='+token;if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(link);recoveryCopied=true;p.textContent='Ligação privada copiada. Na ePay, descarrega e guarda o comprovativo do pagamento quando estiver disponível.'}else{const input=node('input');input.readOnly=true;input.value=link;controls.append(input);input.select()}},true))}
// Uma marca por produto e contexto anónimo. A impressão local não é uma credencial.
let marker='',locked=false,reference='',confirmed=false
async function fingerprint(value){
 const input=new TextEncoder().encode(value)
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',input))
 return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')
}
function hold(){locked=true;return put(marker,'1')}
function validHistory(d){
 if(!d||!['empty','pending','uncertain','review','failed','rejected','cancelled','blocked','paid'].includes(d.state))return false
 if(d.state==='empty')return !d.checkout&&!d.proof&&(d.currency==null||d.currency==='MZN')&&(d.amount==null||d.amount===0||d.amount===offer.amount)
 return d.currency==='MZN'&&Number.isSafeInteger(d.amount)&&d.amount>0&&
  (d.proof?.amount==null||d.proof.amount===d.amount)&&(d.proof?.currency==null||d.proof.currency==='MZN')
}
async function destination(d){
 if(!validHistory(d)||d.state!=='pending'||typeof d.checkout!=='string'||d.proof?.paid===true)return null
 const m=/^https:\/\/checkout\.epay\.co\.mz\/p\/([A-Za-z0-9_-]{1,255})$/.exec(d.checkout)
 if(!m||m[1].includes(token))return null
 const key=marker+':ref',known=reference||get(key)
 const pin=await fingerprint(marker+':checkout:'+m[1])
 if(known&&known!==pin)return null
 reference=pin;put(key,pin)
 return d.checkout
}
function support(){
 const a=node('a','Pedir apoio à LampMind')
 a.href='mailto:lampmind0@gmail.com'
 controls.append(node('p','Se a dúvida persistir, indica o produto, a hora aproximada e a referência do pagamento, se disponível. Nunca envies a ligação privada nem o PIN.'),a)
}
function missingLink(empty=true){
 stopWatch()
 controls.replaceChildren()
 if(empty)history.replaceState({lmRecovery:true,empty:true},'',location.href)
 say(empty?'Nenhuma compra encontrada nesta ligação. Confirma se abriste a ligação correcta.':'Não foi possível verificar a ligação. Reabre a ligação privada original.')
 const prior=sku&&get(keyFor(sku))
 if(tokenOK(prior)&&prior!==token){
  controls.append(btn('Voltar à compra anterior',()=>{
   history.replaceState(null,'',location.pathname+'?produto='+encodeURIComponent(sku))
   location.reload()
  }))
 }
 const back=node('a','Voltar à Loja')
 back.href='/#loja';back.className='market-resume';controls.append(back)
 support()
}
async function verify(resume){
 try{
  const d=await request('history')
  if(!validHistory(d)){render({state:'unavailable'});return}
  if(explicit&&!confirmed&&d.state==='empty'){
   if(token===get(keyFor(sku))&&get(marker)==='1')render({state:'uncertain'})
   else missingLink()
   return
  }
  if(!confirmed){
   stored=put(keyFor(sku),token)
   if(stored){put('lm-market-last-v1',sku);if(explicit)history.replaceState(null,'',location.href)}
   confirmed=true
  }
  if(stored&&get(keyFor(sku))!==token){location.reload();return}
  const link=await destination(d)
  if(resume&&link===resume){location.assign(resume);return}
  render(d,link)
 }catch{render({state:'unavailable'})}
}
function render(d,resume=null){
 const focused=document.activeElement?.id==='verify-order'
 if(!validHistory(d)&&d?.state!=='uncertain')d={state:'unavailable'}
 if(d.state==='empty'&&(locked||get(marker)==='1'||d.proof||d.checkout))d={state:'uncertain'}
 if(d.state!=='empty'&&d.state!=='unavailable')hold()
 controls.replaceChildren();const p=d.proof;if(d.currency==='MZN'&&Number.isSafeInteger(d.amount))by('price').textContent=money(d.amount);
 if(d.state==='paid'&&p?.paid===true&&p.currency==='MZN'&&Number.isSafeInteger(p.amount)&&p.amount>0&&typeof p.delivery_id==='string'&&p.delivery_id.trim()&&typeof p.reference==='string'&&p.reference.trim()){
  stopWatch();say(p.format==='course'?'Pagamento confirmado. O teu curso está disponível.':'Pagamento confirmado. O teu e-book está disponível.');if(typeof p.title==='string')by('title').textContent=p.title;by('price').textContent=money(p.amount);rows([['Montante pago',money(p.amount)],['Referência do pagamento',p.reference]]);controls.append(btn(p.format==='course'?'Descarregar curso (ZIP)':'Descarregar PDF',async()=>{try{const file=await request('download','GET',p.format==='course'?'application/zip':'application/pdf');const url=URL.createObjectURL(file),a=node('a');a.href=url;a.download=(sku==='ia-pratica'?'Manual-Pratico-de-IA':sku==='modo-foco'?'Modo-Foco-LampMind':sku)+(p.format==='course'?'.zip':'.pdf');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}catch{say('Não foi possível descarregar o ficheiro. Verifica o estado desta mesma compra; não voltes a pagar.')}}));controls.append(btn('Verificar estado',async()=>{checks=0;await verify()},true));recovery();return
 }
 if(d.state==='empty'){
  stopWatch();if(offer?.available){say('Continua para a ePay, onde escolhes o método de pagamento. Não precisas de criar conta na LampMind.');const methods=node('div');methods.className='market-methods';for(const m of ['M-Pesa','e-Mola','IZI']){const x=node('span',m);x.className='market-method';methods.append(x)}controls.append(methods,btn('Pagar '+money(offer.amount),async()=>{if(!stored&&!recoveryCopied){say('Este navegador não guardou a ligação. Copia a ligação privada da compra antes de pagar.');return}if(explicit||!confirmed||locked||get(marker)||stored&&get(keyFor(sku))!==token){await verify();return}
 if(!hold()){render({state:'uncertain'});say('O navegador não conseguiu guardar a protecção da tentativa. Não foi iniciado um novo pagamento. Verifica o estado desta mesma compra.');return}
 controls.replaceChildren();say('A preparar o pagamento. Aguarda a confirmação…')
 let r
 try{r=await request('intent','POST')}catch{render({state:'uncertain'});return}
 if(!validHistory(r)||r.amount!==offer.amount||r.state!=='pending'){await verify();return}
 const link=await destination(r)
 if(link){location.assign(link);return}render(r)}));recovery()}else say('Este produto ainda não está disponível para compra.');
 }else{
  const text={
   pending:'Pagamento pendente. Se o prazo do banco terminou ou não recebeste uma resposta, verifica o estado. Se houve débito ou tens dúvidas, não voltes a pagar.',
   uncertain:'O resultado ainda é incerto. Verifica o estado desta compra e não repitas o pagamento.',
   unavailable:'Não foi possível consultar a compra. Verifica novamente antes de pagar.',
   review:'Pagamento em análise. Não repitas o pagamento.',
   paid:'O acesso ainda não foi confirmado. Verifica o estado sem voltar a pagar.',
   failed:'O pagamento não foi concluído. Não foi criada outra cobrança.',
   rejected:'Pagamento rejeitado. Não foi criada outra cobrança.',
   cancelled:'Pagamento cancelado. Não foi criada outra cobrança.',
   blocked:'A compra necessita de revisão antes da entrega.'
  }
  const stopped=['cancelled','failed','rejected'].includes(d.state)
  const note=stopped?' Verifica o estado da mesma compra. Se continuar assim, pede apoio antes de tentar pagar novamente.':
   d.state==='pending'&&!resume?' Ainda não há uma ligação confirmada para retomar esta compra.':''
  say((text[d.state]||text.uncertain)+note)
  const check=btn('Verificar estado',async()=>{checks=0;await verify()})
  check.id='verify-order'
  controls.append(check)
  if(focused)check.focus({preventScroll:true})
  if(resume){
   controls.append(btn('Retomar na ePay',()=>verify(resume)),
    node('p','Se cancelaste no telefone, confirma primeiro que não houve débito. Retomar abre a mesma referência. Depois volta aqui e verifica o estado.'))
  }
  if(['pending','review','uncertain','paid','unavailable'].includes(d.state))startWatch();else stopWatch()
  if(confirmed&&!stopped)recovery()
  if(!resume&&(stopped||['pending','uncertain','unavailable','review','blocked','paid'].includes(d.state)))support()
  if(confirmed&&stopped)recovery()
  const back=node('a','Voltar à Loja');back.href='/#loja';back.className='market-resume';controls.append(back)
  return
 }
 controls.append(btn('Verificar estado',()=>verify(),true))
}
async function start(){
 if(location.origin!==SITE||!isSecureContext){say('Acesso indisponível neste endereço.');return}
 if(interrupted||explicit&&!token){missingLink(history.state?.empty===true);return}
 try{const response=await request('catalogue');const offers=Array.isArray(response.offers)?response.offers.filter(offered):[];
  if(!sku){say('Selecciona o produto digital que queres adquirir.');const list=node('div');list.className='market-offers';for(const p of offers.filter(x=>x.available)){const a=node('a',p.title+' · '+money(p.amount));a.href='/compra/?produto='+encodeURIComponent(p.sku);list.append(a)}controls.append(list);return}
  offer=offers.find(p=>p.sku===sku);if(!offer){say('Produto não encontrado. Volta à Loja.');return}product(offer);marker='lm-attempt-v2:'+await fingerprint('lm-local-attempt-v2:'+sku+':'+token);await verify();
 }catch{say('Não foi possível consultar a compra. Não repitas o pagamento.');support();controls.append(btn('Actualizar',async()=>location.reload(),true))}
}
start();window.addEventListener('pagehide',stopWatch);

window.addEventListener('pageshow',async e=>{
 if(!e.persisted||!sku||!offer||location.origin!==SITE)return
 if(explicit&&!confirmed){missingLink(history.state?.empty===true);return}
 if(!marker||get(keyFor(sku))!==token){location.reload();return}
 if(busy){render({state:'uncertain'});return}
 busy=true;checks=0
 controls.replaceChildren();say('A verificar a mesma compra…')
 try{await verify()}finally{busy=false}
})
