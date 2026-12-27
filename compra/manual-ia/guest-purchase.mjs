const PROJECT='https://rcmzqvcdiaiiwxkgnwqt.supabase.co',KEY='sb_publishable_x9PsP9NJFfvumEtuszsY_g_znUEVNBI';
const endpoint=PROJECT+'/functions/v1/lm-ia-guest/',storage='lm-manual-ia-purchase-key',valid=x=>/^[a-f0-9]{64}$/.test(x||'');
let secret='';try{const fragment=new URLSearchParams(location.hash.slice(1)).get('compra');if(valid(fragment)){secret=fragment;sessionStorage.setItem(storage,secret);history.replaceState(null,'',location.pathname)}else{const saved=sessionStorage.getItem(storage);if(valid(saved))secret=saved}}catch{}
export const guestAvailable=Boolean(secret);
export async function startGuest(){
 const get=id=>document.getElementById(id),controls=get('controls'),set=t=>get('state').textContent=t;let busy=false;
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const btn=(label,onClick,secondary=false)=>{const b=node('button',label);b.type='button';if(secondary)b.className='secondary';b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await onClick()}catch{set('Não foi possível consultar a compra. Actualiza o estado antes de voltares a pagar.')}finally{busy=false;if(b.isConnected)b.disabled=false}};return b};
 async function request(op,method='GET',binary=false){const r=await fetch(endpoint+op,{method,headers:{apikey:KEY,'X-LM-Guest':secret},cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();if(binary){if(r.headers.get('content-type')!=='application/pdf')throw Error();return r.blob()}return r.json()}
 const state={empty:'Escolhe o pagamento para concluir a tua compra.',uncertain:'A confirmar o estado do pagamento. Não voltes a pagar.',pending:'Pagamento pendente. Actualiza o estado após concluir o pagamento.',review:'Pagamento recebido para verificação. Actualiza para consultar a disponibilidade.',failed:'Pagamento não concluído.',cancelled:'Pagamento cancelado.'};
 async function render(d){
  if(!Object.hasOwn(state,d.state))throw Error();get('price').hidden=false;get('price').querySelector('span').textContent='E-book · Acesso digital após confirmação';controls.replaceChildren();
  const p=await request('proof');if(p?.kind==='verified_purchase'&&p.status==='paid'&&p.gross===500&&p.currency==='MZN'){
   set('Pagamento confirmado. O teu e-book está disponível.');controls.append(btn('Descarregar Manual Prático de IA (PDF)',async()=>{const f=await request('download','GET',true),url=URL.createObjectURL(f),a=node('a');a.href=url;a.download='Manual-Pratico-de-IA.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}));
  }else{
   set(state[d.state]);if(d.state==='empty'&&d.available===true){controls.append(node('p','Paga 5,00 MT através da ePay e conclui com e-Mola. Não precisas de criar conta.'),btn('Pagar 5,00 MT',async()=>{const r=await request('intent','POST');if(r.checkout&&/^https:\/\/checkout\.epay\.co\.mz\/p\/[A-Za-z0-9_-]{1,255}$/.test(r.checkout)){location.assign(r.checkout);return}await render(r)}))}
   else if(d.state==='empty')set('Esta compra não está disponível de momento.');
  }
  controls.append(btn('Actualizar estado',async()=>render(await request('history')),true));
 }
 get('admin').hidden=true;set('A consultar a tua compra…');try{await render(await request('history'))}catch{set('Não foi possível abrir esta compra. Reabre a ligação original.');controls.append(btn('Actualizar estado',async()=>render(await request('history')),true))}
}
